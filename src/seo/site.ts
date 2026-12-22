import { COMPANY } from "../../convex/company";
import { PLANS, STARTING_PRICE_LABEL } from "../../convex/plans";
import { PORTAL_FAQ } from "./portalFaq";

export const SITE_ORIGIN = "https://monitorusa.ai";
export const OG_IMAGE = `${SITE_ORIGIN}/favicon.png`;

export const INDEX_ROBOTS =
  "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
export const NOINDEX_ROBOTS = "noindex, nofollow";

export type SeoMeta = {
  title: string;
  description: string;
  /** Pathname for the self-referencing canonical. Null omits canonical. */
  path: string | null;
  robots: string;
  ogType?: string;
  jsonLd?: unknown[];
};

export function canonicalUrl(path: string): string {
  if (path === "/") return `${SITE_ORIGIN}/`;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_ORIGIN}${normalized}`;
}

const homeDescription = `AI-powered alarm monitoring that replaces traditional call centers. 24/7 AI agents detect threats, assess situations, and dispatch emergency services in seconds. Starting at ${STARTING_PRICE_LABEL}/mo.`;

export const PAGES = {
  home: {
    path: "/",
    title: "MonitorUSA™.ai — AI-Powered Home Security Monitoring",
    description: homeDescription,
  },
  offer: {
    path: "/offer",
    title: "Offer — MonitorUSA™.ai",
    description: `Month-to-month AI alarm monitoring from MonitorUSA™.ai, starting at ${STARTING_PRICE_LABEL}/mo. No countdown.`,
  },
  pricing: {
    path: "/pricing",
    title: "Pricing — MonitorUSA™.ai",
    description: `MonitorUSA™.ai month-to-month plans: Smart Watch ${PLANS[0].priceLabel}/mo, AI Protect ${PLANS[1].priceLabel}/mo, and Total Command ${PLANS[2].priceLabel}/mo.`,
  },
  faq: {
    path: "/faq",
    title: "Frequently Asked Questions — MonitorUSA™.ai",
    description:
      "Answers about the MonitorUSA™ portal, plans, contracts, dispatch, cameras, and how to get help.",
  },
  about: {
    path: "/about-us",
    title: "About — MonitorUSA™.ai",
    description:
      "AI-powered home security alarm monitoring platform. Smart, affordable home security with professional monitoring and instant alerts.",
  },
  contact: {
    path: "/contact",
    title: "Contact — MonitorUSA™.ai",
    description: `Contact ${COMPANY.legalName} about MonitorUSA™.ai. ${COMPANY.street}, ${COMPANY.city}, ${COMPANY.region} ${COMPANY.postalCode}. Phone ${COMPANY.phoneDisplay}. Email ${COMPANY.supportEmail}.`,
  },
  blog: {
    path: "/blog",
    title: "Expert Insights & Resources — MonitorUSA™.ai Blog",
    description:
      "Expert articles, guides, and insights from MonitorUSA™.ai. Stay informed with the latest strategies and industry knowledge.",
  },
  terms: {
    path: "/terms",
    title: "Terms of Service — MonitorUSA™.ai",
    description:
      "Terms of Service for MonitorUSA™.ai, including acceptable use, subscriptions, cancellation, and the customer portal.",
  },
  privacy: {
    path: "/privacy",
    title: "Privacy Policy — MonitorUSA™.ai",
    description:
      "How MonitorUSA™.ai collects, uses, and protects personal information, and how to request access or deletion.",
  },
} as const;

export const PUBLIC_PAGE_LIST = Object.values(PAGES);

export function organizationNode(options?: { founder?: boolean }) {
  return {
    "@type": "Organization",
    "@id": `${SITE_ORIGIN}/#organization`,
    name: COMPANY.productName,
    legalName: COMPANY.legalName,
    url: `${SITE_ORIGIN}/`,
    logo: {
      "@type": "ImageObject",
      url: OG_IMAGE,
    },
    email: COMPANY.supportEmail,
    telephone: COMPANY.phoneTel,
    address: {
      "@type": "PostalAddress",
      streetAddress: COMPANY.street,
      addressLocality: COMPANY.city,
      addressRegion: COMPANY.region,
      postalCode: COMPANY.postalCode,
      addressCountry: "US",
    },
    sameAs: [
      "https://garnerfinancialpartners.com",
      "https://iamzachgarner.com",
    ],
    ...(options?.founder
      ? {
          founder: {
            "@type": "Person",
            name: "Zach Garner",
            url: "https://iamzachgarner.com",
          },
        }
      : {}),
  };
}

export function websiteNode() {
  return {
    "@type": "WebSite",
    "@id": `${SITE_ORIGIN}/#website`,
    url: `${SITE_ORIGIN}/`,
    name: COMPANY.productName,
    description: PAGES.home.description,
    publisher: { "@id": `${SITE_ORIGIN}/#organization` },
  };
}

export function softwareNode() {
  return {
    "@type": "SoftwareApplication",
    "@id": `${SITE_ORIGIN}/#software`,
    name: COMPANY.productName,
    applicationCategory: "SecurityApplication",
    operatingSystem: "Web",
    url: `${SITE_ORIGIN}/`,
    description: PAGES.home.description,
    provider: { "@id": `${SITE_ORIGIN}/#organization` },
    offers: PLANS.map(plan => ({
      "@type": "Offer",
      name: plan.name,
      description: plan.description,
      price: (plan.priceMonthlyCents / 100).toFixed(2),
      priceCurrency: "USD",
      url: `${SITE_ORIGIN}/signup?plan=${plan.id}`,
    })),
  };
}

export function faqPageNode(items: { q: string; a: string }[], id: string) {
  return {
    "@type": "FAQPage",
    "@id": id,
    mainEntity: items.map(item => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

export function portalFaqNode() {
  return faqPageNode(PORTAL_FAQ, `${SITE_ORIGIN}/faq#faq`);
}

export function homeJsonLd(landingFaq: { q: string; a: string }[]) {
  return [
    websiteNode(),
    organizationNode(),
    softwareNode(),
    faqPageNode(landingFaq, `${SITE_ORIGIN}/#homepage-faq`),
  ];
}
