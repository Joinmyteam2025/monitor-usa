/**
 * Signup notice. Email goes to the admin allowlist.
 * Slack and HighLevel run only when their env vars are set.
 * No phone numbers or third-party secrets are stored in this file.
 */
import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { adminEmailAllowlist } from "./adminAllowlist";
import { COMPANY } from "./company";
import { sendTransactionalEmail } from "./emailDelivery";

declare const process: { env: Record<string, string | undefined> };

export const notifyNewRegistration = internalAction({
  args: {
    firstName: v.string(),
    lastName: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (_ctx, args) => {
    const fullName = `${args.firstName} ${args.lastName}`.trim() || args.email;
    const text = `New MonitorUSA signup\n\nName: ${fullName}\nEmail: ${args.email}\nPhone: ${args.phone || "-"}\n`;

    for (const adminEmail of adminEmailAllowlist()) {
      const result = await sendTransactionalEmail({
        to: adminEmail,
        subject: "New MonitorUSA signup",
        text,
        kind: "signup_notice",
      });
      if (result.status !== "sent") {
        console.error("[signup notice]", result.error);
      }
    }

    const slackWebhook = process.env.SLACK_WEBHOOK_URL;
    if (slackWebhook) {
      try {
        await fetch(slackWebhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
      } catch (error) {
        console.error("[signup notice] Slack webhook failed", error);
      }
    }

    const ghlKey = process.env.HIGHLEVEL_API_KEY;
    const locationId = process.env.HIGHLEVEL_LOCATION_ID;
    if (ghlKey && locationId) {
      try {
        await fetch("https://services.leadconnectorhq.com/contacts/upsert", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${ghlKey}`,
            Version: "2021-07-28",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            locationId,
            firstName: args.firstName,
            lastName: args.lastName,
            email: args.email,
            phone: args.phone || "",
            tags: ["monitor_usa", "portal_signup"],
            source: COMPANY.productName,
          }),
        });
      } catch (error) {
        console.error("[signup notice] HighLevel upsert failed", error);
      }
    }

    return null;
  },
});
