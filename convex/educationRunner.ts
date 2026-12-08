import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  internalAction,
  internalMutation,
  internalQuery,
} from "./_generated/server";
import { COMPANY } from "./company";
import { sendTransactionalEmail } from "./emailDelivery";
import { EDUCATION_CALENDAR } from "./educationCalendar";
import { messageVars, renderTemplate } from "./sequences";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const listDue = internalQuery({
  args: {},
  returns: v.array(
    v.object({
      id: v.id("educationEnrollments"),
      email: v.string(),
      week: v.number(),
      subject: v.string(),
      lesson: v.string(),
    }),
  ),
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("educationEnrollments")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .take(100);
    const due = [];
    for (const row of rows) {
      const elapsed = Date.now() - (row.lastSentAt || row.enrolledAt);
      const neverSent = row.lastSentAt === 0;
      if (!neverSent && elapsed < WEEK_MS) continue;
      const lesson = EDUCATION_CALENDAR.find((item) => item.week === row.currentWeek);
      if (!lesson) continue;
      due.push({
        id: row._id,
        email: row.contactEmail,
        week: row.currentWeek,
        subject: lesson.subject,
        lesson: lesson.lesson,
      });
    }
    return due;
  },
});

export const advance = internalMutation({
  args: { id: v.id("educationEnrollments") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const row = await ctx.db.get(args.id);
    if (!row || row.status !== "active") return null;
    const completedWeeks = [...row.completedWeeks, row.currentWeek];
    const nextWeek = row.currentWeek + 1;
    if (nextWeek > EDUCATION_CALENDAR.length) {
      await ctx.db.patch(row._id, {
        completedWeeks,
        status: "completed",
        lastSentAt: Date.now(),
      });
      return null;
    }
    await ctx.db.patch(row._id, {
      currentWeek: nextWeek,
      completedWeeks,
      lastSentAt: Date.now(),
    });
    return null;
  },
});

export const enrollInternal = internalMutation({
  args: { contactEmail: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("educationEnrollments")
      .withIndex("by_email", (q) => q.eq("contactEmail", args.contactEmail))
      .collect();
    if (existing.some((row) => row.status === "active")) return null;
    await ctx.db.insert("educationEnrollments", {
      contactEmail: args.contactEmail,
      currentWeek: 1,
      status: "active",
      enrolledAt: Date.now(),
      lastSentAt: 0,
      completedWeeks: [],
      pauseReason: "",
    });
    return null;
  },
});

export const sendDue = internalAction({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const due = await ctx.runQuery(internal.educationRunner.listDue, {});
    let sent = 0;
    for (const item of due) {
      const vars = messageVars({ first_name: item.email.split("@")[0] });
      const text = renderTemplate(
        `Hi {{first_name}},

${item.lesson}

Open your dashboard: {{dashboard_url}}

${COMPANY.supportEmail}`,
        vars,
      );
      const result = await sendTransactionalEmail({
        to: item.email,
        subject: item.subject,
        text,
        kind: "education",
      });
      await ctx.runMutation(internal.sequenceRunner.logDelivery, {
        to: item.email,
        subject: item.subject,
        kind: `education:${item.week}`,
        status: result.status,
        provider: result.provider,
        error: result.error,
      });
      if (result.status === "failed") continue;
      await ctx.runMutation(internal.educationRunner.advance, { id: item.id });
      sent += 1;
    }
    return sent;
  },
});
