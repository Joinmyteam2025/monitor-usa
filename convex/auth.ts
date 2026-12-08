import { convexAuth, getAuthUserId } from "@convex-dev/auth/server";
import { Password } from "@convex-dev/auth/providers/Password";
import { query } from "./_generated/server";
import { internal } from "./_generated/api";
import { isAdminEmail } from "./adminAllowlist";
import { MonitorEmail, MonitorPasswordReset } from "./authEmails";
import { TestCredentials } from "./testAuth";

declare const process: { env: Record<string, string | undefined> };

function decodePrivateKey(key: string | undefined): string | undefined {
  if (!key) return undefined;
  if (key.includes("\n")) return key;
  if (key.startsWith("-----BEGIN")) {
    return key
      .replace("-----BEGIN PRIVATE KEY----- ", "-----BEGIN PRIVATE KEY-----\n")
      .replace(" -----END PRIVATE KEY-----", "\n-----END PRIVATE KEY-----")
      .split(" ")
      .join("\n");
  }
  try {
    return atob(key);
  } catch {
    return key;
  }
}

const authPrivateKey = process.env.AUTH_PRIVATE_KEY;
if (authPrivateKey) {
  process.env.AUTH_PRIVATE_KEY = decodePrivateKey(authPrivateKey);
}

const jwtPrivateKey = process.env.JWT_PRIVATE_KEY;
if (jwtPrivateKey) {
  process.env.JWT_PRIVATE_KEY = decodePrivateKey(jwtPrivateKey);
}

const providers = [
  Password({
    verify: MonitorEmail,
    reset: MonitorPasswordReset,
    profile(params) {
      const phone = typeof params.phone === "string" ? params.phone.trim() : "";
      const name = typeof params.name === "string" ? params.name : "";
      return {
        email: String(params.email ?? ""),
        ...(name ? { name } : {}),
        ...(phone ? { phone } : {}),
      };
    },
  }),
];

if (
  process.env.AUTH_TEST_LOGIN === "true" ||
  process.env.VIKTOR_SPACES_IS_PREVIEW === "true"
) {
  providers.push(TestCredentials);
}

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers,
  callbacks: {
    async afterUserCreatedOrUpdated(ctx, args) {
      const user = await ctx.db.get(args.userId);
      if (!user) return;
      const email = (user.email || args.profile.email || "").toLowerCase();
      if (email && isAdminEmail(email)) {
        if (user.role !== "admin") {
          await ctx.db.patch(args.userId, { role: "admin" });
        }
      } else if (!user.role) {
        await ctx.db.patch(args.userId, { role: "user" });
      }
      if (args.existingUserId !== null || !email) return;

      const nameParts = (user.name || "").split(" ");
      await ctx.scheduler.runAfter(0, internal.sequenceRunner.enrollInternal, {
        contactEmail: email,
        sequenceName: "trial_onboarding",
        templateVars: JSON.stringify({
          first_name: nameParts[0] || "there",
          phone: user.phone || "",
        }),
      });
      await ctx.scheduler.runAfter(0, internal.sequenceRunner.processDue, {});
      await ctx.scheduler.runAfter(0, internal.registrationNotify.notifyNewRegistration, {
        firstName: nameParts[0] || "",
        lastName: nameParts.slice(1).join(" "),
        email,
        phone: user.phone,
      });
    },
  },
});

export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    return await ctx.db.get(userId);
  },
});
