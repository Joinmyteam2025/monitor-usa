import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, internalAction } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { COMPANY, siteUrl } from "./company";
import { sendTransactionalEmail, textToHtml } from "./emailDelivery";
import { isAdminEmail } from "./adminAllowlist";
import { formatCents, planById, planByStripePriceId } from "./plans";

declare const process: { env: Record<string, string | undefined> };

function stripeKey(): string {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error(
      "STRIPE_SECRET_KEY is not set on the Convex deployment. Checkout cannot start.",
    );
  }
  return key;
}

async function stripeForm(
  path: string,
  params: URLSearchParams,
  method = "POST",
): Promise<Record<string, unknown>> {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${stripeKey()}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: method === "GET" ? undefined : params,
  });
  const body = (await response.json()) as {
    error?: { message?: string };
  } & Record<string, unknown>;
  if (!response.ok) {
    throw new Error(body.error?.message || "Stripe request failed");
  }
  return body;
}

async function stripeGet(path: string): Promise<Record<string, unknown>> {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    headers: { Authorization: `Bearer ${stripeKey()}` },
  });
  const body = (await response.json()) as {
    error?: { message?: string };
  } & Record<string, unknown>;
  if (!response.ok) {
    throw new Error(body.error?.message || "Stripe request failed");
  }
  return body;
}

