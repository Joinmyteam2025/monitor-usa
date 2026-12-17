import { Email } from "@convex-dev/auth/providers/Email";
import { siteUrl } from "./company";
import {
  missingEmailProviderMessage,
  sendTransactionalEmail,
  textToHtml,
} from "./emailDelivery";

function generateOTP() {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return String(array[0] % 1000000).padStart(6, "0");
}

async function deliverCode(input: {
  email: string;
  token: string;
  kind: "verification" | "password_reset";
  subject: string;
  path: string;
  intro: string;
}) {
  const link = `${siteUrl()}${input.path}?email=${encodeURIComponent(input.email)}&code=${encodeURIComponent(input.token)}`;
  const text = `${input.intro}

Your code: ${input.token}

Or open this link:
${link}

This code expires in 15 minutes. If you did not request it, you can ignore this email.`;
  const result = await sendTransactionalEmail({
    to: input.email,
    subject: input.subject,
    text,
    html: textToHtml(input.subject, text),
    kind: input.kind,
  });
  if (result.status !== "sent") {
    console.error(`[email] ${input.kind} failed`, result.error);
    throw new Error(result.error || missingEmailProviderMessage());
  }
  console.log(`[email] ${input.kind} sent to ${input.email} via ${result.provider}`);
}

export const MonitorEmail = Email({
  id: "monitor-email",
  maxAge: 60 * 15,
  async generateVerificationToken() {
    return generateOTP();
  },
  async sendVerificationRequest({ identifier: email, token }) {
    await deliverCode({
      email,
      token,
      kind: "verification",
      subject: "Verify your MonitorUSA™ email",
      path: "/verify-email",
      intro: "Enter this code to verify your email and finish creating your account.",
    });
  },
});

export const MonitorPasswordReset = Email({
  id: "monitor-password-reset",
  maxAge: 60 * 15,
  async generateVerificationToken() {
    return generateOTP();
  },
  async sendVerificationRequest({ identifier: email, token }) {
    await deliverCode({
      email,
      token,
      kind: "password_reset",
      subject: "Reset your MonitorUSA™ password",
      path: "/reset-password",
      intro: "Enter this code to set a new password.",
    });
  },
});
