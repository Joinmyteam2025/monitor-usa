import { COMPANY } from "./company";

declare const process: { env: Record<string, string | undefined> };

export type EmailKind =
  | "verification"
  | "password_reset"
  | "welcome"
  | "sequence"
  | "education"
  | "receipt"
  | "signup_notice"
  | "billing";

export type SendEmailInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  kind: EmailKind;
};

export type SendResult = {
  status: "sent" | "failed" | "skipped";
  provider?: string;
  error?: string;
};

function fromAddress(): string {
  return (
    process.env.AUTH_EMAIL_FROM ||
    `${COMPANY.productName} <onboarding@monitorusa.ai>`
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function textToHtml(subject: string, text: string): string {
  const body = escapeHtml(text).replace(/\n/g, "<br/>");
  return `<!DOCTYPE html><html><body style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;color:#0B1B2B;line-height:1.5">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <p style="font-weight:700;color:#0B1B2B">${escapeHtml(COMPANY.productName)}</p>
    <h1 style="font-size:20px">${escapeHtml(subject)}</h1>
    <p>${body}</p>
    <p style="color:#64748b;font-size:12px">${escapeHtml(COMPANY.legalName)}<br/>${escapeHtml(COMPANY.street)}<br/>${escapeHtml(COMPANY.city)}, ${escapeHtml(COMPANY.region)} ${escapeHtml(COMPANY.postalCode)}<br/>${escapeHtml(COMPANY.phoneDisplay)}</p>
  </div></body></html>`;
}

async function sendViaResend(input: SendEmailInput): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { status: "skipped", error: "RESEND_API_KEY is not set" };
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromAddress(),
      to: [input.to],
      subject: input.subject,
      html: input.html ?? textToHtml(input.subject, input.text),
      text: input.text,
      reply_to: COMPANY.supportEmail,
    }),
  });
  if (!response.ok) {
    const error = await response.text();
    return { status: "failed", provider: "resend", error };
  }
  return { status: "sent", provider: "resend" };
}

async function ghlUpsertContact(input: {
  email?: string;
  phone?: string;
  name?: string;
}): Promise<string> {
  const apiKey = process.env.HIGHLEVEL_API_KEY;
  const locationId = process.env.HIGHLEVEL_LOCATION_ID;
  if (!apiKey || !locationId) {
    throw new Error("HIGHLEVEL_API_KEY and HIGHLEVEL_LOCATION_ID are required");
  }
  const [firstName, ...rest] = (input.name || "").split(" ");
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
        email: input.email,
        phone: input.phone,
        firstName: firstName || undefined,
        lastName: rest.join(" ") || undefined,
        source: "MonitorUSA.ai",
        tags: ["monitor_usa"],
      }),
    },
  );
  const body = (await response.json()) as {
    contact?: { id?: string };
    id?: string;
  };
  if (!response.ok) {
    throw new Error(`HighLevel contact upsert failed (${response.status})`);
  }
  const contactId = body.contact?.id || body.id;
  if (!contactId) throw new Error("HighLevel did not return a contact id");
  return contactId;
}

async function sendViaHighLevel(input: SendEmailInput): Promise<SendResult> {
  if (!process.env.HIGHLEVEL_API_KEY || !process.env.HIGHLEVEL_LOCATION_ID) {
    return {
      status: "skipped",
      error: "HIGHLEVEL_API_KEY or HIGHLEVEL_LOCATION_ID is not set",
    };
  }
  try {
    const contactId = await ghlUpsertContact({ email: input.to });
    const response = await fetch(
      "https://services.leadconnectorhq.com/conversations/messages",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.HIGHLEVEL_API_KEY}`,
          Version: "2021-07-28",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "Email",
          contactId,
          subject: input.subject,
          html: input.html ?? textToHtml(input.subject, input.text),
          emailFrom: fromAddress(),
        }),
      },
    );
    if (!response.ok) {
      return {
        status: "failed",
        provider: "highlevel",
        error: await response.text(),
      };
    }
    return { status: "sent", provider: "highlevel" };
  } catch (error) {
    return {
      status: "failed",
      provider: "highlevel",
      error: error instanceof Error ? error.message : "HighLevel email failed",
    };
  }
}

export async function sendTransactionalEmail(
  input: SendEmailInput,
): Promise<SendResult> {
  if (process.env.AUTH_EMAIL_DEV_LOG === "true") {
    console.log(
      `[email:dev] to=${input.to} subject=${input.subject}\n${input.text}`,
    );
    return { status: "sent", provider: "dev-log" };
  }
  if (process.env.RESEND_API_KEY) {
    const result = await sendViaResend(input);
    if (result.status === "sent") return result;
    if (process.env.HIGHLEVEL_API_KEY && process.env.HIGHLEVEL_LOCATION_ID) {
      const fallback = await sendViaHighLevel(input);
      if (fallback.status === "sent") return fallback;
      return {
        status: "failed",
        provider: "resend",
        error: result.error || fallback.error,
      };
    }
    return result;
  }
  if (process.env.HIGHLEVEL_API_KEY && process.env.HIGHLEVEL_LOCATION_ID) {
    return await sendViaHighLevel(input);
  }
  return {
    status: "failed",
    error:
      "No email provider configured. Set RESEND_API_KEY (and AUTH_EMAIL_FROM), or HIGHLEVEL_API_KEY and HIGHLEVEL_LOCATION_ID.",
  };
}

export async function sendTransactionalSms(input: {
  to: string;
  body: string;
  email?: string;
}): Promise<SendResult> {
  const phone = input.to.trim();
  if (!phone) {
    return { status: "skipped", error: "No phone number on the account" };
  }
  if (process.env.AUTH_EMAIL_DEV_LOG === "true") {
    console.log(`[sms:dev] to=${phone}\n${input.body}`);
    return { status: "sent", provider: "dev-log" };
  }
  if (process.env.HIGHLEVEL_API_KEY && process.env.HIGHLEVEL_LOCATION_ID) {
    try {
      const contactId = await ghlUpsertContact({
        email: input.email,
        phone,
      });
      const response = await fetch(
        "https://services.leadconnectorhq.com/conversations/messages",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.HIGHLEVEL_API_KEY}`,
            Version: "2021-07-28",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            type: "SMS",
            contactId,
            message: input.body,
          }),
        },
      );
      if (!response.ok) {
        return {
          status: "failed",
          provider: "highlevel",
          error: await response.text(),
        };
      }
      return { status: "sent", provider: "highlevel" };
    } catch (error) {
      return {
        status: "failed",
        provider: "highlevel",
        error: error instanceof Error ? error.message : "HighLevel SMS failed",
      };
    }
  }
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  if (sid && token && from) {
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${btoa(`${sid}:${token}`)}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          To: phone,
          From: from,
          Body: input.body,
        }),
      },
    );
    if (!response.ok) {
      return { status: "failed", provider: "twilio", error: await response.text() };
    }
    return { status: "sent", provider: "twilio" };
  }
  return {
    status: "skipped",
    error:
      "No SMS provider configured. Set HIGHLEVEL_API_KEY and HIGHLEVEL_LOCATION_ID, or TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER.",
  };
}

export function missingEmailProviderMessage(): string {
  return "Email is not configured. Set RESEND_API_KEY and AUTH_EMAIL_FROM, or HIGHLEVEL_API_KEY and HIGHLEVEL_LOCATION_ID, on the Convex deployment.";
}
