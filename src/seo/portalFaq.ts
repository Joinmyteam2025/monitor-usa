import { COMPANY } from "../../convex/company";
import { PLANS } from "../../convex/plans";

/** Visible FAQ on /faq. llms.txt and FAQPage schema use this same copy. */
export const PORTAL_FAQ: { q: string; a: string }[] = [
  {
    q: "What is MonitorUSA™?",
    a: "MonitorUSA™ is an AI-assisted alarm monitoring portal from Garner Financial Partners. You keep properties, devices, alerts, emergency contacts, and a subscription in one account.",
  },
  {
    q: "How do I create an account?",
    a: "Open Sign up, enter your name, email, and a password, then confirm the code in the verification email. The first screen after that asks you to add a property.",
  },
  {
    q: "What do the plans cost?",
    a:
      PLANS.map(plan => `${plan.name} is ${plan.priceLabel}/mo`).join(". ") +
      ". All three are month-to-month.",
  },
  {
    q: "Is there a long-term contract?",
    a: "No. The published plans are month-to-month. You can cancel from Settings anytime. Cancellation stops renewal at the end of the current billing period. No refund is promised.",
  },
  {
    q: "Does this website dispatch police or fire?",
    a: "No. The portal stores alerts and contacts. It does not place 911 calls. Dispatch is part of the AI Protect and Total Command offers and is not connected in this portal yet.",
  },
  {
    q: "Can I see live camera video here?",
    a: "Not yet. You can register a camera, but this portal does not stream video. New devices are saved as offline.",
  },
  {
    q: "How do I reset my password?",
    a: "Use Forgot password on the sign-in page, or open Reset password. The email contains a code and a link. Set a new password on that page and you are signed in.",
  },
  {
    q: "Who do I contact?",
    a: `${COMPANY.legalName}, ${COMPANY.street}, ${COMPANY.city}, ${COMPANY.region} ${COMPANY.postalCode}. Phone ${COMPANY.phoneDisplay}. Email ${COMPANY.supportEmail}.`,
  },
];
