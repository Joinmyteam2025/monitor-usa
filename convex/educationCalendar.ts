/**
 * Weekly notes for paying customers. Lessons match the portal
 * (properties, devices, contacts, alerts, and the published plans).
 */
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./guards";

export const EDUCATION_CALENDAR = [
  {
    week: 1,
    subject: "Add the property on your MonitorUSA™ account",
    lesson: "Open Properties and save the home or building you want listed. This does not by itself connect alarm equipment.",
    cta: "Open properties",
    category: "onboarding",
  },
  {
    week: 2,
    subject: "Register the devices you already have",
    lesson: "On Devices, record cameras, sensors, and panels by name and location. New devices are saved as offline until a monitoring connection reports in.",
    cta: "Open devices",
    category: "onboarding",
  },
  {
    week: 3,
    subject: "Add emergency contacts",
    lesson: "Add the people who should be listed for each property, with a phone number and a priority.",
    cta: "Open contacts",
    category: "onboarding",
  },
  {
    week: 4,
    subject: "How arm, away, and night status work in the portal",
    lesson: "On the dashboard or Properties page you can set a property to armed, away, night, or disarmed. That status is stored on your account.",
    cta: "Open dashboard",
    category: "use",
  },
  {
    week: 5,
    subject: "What to do with an alert",
    lesson: "Open Alerts. Acknowledge an alert you have seen, or resolve it when you are done. Nothing in the portal dispatches police, fire, or EMS by itself.",
    cta: "Open alerts",
    category: "use",
  },
  {
    week: 6,
    subject: "Your plan and billing",
    lesson: "Smart Watch is $14.99/mo, AI Protect is $24.99/mo, and Total Command is $34.99/mo. Plans are month-to-month. Manage the subscription from Settings.",
    cta: "Open settings",
    category: "billing",
  },
  {
    week: 7,
    subject: "Use the in-app support assistant",
    lesson: "Support answers common questions about arming, alerts, devices, and contacts from saved replies. It is not a live dispatch center.",
    cta: "Open support",
    category: "support",
  },
  {
    week: 8,
    subject: "Review contacts and device status",
    lesson: "Once a month, confirm emergency contacts and check which devices are still offline. Offline means the portal has not received a connection from that device.",
    cta: "Review devices",
    category: "maintenance",
  },
];

export const enrollInEducation = mutation({
  args: {
    contactEmail: v.string(),
    startWeek: v.optional(v.number()),
  },
  returns: v.object({
    enrolled: v.boolean(),
    reason: v.optional(v.string()),
    enrollmentId: v.optional(v.id("educationEnrollments")),
  }),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db
      .query("educationEnrollments")
      .withIndex("by_email", (q) => q.eq("contactEmail", args.contactEmail))
      .collect();
    if (existing.some((row) => row.status === "active")) {
      return { enrolled: false, reason: "already_active" };
    }
    const id = await ctx.db.insert("educationEnrollments", {
      contactEmail: args.contactEmail,
      currentWeek: args.startWeek ?? 1,
      status: "active",
      enrolledAt: Date.now(),
      lastSentAt: 0,
      completedWeeks: [],
      pauseReason: "",
    });
    return { enrolled: true, enrollmentId: id };
  },
});

export const getNextEducationEmail = query({
  args: { contactEmail: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const rows = await ctx.db
      .query("educationEnrollments")
      .withIndex("by_email", (q) => q.eq("contactEmail", args.contactEmail))
      .collect();
    const enrollment = rows.find((row) => row.status === "active");
    if (!enrollment) return null;
    const week = EDUCATION_CALENDAR.find((item) => item.week === enrollment.currentWeek);
    if (!week) return null;
    return {
      enrollment,
      email: week,
      daysSinceLastSent:
        enrollment.lastSentAt > 0
          ? Math.floor((Date.now() - enrollment.lastSentAt) / (1000 * 60 * 60 * 24))
          : null,
    };
  },
});

export const advanceEducationWeek = mutation({
  args: { contactEmail: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const rows = await ctx.db
      .query("educationEnrollments")
      .withIndex("by_email", (q) => q.eq("contactEmail", args.contactEmail))
      .collect();
    const enrollment = rows.find((row) => row.status === "active");
    if (!enrollment) return null;
    const completedWeeks = [...enrollment.completedWeeks, enrollment.currentWeek];
    const nextWeek = enrollment.currentWeek + 1;
    if (nextWeek > EDUCATION_CALENDAR.length) {
      await ctx.db.patch(enrollment._id, {
        completedWeeks,
        status: "completed",
        lastSentAt: Date.now(),
      });
      return { completed: true, week: EDUCATION_CALENDAR.length };
    }
    await ctx.db.patch(enrollment._id, {
      currentWeek: nextWeek,
      completedWeeks,
      lastSentAt: Date.now(),
    });
    return { completed: false, nextWeek };
  },
});

export const pauseEducation = mutation({
  args: { contactEmail: v.string(), reason: v.string() },
  returns: v.union(v.null(), v.object({ paused: v.boolean() })),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const rows = await ctx.db
      .query("educationEnrollments")
      .withIndex("by_email", (q) => q.eq("contactEmail", args.contactEmail))
      .collect();
    const enrollment = rows.find((row) => row.status === "active");
    if (!enrollment) return null;
    await ctx.db.patch(enrollment._id, {
      status: "paused",
      pauseReason: args.reason,
    });
    return { paused: true };
  },
});

export const resumeEducation = mutation({
  args: { contactEmail: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const rows = await ctx.db
      .query("educationEnrollments")
      .withIndex("by_email", (q) => q.eq("contactEmail", args.contactEmail))
      .collect();
    const enrollment = rows.find((row) => row.status === "paused");
    if (!enrollment) return null;
    await ctx.db.patch(enrollment._id, {
      status: "active",
      pauseReason: "",
    });
    return { resumed: true, currentWeek: enrollment.currentWeek };
  },
});

export const getEducationStats = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const enrollments = await ctx.db.query("educationEnrollments").collect();
    const activeEnrollments = enrollments.filter((row) => row.status === "active");
    return {
      total: enrollments.length,
      active: activeEnrollments.length,
      paused: enrollments.filter((row) => row.status === "paused").length,
      completed: enrollments.filter((row) => row.status === "completed").length,
      avgWeek:
        activeEnrollments.length > 0
          ? Math.round(
              activeEnrollments.reduce((sum, row) => sum + row.currentWeek, 0) /
                activeEnrollments.length,
            )
          : 0,
    };
  },
});
