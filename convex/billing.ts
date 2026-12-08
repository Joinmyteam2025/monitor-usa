import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";
import { internalMutation, internalQuery, query } from "./_generated/server";
import { planById, PLANS } from "./plans";

export const mySubscription = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const user = await ctx.db.get(userId);
    if (!user) return null;
    const rows = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    const current =
      rows.find((row) => row.status === "active" || row.status === "trialing") ??
      rows.sort((a, b) => b.createdAt - a.createdAt)[0] ??
      null;
    return {
      subscription: current,
      plans: PLANS.map((plan) => ({
        id: plan.id,
        name: plan.name,
        priceLabel: plan.priceLabel,
        period: plan.period,
        stripePriceId: plan.stripePriceId,
        description: plan.description,
        features: plan.features,
      })),
    };
  },
});

export const applyPaidSession = internalMutation({
  args: {
    userId: v.id("users"),
    plan: v.string(),
    stripeCustomerId: v.optional(v.string()),
    stripeSubscriptionId: v.optional(v.string()),
    currentPeriodEnd: v.optional(v.number()),
    email: v.string(),
    amountCents: v.optional(v.number()),
    receiptRef: v.string(),
  },
  returns: v.object({ created: v.boolean(), alreadySent: v.boolean() }),
  handler: async (ctx, args) => {
    const plan = planById(args.plan);
    if (!plan) throw new Error("Unknown plan");
    const existingReceipt = await ctx.db
      .query("emailDeliveries")
      .withIndex("by_ref", (q) => q.eq("ref", args.receiptRef))
      .unique();
    if (args.stripeSubscriptionId) {
      const rows = await ctx.db
        .query("subscriptions")
        .withIndex("by_user", (q) => q.eq("userId", args.userId))
        .collect();
      const match = rows.find(
        (row) => row.stripeSubscriptionId === args.stripeSubscriptionId,
      );
      if (match) {
        await ctx.db.patch(match._id, {
          status: "active",
          plan: plan.id,
          currentPeriodEnd: args.currentPeriodEnd,
          stripeCustomerId: args.stripeCustomerId,
        });
      } else {
        await ctx.db.insert("subscriptions", {
          userId: args.userId,
          plan: plan.id,
          status: "active",
          stripeCustomerId: args.stripeCustomerId,
          stripeSubscriptionId: args.stripeSubscriptionId,
          currentPeriodEnd: args.currentPeriodEnd,
          createdAt: Date.now(),
        });
      }
    } else {
      await ctx.db.insert("subscriptions", {
        userId: args.userId,
        plan: plan.id,
        status: "active",
        stripeCustomerId: args.stripeCustomerId,
        createdAt: Date.now(),
      });
    }
    await ctx.scheduler.runAfter(0, internal.educationRunner.enrollInternal, {
      contactEmail: args.email,
    });
    await ctx.scheduler.runAfter(0, internal.sequenceRunner.exitSequence, {
      contactEmail: args.email,
      sequenceName: "dunning",
      reason: "payment_received",
    });
    return { created: true, alreadySent: Boolean(existingReceipt) };
  },
});

export const markPastDue = internalMutation({
  args: {
    email: v.string(),
    amount: v.string(),
    invoiceId: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", args.email))
      .unique();
    if (user) {
      const rows = await ctx.db
        .query("subscriptions")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .collect();
      for (const row of rows) {
        if (row.status === "active" || row.status === "trialing") {
          await ctx.db.patch(row._id, { status: "past_due" });
        }
      }
    }
    await ctx.scheduler.runAfter(0, internal.sequenceRunner.enrollInternal, {
      contactEmail: args.email,
      sequenceName: "dunning",
      templateVars: JSON.stringify({
        first_name: user?.name?.split(" ")[0] || "there",
        amount: args.amount,
        invoice_id: args.invoiceId,
      }),
    });
    await ctx.scheduler.runAfter(0, internal.sequenceRunner.processDue, {});
    return null;
  },
});

export const subscriptionForUser = internalQuery({
  args: { userId: v.id("users") },
  returns: v.union(
    v.null(),
    v.object({ stripeSubscriptionId: v.union(v.string(), v.null()) }),
  ),
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
    const current = rows.find(
      (row) =>
        row.status === "active" ||
        row.status === "trialing" ||
        row.status === "past_due",
    );
    if (!current) return null;
    return { stripeSubscriptionId: current.stripeSubscriptionId ?? null };
  },
});

export const markCancelled = internalMutation({
  args: { userId: v.id("users") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
    for (const row of rows) {
      if (
        row.status === "active" ||
        row.status === "trialing" ||
        row.status === "past_due"
      ) {
        await ctx.db.patch(row._id, { status: "cancelled" });
      }
    }
    return null;
  },
});

export const userIdFromEmail = internalQuery({
  args: { email: v.string() },
  returns: v.union(v.null(), v.id("users")),
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", args.email))
      .unique();
    return user?._id ?? null;
  },
});
