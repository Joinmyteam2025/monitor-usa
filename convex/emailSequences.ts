import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin, requireUser } from "./guards";
import { SEQUENCES } from "./sequences";

export const NEW_LEAD_SEQUENCE = SEQUENCES.new_lead;
export const DEMO_CONFIRMATION_SEQUENCE = SEQUENCES.demo_confirmation;
export const NO_SHOW_SEQUENCE = SEQUENCES.no_show;
export const DECISION_SEQUENCE = SEQUENCES.decision;
export const TRIAL_ONBOARDING_SEQUENCE = SEQUENCES.trial_onboarding;
export const DUNNING_SEQUENCE = SEQUENCES.dunning;

export const enrollInSequence = mutation({
  args: {
    contactEmail: v.string(),
    sequenceName: v.string(),
  },
  returns: v.object({
    enrolled: v.boolean(),
    reason: v.optional(v.string()),
    enrollmentId: v.optional(v.id("sequenceEnrollments")),
  }),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    if (!SEQUENCES[args.sequenceName]) {
      throw new Error("Unknown sequence");
    }
    const existing = await ctx.db
      .query("sequenceEnrollments")
      .withIndex("by_email", (q) => q.eq("contactEmail", args.contactEmail))
      .collect();
    if (
      existing.some(
        (row) =>
          row.sequenceName === args.sequenceName && row.status === "active",
      )
    ) {
      return { enrolled: false, reason: "already_active" };
    }
    const id = await ctx.db.insert("sequenceEnrollments", {
      contactEmail: args.contactEmail,
      sequenceName: args.sequenceName,
      currentStep: 0,
      status: "active",
      enrolledAt: Date.now(),
    });
    return { enrolled: true, enrollmentId: id };
  },
});

export const exitAllSequences = mutation({
  args: { contactEmail: v.string(), reason: v.string() },
  returns: v.object({ exited: v.number() }),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const isAdmin = user.role === "admin";
    if (!isAdmin && user.email !== args.contactEmail) {
      throw new Error("You can only update your own sequences");
    }
    const active = await ctx.db
      .query("sequenceEnrollments")
      .withIndex("by_email", (q) => q.eq("contactEmail", args.contactEmail))
      .collect();
    let exited = 0;
    for (const enrollment of active) {
      if (enrollment.status !== "active") continue;
      await ctx.db.patch(enrollment._id, {
        status: "exited",
        exitReason: args.reason,
      });
      exited += 1;
    }
    return { exited };
  },
});

export const getActiveSequences = query({
  args: { contactEmail: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (user.role !== "admin" && user.email !== args.contactEmail) {
      throw new Error("You can only view your own sequences");
    }
    const rows = await ctx.db
      .query("sequenceEnrollments")
      .withIndex("by_email", (q) => q.eq("contactEmail", args.contactEmail))
      .collect();
    return rows.filter((row) => row.status === "active");
  },
});
