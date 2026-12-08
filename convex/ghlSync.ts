/**
 * GoHighLevel contact sync. Runs only when HIGHLEVEL_API_KEY and
 * HIGHLEVEL_LOCATION_ID are set. Does not report success otherwise.
 */
import { v } from "convex/values";
import { action } from "./_generated/server";

declare const process: { env: Record<string, string | undefined> };

export const syncContactToGHL = action({
  args: {
    email: v.string(),
    name: v.string(),
    phone: v.optional(v.string()),
    lifecycleState: v.string(),
    leadScore: v.number(),
    healthScore: v.number(),
    source: v.optional(v.string()),
    plan: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
    customFields: v.optional(v.any()),
  },
  returns: v.object({
    synced: v.boolean(),
    reason: v.optional(v.string()),
  }),
  handler: async (_ctx, args) => {
    const apiKey = process.env.HIGHLEVEL_API_KEY;
    const locationId = process.env.HIGHLEVEL_LOCATION_ID;
    if (!apiKey || !locationId) {
      return {
        synced: false,
        reason: "HIGHLEVEL_API_KEY or HIGHLEVEL_LOCATION_ID is not set",
      };
    }
    const [firstName, ...rest] = args.name.split(" ");
    const response = await fetch(
      "https://services.leadconnectorhq.com/contacts/upsert",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Version: "2021-07-28",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          locationId,
          email: args.email,
          phone: args.phone || "",
          firstName,
          lastName: rest.join(" "),
          tags: [`monitor_${args.lifecycleState.toLowerCase()}`, ...(args.tags || [])],
          source: args.source || "MonitorUSA.ai",
        }),
      },
    );
    if (!response.ok) {
      return { synced: false, reason: await response.text() };
    }
    return { synced: true };
  },
});

export const moveToStage = action({
  args: {
    email: v.string(),
    pipeline: v.string(),
    stage: v.string(),
  },
  returns: v.object({ synced: v.boolean(), reason: v.optional(v.string()) }),
  handler: async () => {
    return {
      synced: false,
      reason:
        "Pipeline stage moves are not configured. Set them up in HighLevel; this portal does not invent stage ids.",
    };
  },
});

export const trackConversion = action({
  args: {
    email: v.string(),
    event: v.string(),
  },
  returns: v.object({ synced: v.boolean(), reason: v.optional(v.string()) }),
  handler: async (_ctx, args) => {
    console.log("[GHL] conversion", args.event, args.email);
    return {
      synced: false,
      reason: "No conversion endpoint is configured for this event.",
    };
  },
});