export const createCheckoutSession = action({
  args: { priceId: v.string() },
  returns: v.object({
    url: v.union(v.string(), v.null()),
    skipped: v.boolean(),
  }),
  handler: async (ctx, { priceId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in before checkout.");
    const profile = await ctx.runQuery(internal.admin.userEmail, { userId });
    if (!profile?.email) throw new Error("Your account has no email.");
    if (isAdminEmail(profile.email)) {
      return { url: null, skipped: true };
    }
    const plan = planByStripePriceId(priceId);
    if (!plan) throw new Error("Unknown price.");

    const params = new URLSearchParams();
    params.append("mode", "subscription");
    params.append("line_items[0][price]", plan.stripePriceId);
    params.append("line_items[0][quantity]", "1");
    params.append("customer_email", profile.email);
    params.append("client_reference_id", userId);
    params.append(
      "success_url",
      `${siteUrl()}/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    );
    params.append("cancel_url", `${siteUrl()}/settings?checkout=cancelled`);
    params.append("allow_promotion_codes", "true");
    params.append("billing_address_collection", "required");
    params.append("metadata[plan]", plan.id);
    params.append("metadata[portal]", "monitor-usa");
    params.append("subscription_data[metadata][plan]", plan.id);
    params.append("subscription_data[metadata][portal]", "monitor-usa");

    const body = await stripeForm("checkout/sessions", params);
    const url = body.url;
    if (typeof url !== "string" || !url) throw new Error("Stripe did not return a checkout URL");
    return { url, skipped: false };
  },
});

export const finalizeCheckout = action({
  args: { sessionId: v.string() },
  returns: v.object({ plan: v.string() }),
  handler: async (ctx, { sessionId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const session = await stripeGet(
      `checkout/sessions/${encodeURIComponent(sessionId)}`,
    );
    if (session.client_reference_id !== userId) {
      throw new Error("This checkout does not belong to your account.");
    }
    const paid =
      session.payment_status === "paid" || session.status === "complete";
    if (!paid) throw new Error("Checkout is not complete.");
    const metadata = (session.metadata || {}) as { plan?: string };
    const plan = planById(metadata.plan || "");
    if (!plan) throw new Error("Checkout is missing a plan.");
    const profile = await ctx.runQuery(internal.admin.userEmail, { userId });
    const email =
      profile?.email ||
      ((session.customer_details as { email?: string } | null)?.email ?? "");
    if (!email) throw new Error("Checkout has no email.");
    const amountCents =
      typeof session.amount_total === "number" ? session.amount_total : plan.priceMonthlyCents;
    const result = await ctx.runMutation(internal.billing.applyPaidSession, {
      userId,
      plan: plan.id,
      stripeCustomerId:
        typeof session.customer === "string" ? session.customer : undefined,
      stripeSubscriptionId:
        typeof session.subscription === "string" ? session.subscription : undefined,
      email,
      amountCents,
      receiptRef: `receipt:${sessionId}`,
    });
    if (!result.alreadySent) {
      const text = `Hi ${profile?.name || "there"},

Your ${plan.name} plan is active at ${formatCents(amountCents)} for this checkout.

You can review it in Settings: ${siteUrl()}/settings

${COMPANY.supportEmail}`;
      const sent = await sendTransactionalEmail({
        to: email,
        subject: `Receipt — ${plan.name}`,
        text,
        html: textToHtml(`Receipt — ${plan.name}`, text),
        kind: "receipt",
      });
      await ctx.runMutation(internal.sequenceRunner.logDelivery, {
        to: email,
        subject: `Receipt — ${plan.name}`,
        kind: "receipt",
        status: sent.status,
        provider: sent.provider,
        error: sent.error,
        ref: `receipt:${sessionId}`,
      });
    }
    return { plan: plan.id };
  },
});

export const cancelSubscription = action({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const summary = await ctx.runQuery(internal.billing.subscriptionForUser, {
      userId,
    });
    if (!summary) throw new Error("No subscription to cancel.");
    if (summary.stripeSubscriptionId) {
      const params = new URLSearchParams();
      params.append("cancel_at_period_end", "true");
      await stripeForm(
        `subscriptions/${summary.stripeSubscriptionId}`,
        params,
      );
    }
    await ctx.runMutation(internal.billing.markCancelled, { userId });
    return null;
  },
});

async function verifyStripeSignature(
  payload: string,
  header: string,
  secret: string,
): Promise<boolean> {
  const parts = header.split(",").map((part) => part.split("="));
  const timestamp = parts.find((part) => part[0] === "t")?.[1];
  const signatures = parts
    .filter((part) => part[0] === "v1" && part[1])
    .map((part) => part[1]);
  if (!timestamp || signatures.length === 0) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${timestamp}.${payload}`),
  );
  const expected = Array.from(new Uint8Array(mac))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return signatures.some((signature) => {
    if (signature.length !== expected.length) return false;
    let mismatch = 0;
    for (let i = 0; i < signature.length; i += 1) {
      mismatch |= signature.charCodeAt(i) ^ expected.charCodeAt(i);
    }
    return mismatch === 0;
  });
}

export const handleWebhook = internalAction({
  args: { payload: v.string(), signature: v.string() },
  returns: v.object({ status: v.number(), body: v.string() }),
  handler: async (ctx, { payload, signature }) => {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) {
      return {
        status: 503,
        body: "STRIPE_WEBHOOK_SECRET is not set",
      };
    }
    const valid = await verifyStripeSignature(payload, signature, secret);
    if (!valid) return { status: 400, body: "Invalid signature" };
    const event = JSON.parse(payload) as {
      type?: string;
      data?: { object?: Record<string, unknown> };
    };
    const object = event.data?.object ?? {};
    if (event.type === "checkout.session.completed") {
      const userId = object.client_reference_id;
      const metadata = (object.metadata || {}) as { plan?: string };
      const plan = planById(metadata.plan || "");
      const email =
        (object.customer_details as { email?: string } | undefined)?.email ||
        (typeof object.customer_email === "string" ? object.customer_email : "");
      if (typeof userId === "string" && plan && email) {
        const sessionId = String(object.id || "");
        const amountCents =
          typeof object.amount_total === "number"
            ? object.amount_total
            : plan.priceMonthlyCents;
        const result = await ctx.runMutation(internal.billing.applyPaidSession, {
          userId: userId as Id<"users">,
          plan: plan.id,
          stripeCustomerId:
            typeof object.customer === "string" ? object.customer : undefined,
          stripeSubscriptionId:
            typeof object.subscription === "string"
              ? object.subscription
              : undefined,
          email,
          amountCents,
          receiptRef: `receipt:${sessionId}`,
        });
        if (!result.alreadySent) {
          const text = `Your ${plan.name} plan payment of ${formatCents(amountCents)} was received.\n\n${siteUrl()}/settings`;
          const sent = await sendTransactionalEmail({
            to: email,
            subject: `Receipt — ${plan.name}`,
            text,
            kind: "receipt",
          });
          await ctx.runMutation(internal.sequenceRunner.logDelivery, {
            to: email,
            subject: `Receipt — ${plan.name}`,
            kind: "receipt",
            status: sent.status,
            provider: sent.provider,
            error: sent.error,
            ref: `receipt:${sessionId}`,
          });
        }
      }
    }
    if (event.type === "invoice.payment_failed") {
      const email =
        typeof object.customer_email === "string" ? object.customer_email : "";
      const amountCents =
        typeof object.amount_due === "number" ? object.amount_due : 0;
      if (email) {
        await ctx.runMutation(internal.billing.markPastDue, {
          email,
          amount: formatCents(amountCents),
          invoiceId: String(object.id || ""),
        });
      }
    }
    if (event.type === "invoice.paid") {
      const email =
        typeof object.customer_email === "string" ? object.customer_email : "";
      if (email) {
        await ctx.runMutation(internal.sequenceRunner.exitSequence, {
          contactEmail: email,
          sequenceName: "dunning",
          reason: "invoice_paid",
        });
      }
    }
    return { status: 200, body: "ok" };
  },
});
