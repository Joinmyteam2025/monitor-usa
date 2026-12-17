import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  internalAction,
  internalMutation,
  internalQuery,
} from "./_generated/server";
import { sendTransactionalEmail, sendTransactionalSms } from "./emailDelivery";
import {
  messageVars,
  renderTemplate,
  SEQUENCES,
  type SequenceStep,
} from "./sequences";

const DECISION_DELAY_MS = 72 * 60 * 60 * 1000;

export const listWork = internalQuery({
  args: {},
  returns: v.object({
    enrollments: v.array(v.any()),
    decisionCandidates: v.array(
      v.object({ email: v.string(), name: v.string() }),
    ),
  }),
  handler: async (ctx) => {
    const enrollments = [];
    for (const sequenceName of Object.keys(SEQUENCES)) {
      const rows = await ctx.db
        .query("sequenceEnrollments")
        .withIndex("by_sequence", (q) =>
          q.eq("sequenceName", sequenceName).eq("status", "active"),
        )
        .take(50);
      enrollments.push(...rows);
    }

    const users = await ctx.db.query("users").take(200);
    const decisionCandidates = [];
    for (const user of users) {
      if (!user.email) continue;
      if (Date.now() - user._creationTime < DECISION_DELAY_MS) continue;
      const subs = await ctx.db
        .query("subscriptions")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .collect();
      const active = subs.some(
        (sub) => sub.status === "active" || sub.status === "trialing",
      );
      if (active) continue;
      const existing = await ctx.db
        .query("sequenceEnrollments")
        .withIndex("by_email", (q) => q.eq("contactEmail", user.email!))
        .collect();
      const already = existing.some(
        (row) => row.sequenceName === "decision",
      );
      if (already) continue;
      decisionCandidates.push({
        email: user.email,
        name: user.name || "",
      });
    }

    return { enrollments, decisionCandidates };
  },
});

export const enrollInternal = internalMutation({
  args: {
    contactEmail: v.string(),
    sequenceName: v.string(),
    templateVars: v.optional(v.string()),
  },
  returns: v.object({ enrolled: v.boolean() }),
  handler: async (ctx, args) => {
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
      return { enrolled: false };
    }
    await ctx.db.insert("sequenceEnrollments", {
      contactEmail: args.contactEmail,
      sequenceName: args.sequenceName,
      currentStep: 0,
      status: "active",
      enrolledAt: Date.now(),
      templateVars: args.templateVars,
    });
    return { enrolled: true };
  },
});

export const markStep = internalMutation({
  args: {
    enrollmentId: v.id("sequenceEnrollments"),
    nextStep: v.number(),
    done: v.boolean(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.enrollmentId, {
      currentStep: args.nextStep,
      lastStepAt: Date.now(),
      status: args.done ? "completed" : "active",
      exitReason: args.done ? "completed" : undefined,
    });
    return null;
  },
});

export const logDelivery = internalMutation({
  args: {
    to: v.string(),
    subject: v.string(),
    kind: v.string(),
    status: v.union(
      v.literal("sent"),
      v.literal("failed"),
      v.literal("skipped"),
    ),
    provider: v.optional(v.string()),
    error: v.optional(v.string()),
    ref: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.insert("emailDeliveries", {
      ...args,
      createdAt: Date.now(),
    });
    return null;
  },
});

export const exitSequence = internalMutation({
  args: { contactEmail: v.string(), sequenceName: v.string(), reason: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("sequenceEnrollments")
      .withIndex("by_email", (q) => q.eq("contactEmail", args.contactEmail))
      .collect();
    for (const row of rows) {
      if (row.sequenceName === args.sequenceName && row.status === "active") {
        await ctx.db.patch(row._id, {
          status: "exited",
          exitReason: args.reason,
        });
      }
    }
    return null;
  },
});

export const phoneForEmailQuery = internalQuery({
  args: { email: v.string() },
  returns: v.string(),
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", args.email))
      .unique();
    return user?.phone || "";
  },
});

function dueStep(enrollment: Doc<"sequenceEnrollments">): SequenceStep | null {
  const steps = SEQUENCES[enrollment.sequenceName];
  if (!steps) return null;
  const step = steps[enrollment.currentStep];
  if (!step) return null;
  const dueAt = enrollment.enrolledAt + step.delayHours * 60 * 60 * 1000;
  if (Date.now() < dueAt) return null;
  return step;
}

export const processDue = internalAction({
  args: {},
  returns: v.object({ processed: v.number(), enrolledDecisions: v.number() }),
  handler: async (ctx) => {
    const work = await ctx.runQuery(internal.sequenceRunner.listWork, {});
    let enrolledDecisions = 0;
    for (const candidate of work.decisionCandidates) {
      const result = await ctx.runMutation(internal.sequenceRunner.enrollInternal, {
        contactEmail: candidate.email,
        sequenceName: "decision",
      });
      if (result.enrolled) enrolledDecisions += 1;
    }

    const fresh = await ctx.runQuery(internal.sequenceRunner.listWork, {});
    let processed = 0;
    for (const enrollment of fresh.enrollments as Doc<"sequenceEnrollments">[]) {
      const step = dueStep(enrollment);
      const steps = SEQUENCES[enrollment.sequenceName] ?? [];
      if (!step) {
        if (enrollment.currentStep >= steps.length && steps.length > 0) {
          await ctx.runMutation(internal.sequenceRunner.markStep, {
            enrollmentId: enrollment._id as Id<"sequenceEnrollments">,
            nextStep: enrollment.currentStep,
            done: true,
          });
        }
        continue;
      }
      const extra = enrollment.templateVars
        ? (JSON.parse(enrollment.templateVars) as Record<string, string>)
        : {};
      const firstName = extra.first_name || enrollment.contactEmail.split("@")[0];
      const vars = messageVars({ ...extra, first_name: firstName });
      const body = renderTemplate(step.body, vars);
      const subject = renderTemplate(step.subject || "MonitorUSA™", vars);
      let result;
      if (step.channel === "sms") {
        const phone =
          extra.phone ||
          (await ctx.runQuery(internal.sequenceRunner.phoneForEmailQuery, {
            email: enrollment.contactEmail,
          }));
        result = await sendTransactionalSms({
          to: phone,
          body,
          email: enrollment.contactEmail,
        });
      } else {
        result = await sendTransactionalEmail({
          to: enrollment.contactEmail,
          subject,
          text: body,
          kind: "sequence",
        });
      }
      await ctx.runMutation(internal.sequenceRunner.logDelivery, {
        to: enrollment.contactEmail,
        subject,
        kind: `sequence:${enrollment.sequenceName}:${step.step}`,
        status: result.status,
        provider: result.provider,
        error: result.error,
      });
      if (result.status === "failed" && step.channel === "email") {
        continue;
      }
      const nextStep = enrollment.currentStep + 1;
      await ctx.runMutation(internal.sequenceRunner.markStep, {
        enrollmentId: enrollment._id,
        nextStep,
        done: nextStep >= steps.length,
      });
      processed += 1;
      if (processed >= 25) break;
    }
    if (enrolledDecisions > 0) {
      await ctx.scheduler.runAfter(0, internal.sequenceRunner.processDue, {});
    }
    return { processed, enrolledDecisions };
  },
});
