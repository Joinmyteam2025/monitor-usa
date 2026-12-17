export const PLANS = [
  {
    id: "smart_watch" as const,
    name: "Smart Watch",
    priceMonthlyCents: 1499,
    priceLabel: "$14.99",
    period: "/mo",
    interval: "month" as const,
    stripePriceId: "price_1Tte0vDal1LtHX1Vfcl42U9K",
    description: "Self-monitor with AI-powered alerts & app control",
    badge: null as string | null,
    highlight: false,
    cta: "Start Smart Watch",
    features: [
      "MonitorUSA™ AI App (iOS & Android)",
      "Real-time push notifications",
      "Camera & doorbell live feeds",
      "AI motion detection & alerts",
      "30-day event history",
      "Arm/disarm remotely",
      "Object detection (person, vehicle, package)",
      "No long-term contract",
    ],
    excluded: [
      "24/7 AI Pro Monitoring",
      "Emergency dispatch",
      "Smart home automation",
    ],
  },
  {
    id: "ai_protect" as const,
    name: "AI Protect",
    priceMonthlyCents: 2499,
    priceLabel: "$24.99",
    period: "/mo",
    interval: "month" as const,
    stripePriceId: "price_1Tte0vDal1LtHX1V13waLHxt",
    description: "24/7 AI agents monitoring & dispatching for you",
    badge: "MOST POPULAR",
    highlight: true,
    cta: "Start AI Protect",
    features: [
      "Everything in Smart Watch, plus:",
      "24/7 AI Pro Monitoring",
      "AI-powered emergency dispatch",
      "Intrusion, fire, CO, flood monitoring",
      "AI Messenger™ — false alarm reduction",
      "Cellular backup connection",
      "Emergency contact notifications",
      "AI chat & voice support 24/7",
      "No long-term contract",
    ],
    excluded: ["Video verification", "Smart home automation"],
  },
  {
    id: "total_command" as const,
    name: "Total Command",
    priceMonthlyCents: 3499,
    priceLabel: "$34.99",
    period: "/mo",
    interval: "month" as const,
    stripePriceId: "price_1Tte0wDal1LtHX1ViIQuxxTT",
    description: "Complete AI security with smart home & video verification",
    badge: "BEST VALUE",
    highlight: false,
    cta: "Start Total Command",
    features: [
      "Everything in AI Protect, plus:",
      "AI video verification",
      "24/7 live camera view",
      "Intelligent AI threat analysis",
      "Smart home automation",
      "Device control & scenes",
      "Air quality monitoring",
      "Priority AI response",
      "Predictive threat analysis",
      "No long-term contract",
    ],
    excluded: [] as string[],
  },
];

export type PlanId = (typeof PLANS)[number]["id"];

export const STARTING_PRICE_LABEL = PLANS[0].priceLabel;

export function planById(id: string) {
  return PLANS.find((plan) => plan.id === id) ?? null;
}

export function planByStripePriceId(priceId: string) {
  return PLANS.find((plan) => plan.stripePriceId === priceId) ?? null;
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
