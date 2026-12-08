import { v } from "convex/values";
import { internalQuery, mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireAdmin } from "./guards";
import { SEQUENCES } from "./sequences";

const role = v.union(v.literal("admin"), v.literal("user"));

export const userEmail = internalQuery({
  args: { userId: v.id("users") },
  returns: v.union(
    v.null(),
    v.object({
      email: v.optional(v.string()),
      name: v.optional(v.string()),
      phone: v.optional(v.string()),
    }),
  ),
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return null;
    return { email: user.email, name: user.name, phone: user.phone };
  },
});

export const overview = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").take(200);
    const properties = await ctx.db.query("properties").take(200);
    const devices = await ctx.db.query("devices").take(200);
    const alerts = await ctx.db.query("alerts").take(200);
    const subscriptions = await ctx.db.query("subscriptions").take(200);
    const deliveries = await ctx.db.query("emailDeliveries").order("desc").take(50);
    const sequences = await ctx.db.query("sequenceEnrollments").take(200);
    return {
      metrics: {
        users: users.length,
        admins: users.filter((user) => user.role === "admin").length,
        properties: properties.length,
        devices: devices.length,
        devicesOnline: devices.filter((device) => device.status === "online").length,
        activeAlerts: alerts.filter((alert) => alert.status === "active").length,
        activeSubscriptions: subscriptions.filter(
          (sub) => sub.status === "active" || sub.status === "trialing",
        ).length,
        activeSequences: sequences.filter((row) => row.status === "active").length,
      },
      users: users.map((user) => ({
        id: user._id,
        name: user.name ?? "",
        email: user.email ?? "",
        phone: user.phone ?? "",
        role: user.role === "admin" ? "admin" : "user",
        createdAt: user._creationTime,
      })),
      properties: properties.map((property) => ({
        id: property._id,
        name: property.name,
        address: `${property.address}, ${property.city}, ${property.state} ${property.zip}`,
        plan: property.plan,
        status: property.status,
        userId: property.userId,
      })),
      subscriptions: subscriptions.map((sub) => ({
        id: sub._id,
        userId: sub.userId,
        plan: sub.plan,
        status: sub.status,
        createdAt: sub.createdAt,
      })),
      alerts: alerts.slice(0, 30).map((alert) => ({
        id: alert._id,
        title: alert.title,
        severity: alert.severity,
        status: alert.status,
        createdAt: alert.createdAt,
      })),
      deliveries: deliveries.map((row) => ({
        id: row._id,
        to: row.to,
        subject: row.subject,
        kind: row.kind,
        status: row.status,
        provider: row.provider ?? "",
        error: row.error ?? "",
        createdAt: row.createdAt,
      })),
      sequenceNames: Object.keys(SEQUENCES),
    };
  },
});

export const setUserRole = mutation({
  args: { userId: v.id("users"), role },
  returns: v.null(),
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    if (admin._id === args.userId && args.role !== "admin") {
      throw new Error("You can't remove your own admin access.");
    }
    const target = await ctx.db.get(args.userId);
    if (!target) throw new Error("User not found");
    await ctx.db.patch(args.userId, { role: args.role });
    return null;
  },
});

export const enrollUser = mutation({
  args: {
    userId: v.id("users"),
    sequenceName: v.string(),
  },
  returns: v.object({ enrolled: v.boolean() }),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    if (!SEQUENCES[args.sequenceName]) throw new Error("Unknown sequence");
    const target = await ctx.db.get(args.userId);
    if (!target?.email) throw new Error("User has no email");
    const existing = await ctx.db
      .query("sequenceEnrollments")
      .withIndex("by_email", (q) => q.eq("contactEmail", target.email!))
      .collect();
    if (
      existing.some(
        (row) => row.sequenceName === args.sequenceName && row.status === "active",
      )
    ) {
      return { enrolled: false };
    }
    await ctx.db.insert("sequenceEnrollments", {
      contactEmail: target.email,
      sequenceName: args.sequenceName,
      currentStep: 0,
      status: "active",
      enrolledAt: Date.now(),
      templateVars: JSON.stringify({
        first_name: (target.name || target.email).split(" ")[0],
        phone: target.phone || "",
      }),
    });
    return { enrolled: true };
  },
});

export const userIdValidator = v.id("users");
export type AdminUserId = Id<"users">;
