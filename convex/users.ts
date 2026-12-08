import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { isAdminEmail } from "./adminAllowlist";

export const ensureAccess = mutation({
  args: {},
  returns: v.union(
    v.null(),
    v.object({ role: v.union(v.literal("admin"), v.literal("user")) }),
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const user = await ctx.db.get(userId);
    if (!user) return null;
    if (user.email && isAdminEmail(user.email) && user.role !== "admin") {
      await ctx.db.patch(userId, { role: "admin" });
    } else if (!user.role) {
      await ctx.db.patch(userId, { role: "user" });
    }
    const next = await ctx.db.get(userId);
    const role: "admin" | "user" = next?.role === "admin" ? "admin" : "user";
    return { role };
  },
});


export const deleteAccount = mutation({
  args: {},
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const authAccounts = await ctx.db
      .query("authAccounts")
      .filter(q => q.eq(q.field("userId"), userId))
      .collect();
    for (const account of authAccounts) {
      await ctx.db.delete(account._id);
    }

    const authSessions = await ctx.db
      .query("authSessions")
      .filter(q => q.eq(q.field("userId"), userId))
      .collect();
    for (const session of authSessions) {
      await ctx.db.delete(session._id);
    }

    await ctx.db.delete(userId);

    return { success: true };
  },
});
