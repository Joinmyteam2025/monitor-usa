import { COMPANY } from "../../convex/company";
import { PLANS, STARTING_PRICE_LABEL } from "../../convex/plans";
import { LANDING_FEATURES } from "./landingFeatures";
import { PORTAL_FAQ } from "./portalFaq";
import { canonicalUrl, PAGES, PUBLIC_PAGE_LIST, SITE_ORIGIN } from "./site";

const DISALLOW = [
  "/login",
  "/signup",
  "/reset-password",
  "/verify-email",
  "/auth/",
  "/checkout",
  "/dashboard",
  "/properties",
  "/devices",
  "/alerts",
  "/contacts",
  "/support",
  "/settings",
  "/admin",
  "/app.html",
  "/blog.html",
];

const BOT_GROUPS: string[][] = [
  ["*"],
  ["Googlebot"],
  ["Bingbot"],
  ["GPTBot", "ChatGPT-User", "OAI-SearchBot"],
  ["ClaudeBot"],
  ["PerplexityBot"],
  ["Google-Extended"],
];

function group(agents: string[]): string {
  const lines = agents.map(agent => `User-agent: ${agent}`);
  lines.push("Allow: /");
  for (const path of DISALLOW) lines.push(`Disallow: ${path}`);
  return lines.join("\n");
}

export function renderRobots(): string {
  return [
    "# robots.txt for https://monitorusa.ai",
    "# Public marketing pages are allowed. Account and app routes are disallowed.",
    "",
    BOT_GROUPS.map(group).join("\n\n"),
    "",
    `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    "",
  ].join("\n");
}

export function renderSitemap(
  lastmod: string,
  articles: { path: string; lastmod: string }[] = [],
): string {
  const urls = [
    ...PUBLIC_PAGE_LIST.map(page => ({
      loc: canonicalUrl(page.path),
      lastmod,
    })),
    ...articles.map(article => ({
      loc: canonicalUrl(article.path),
      lastmod: article.lastmod,
    })),
  ];
  const body = urls
    .map(
      url => `  <url>
    <loc>${escapeXml(url.loc)}</loc>
    <lastmod>${escapeXml(url.lastmod)}</lastmod>
  </url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function renderLlms(): string {
  const plans = PLANS.map(
    plan =>
      `- [${plan.name}](${canonicalUrl("/pricing")}): ${plan.priceLabel}/mo. ${plan.description}`,
  ).join("\n");
  return `# MonitorUSA™.ai

> AI-assisted alarm monitoring portal from ${COMPANY.legalName}. Month-to-month plans start at ${STARTING_PRICE_LABEL}/mo.

MonitorUSA™.ai is the customer portal for properties, devices, alerts, emergency contacts, and a subscription. The public FAQ states that this website does not place 911 calls. Dispatch is part of the AI Protect and Total Command offers and is not connected in this portal yet. The portal does not stream live camera video.

## Pricing

${plans}

All three plans are month-to-month. Published prices are on the pricing page. Signup does not describe a free trial.

## Links

- [Home](${canonicalUrl("/")}): Product overview, features, and pricing.
- [Features](${SITE_ORIGIN}/#features): Feature cards on the homepage.
- [Pricing](${canonicalUrl("/pricing")}): Smart Watch, AI Protect, and Total Command.
- [Create an account](${SITE_ORIGIN}/signup): Name, email, phone, and password. Choose a plan, then verify email.
- [Offer](${canonicalUrl("/offer")}): Public offer page for the plans.
- [Contact](${canonicalUrl("/contact")}): Phone, email, address, and a message form that opens email to ${COMPANY.supportEmail}.
- [FAQ](${canonicalUrl("/faq")}): Portal answers on plans, contracts, dispatch, and cameras.
- [Blog](${canonicalUrl("/blog")}): Articles published in the MonitorUSA™ account.
- [About](${canonicalUrl("/about-us")}): Company and founder.

## Optional

- [Terms of Service](${canonicalUrl("/terms")})
- [Privacy Policy](${canonicalUrl("/privacy")})
- [Sign in](${SITE_ORIGIN}/login): Existing customers. This route is not indexed.
`;
}

export function renderLlmsFull(): string {
  const planBlocks = PLANS.map(plan => {
    const features = plan.features.map(feature => `- ${feature}`).join("\n");
    const excluded =
      plan.excluded.length > 0
        ? `\nNot included:\n${plan.excluded.map(feature => `- ${feature}`).join("\n")}`
        : "";
    return `### ${plan.name} — ${plan.priceLabel}/mo

${plan.description}

${features}${excluded}`;
  }).join("\n\n");

  const featureBlocks = LANDING_FEATURES.map(
    feature => `### ${feature.title}\n\n${feature.description}`,
  ).join("\n\n");

  const faqBlocks = PORTAL_FAQ.map(item => `### ${item.q}\n\n${item.a}`).join(
    "\n\n",
  );

  return `# MonitorUSA™.ai

> AI-assisted alarm monitoring portal from ${COMPANY.legalName}. Month-to-month plans start at ${STARTING_PRICE_LABEL}/mo.

This file expands [llms.txt](${SITE_ORIGIN}/llms.txt) with the plan text, homepage feature cards, and FAQ answers published on the site.

## Who it is for

Homeowners and property owners who want an account for alarm monitoring: properties, devices, alerts, emergency contacts, and a month-to-month subscription. The operator is ${COMPANY.legalName}, ${COMPANY.street}, ${COMPANY.city}, ${COMPANY.region} ${COMPANY.postalCode}. Phone ${COMPANY.phoneDisplay}. Email ${COMPANY.supportEmail}.

## What the portal does today

The FAQ on ${canonicalUrl("/faq")} is the constraint on marketing claims:

- The portal stores properties, devices, alerts, emergency contacts, and a subscription.
- It does not place 911 calls.
- Dispatch is part of the AI Protect and Total Command offers and is not connected in this portal yet.
- Cameras can be registered. This portal does not stream video. New devices are saved as offline.
- Plans are month-to-month. Cancellation stops renewal at the end of the current billing period. No refund is promised.
- There is no published free trial. Create an account at ${SITE_ORIGIN}/signup.

## Homepage summary

${PAGES.home.description}

The homepage also compares the product with traditional call-center monitoring and lists these feature cards:

${featureBlocks}

## Pricing

${planBlocks}

Signup links:

${PLANS.map(plan => `- ${plan.name}: ${SITE_ORIGIN}/signup?plan=${plan.id}`).join("\n")}

## FAQ

${faqBlocks}

## Links

- [Home](${canonicalUrl("/")})
- [Features](${SITE_ORIGIN}/#features)
- [Pricing](${canonicalUrl("/pricing")})
- [Create an account](${SITE_ORIGIN}/signup)
- [Offer](${canonicalUrl(PAGES.offer.path)})
- [Contact](${canonicalUrl(PAGES.contact.path)})
- [FAQ](${canonicalUrl(PAGES.faq.path)})
- [Blog](${canonicalUrl(PAGES.blog.path)})
- [About](${canonicalUrl(PAGES.about.path)})
- [Terms of Service](${canonicalUrl(PAGES.terms.path)})
- [Privacy Policy](${canonicalUrl(PAGES.privacy.path)})

Visitor-facing documentation is the FAQ, the blog, the terms, and the privacy policy. There is no separate docs site.
`;
}
