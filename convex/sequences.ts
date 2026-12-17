import { COMPANY, siteUrl } from "./company";
import { PLANS } from "./plans";

export type SequenceChannel = "email" | "sms";

export type SequenceStep = {
  step: number;
  channel: SequenceChannel;
  delayHours: number;
  subject: string;
  body: string;
};

const prices = {
  smart: `${PLANS[0].priceLabel}/mo`,
  protect: `${PLANS[1].priceLabel}/mo`,
  command: `${PLANS[2].priceLabel}/mo`,
};

function planList(): string {
  return `Smart Watch ${prices.smart}, AI Protect ${prices.protect}, Total Command ${prices.command}. Month-to-month. Cancel anytime.`;
}

export const SEQUENCES: Record<string, SequenceStep[]> = {
  trial_onboarding: [
    {
      step: 1,
      channel: "email",
      delayHours: 0,
      subject: "Welcome to MonitorUSA™",
      body: `Hi {{first_name}},

Your MonitorUSA™ account is ready.

Do these three things in the portal:
1. Add a property: {{properties_url}}
2. Register the devices on that property: {{devices_url}}
3. Add emergency contacts: {{contacts_url}}

Registered devices stay offline until a monitoring connection is configured. The portal stores your property, devices, contacts, and alerts.

${planList()}
Choose a plan: {{billing_url}}

{{support_email}}`,
    },
    {
      step: 2,
      channel: "sms",
      delayHours: 1,
      subject: "",
      body: `MonitorUSA™: your account is ready. Add a property here: {{properties_url}}`,
    },
    {
      step: 3,
      channel: "email",
      delayHours: 24,
      subject: "Add the property you want on your account",
      body: `Hi {{first_name}},

Add the home or building you want listed: {{properties_url}}

You can update the armed status, devices, and contacts from the dashboard: {{dashboard_url}}`,
    },
    {
      step: 4,
      channel: "email",
      delayHours: 72,
      subject: "Add emergency contacts",
      body: `Hi {{first_name}},

Add the people who should be listed for each property: {{contacts_url}}

Support: {{support_email}}`,
    },
    {
      step: 5,
      channel: "email",
      delayHours: 168,
      subject: "Your MonitorUSA™ plan options",
      body: `Hi {{first_name}},

${planList()}

Billing: {{billing_url}}`,
    },
  ],
  new_lead: [
    {
      step: 1,
      channel: "email",
      delayHours: 0,
      subject: "MonitorUSA™ plans",
      body: `Hi {{first_name}},

MonitorUSA™ is AI-assisted alarm monitoring from ${COMPANY.legalName}.

${planList()}

Create an account: {{signup_url}}
Questions: {{support_email}}
${COMPANY.phoneDisplay}`,
    },
  ],
  decision: [
    {
      step: 1,
      channel: "email",
      delayHours: 0,
      subject: "Pick a MonitorUSA™ plan when you are ready",
      body: `Hi {{first_name}},

Your account does not have an active plan yet.

${planList()}

Review billing: {{billing_url}}`,
    },
  ],
  dunning: [
    {
      step: 1,
      channel: "email",
      delayHours: 0,
      subject: "Action needed: payment update required",
      body: `Hi {{first_name}},

Your latest MonitorUSA™ payment of {{amount}} did not process.

Invoice: {{invoice_id}}
Update payment: {{billing_url}}

{{support_email}}`,
    },
    {
      step: 2,
      channel: "email",
      delayHours: 48,
      subject: "Payment reminder",
      body: `Hi {{first_name}},

Your payment of {{amount}} is still outstanding. Update it here: {{billing_url}}`,
    },
    {
      step: 3,
      channel: "email",
      delayHours: 120,
      subject: "MonitorUSA™ payment still outstanding",
      body: `Hi {{first_name}},

{{amount}} is still unpaid. Update payment: {{billing_url}}
Support: {{support_email}}`,
    },
    {
      step: 4,
      channel: "email",
      delayHours: 168,
      subject: "Final notice: MonitorUSA™ payment",
      body: `Hi {{first_name}},

{{amount}} is still unpaid. Your monitoring plan can be interrupted until payment is updated: {{billing_url}}

Your portal data is not deleted by this notice.`,
    },
  ],
  demo_confirmation: [
    {
      step: 1,
      channel: "email",
      delayHours: 0,
      subject: "A walkthrough of your MonitorUSA™ portal",
      body: `Hi {{first_name}},

There is no separate demo appointment on this account. Use the live portal:

Dashboard: {{dashboard_url}}
Properties: {{properties_url}}
Devices: {{devices_url}}
Contacts: {{contacts_url}}
Plans: {{billing_url}}`,
    },
  ],
  no_show: [
    {
      step: 1,
      channel: "email",
      delayHours: 0,
      subject: "Your MonitorUSA™ dashboard is still open",
      body: `Hi {{first_name}},

You can pick up setup here: {{dashboard_url}}

${planList()}`,
    },
  ],
};

export function renderTemplate(
  template: string,
  vars: Record<string, string>,
): string {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key: string) => {
    return vars[key] ?? "";
  });
}

export function messageVars(
  extra: Record<string, string> = {},
): Record<string, string> {
  const site = siteUrl();
  return {
    first_name: "there",
    dashboard_url: `${site}/dashboard`,
    properties_url: `${site}/properties`,
    devices_url: `${site}/devices`,
    contacts_url: `${site}/contacts`,
    billing_url: `${site}/settings`,
    signup_url: `${site}/signup`,
    support_email: COMPANY.supportEmail,
    amount: "",
    invoice_id: "",
    price_smart_watch: PLANS[0].priceLabel,
    price_ai_protect: PLANS[1].priceLabel,
    price_total_command: PLANS[2].priceLabel,
    ...extra,
  };
}
