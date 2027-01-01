/**
 * Export published MonitorUSA blog articles from the readable Convex archive
 * and write a static JSON fallback under public/blog-content/.
 *
 * Usage: node scripts/generate-blog-content.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  replaceBrokenBlogImageUrl,
  replaceBrokenBlogImagesInHtml,
} from "./blog-images.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "public");
const outDir = path.join(publicDir, "blog-content");
const postsDir = path.join(outDir, "posts");
const CONVEX_URL = (
  process.env.BLOG_ARCHIVE_CONVEX_URL ||
  "https://exciting-hippopotamus-102.convex.cloud"
).replace(/\/$/, "");
const SITE_ORIGIN = "https://monitorusa.ai";
const EXPECTED_COUNT = 370;

const PRODUCT_NAMES = [
  "GTG Freight",
  "SuggestIdea",
  "GarnerEdge",
  "MonitorUSA",
  "NexSuite",
  "NexCRM",
  "NexDial",
  "NexHR",
  "NexSign",
  "NexDraft",
  "iamzachgarner",
];

const FORBIDDEN = [
  "208-912-8555",
  "12371 W Goldenrod",
  "1828 W Divide Creek",
];

const PROTECTED_PATTERN =
  /(?:https?:\/\/[^\s"'<>]+|www\.[^\s"'<>]+|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|mailto:[^\s"'<>]+)/gi;

function protectSegments(input) {
  const slots = [];
  const text = String(input).replace(PROTECTED_PATTERN, match => {
    const token = `\u0000${slots.length}\u0000`;
    slots.push(match);
    return token;
  });
  return { text, slots };
}

function restoreSegments(input, slots) {
  return input.replace(/\u0000(\d+)\u0000/g, (_, index) => slots[Number(index)] ?? "");
}

function brandText(value) {
  if (!value) return "";
  const { text, slots } = protectSegments(value);
  let output = text;
  for (const name of PRODUCT_NAMES) {
    const pattern = new RegExp(
      `${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!™)(?!\\.com\\b)`,
      "g",
    );
    output = output.replace(pattern, `${name}™`);
  }
  return restoreSegments(output, slots);
}

function brandHtml(html) {
  if (!html) return "";
  return String(html).replace(/(<[^>]+>)|([^<]+)/g, (full, tag, text) => {
    if (tag) return tag;
    return brandText(text ?? "");
  });
}

function decodeEntities(value) {
  return String(value)
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function stripHtml(html) {
  return decodeEntities(
    String(html || "")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

function endsMidWord(value) {
  const text = String(value || "").trim();
  if (!text) return false;
  if (/\.\.\.|…/.test(text) && /[A-Za-z0-9](?:\.\.\.|…)/.test(text)) {
    const before = text.split(/\.\.\.|…/)[0] || "";
    return /[A-Za-z0-9]$/.test(before) && !/\s$/.test(before);
  }
  return false;
}

function wordBoundaryExcerpt(source, max = 200) {
  const clean = stripHtml(source).replace(/\s+/g, " ").trim();
  if (!clean) return "";
  if (clean.length <= max) return clean;
  const slice = clean.slice(0, max);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = (lastSpace >= 40 ? slice.slice(0, lastSpace) : slice).replace(
    /[.,;:!?-]+$/,
    "",
  );
  return `${cut}…`;
}

function cleanExcerpt(article) {
  const original = String(article.excerpt || "").trim();
  if (
    original &&
    !original.includes("...") &&
    !original.includes("…") &&
    !endsMidWord(original)
  ) {
    return brandText(original);
  }
  return brandText(wordBoundaryExcerpt(article.content || original, 200));
}

function cleanMetaTitle(article) {
  const title = brandText(article.title || "");
  return `${title} | MonitorUSA™.ai`;
}

function cleanMetaDescription(article, excerpt) {
  const original = String(article.metaDescription || "").trim();
  if (
    original &&
    !original.includes("...") &&
    !original.includes("…") &&
    original.length <= 180
  ) {
    return brandText(original);
  }
  return excerpt;
}

function isoDate(ms) {
  const date = typeof ms === "number" ? new Date(ms) : new Date();
  if (Number.isNaN(date.getTime())) return new Date().toISOString().slice(0, 10);
  return date.toISOString().slice(0, 10);
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

async function convexQuery(name, args) {
  const response = await fetch(`${CONVEX_URL}/api/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path: name, args, format: "json" }),
  });
  if (!response.ok) {
    throw new Error(`Convex ${name} HTTP ${response.status}`);
  }
  const payload = await response.json();
  if (payload.status !== "success") {
    throw new Error(`Convex ${name} ${JSON.stringify(payload)}`);
  }
  return payload.value;
}

function assertSafe(article) {
  const blob = JSON.stringify(article);
  for (const forbidden of FORBIDDEN) {
    if (blob.includes(forbidden)) {
      throw new Error(`Forbidden string "${forbidden}" in ${article.slug}`);
    }
  }
  if (/nexdraft\.co/i.test(blob)) {
    throw new Error(`nexdraft.co must not be published (${article.slug})`);
  }
}

function writeSitemap(articles) {
  const lastmod = new Date().toISOString().slice(0, 10);
  const staticPages = [
    "/",
    "/offer",
    "/faq",
    "/about-us",
    "/contact",
    "/blog",
    "/terms",
    "/privacy",
  ];
  const urls = [
    ...staticPages.map(page => ({
      loc: page === "/" ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${page}`,
      lastmod,
    })),
    ...articles.map(article => ({
      loc: `${SITE_ORIGIN}/blog/${article.slug}`,
      lastmod: isoDate(article.publishedAt),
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
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
  fs.writeFileSync(path.join(publicDir, "sitemap.xml"), xml);
}

async function loadPublishedArticles() {
  const listed = await convexQuery("articles:list", { limit: 500 });
  if (!Array.isArray(listed)) {
    throw new Error("articles:list did not return an array");
  }
  const published = listed.filter(article => article && article.status === "published");
  const slugs = published.map(article => article.slug);
  const unique = new Set(slugs);
  if (published.length !== EXPECTED_COUNT) {
    throw new Error(
      `Expected ${EXPECTED_COUNT} published articles, got ${published.length}`,
    );
  }
  if (unique.size !== EXPECTED_COUNT) {
    throw new Error(
      `Expected ${EXPECTED_COUNT} unique slugs, got ${unique.size}`,
    );
  }
  for (const slug of slugs) {
    if (typeof slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error(`Unsafe slug: ${slug}`);
    }
  }
  return published.sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0));
}

function toIndexEntry(article) {
  const excerpt = cleanExcerpt(article);
  const featuredImage = replaceBrokenBlogImageUrl(article.featuredImage || "");
  const heroImage = replaceBrokenBlogImageUrl(
    article.heroImage || article.featuredImage || "",
  );
  return {
    slug: article.slug,
    title: brandText(article.title),
    excerpt,
    category: article.category || "Home Security",
    tags: Array.isArray(article.tags) ? article.tags : [],
    author: article.author || "Zach Garner",
    readTime: article.readTime || 5,
    publishedAt: article.publishedAt,
    featuredImage,
    heroImage,
    heroImageAlt: brandText(article.heroImageAlt || article.title),
    metaTitle: cleanMetaTitle(article),
    metaDescription: cleanMetaDescription(article, excerpt),
  };
}

function toPost(article, indexEntry) {
  return {
    ...indexEntry,
    content: brandHtml(replaceBrokenBlogImagesInHtml(article.content || "")),
    schemaMarkup: brandText(
      replaceBrokenBlogImageUrl(article.schemaMarkup || ""),
    ),
    ctaUrl: article.ctaUrl || `${SITE_ORIGIN}/offer`,
    ctaText: brandText(article.ctaText || "Get Protected with MonitorUSA™.ai"),
    viewCount: article.viewCount || 0,
    likeCount: 0,
    comments: [],
    reactionCounts: {},
  };
}

async function main() {
  const articles = await loadPublishedArticles();
  fs.rmSync(postsDir, { recursive: true, force: true });
  fs.mkdirSync(postsDir, { recursive: true });

  const index = [];
  for (const article of articles) {
    assertSafe(article);
    const indexEntry = toIndexEntry(article);
    const post = toPost(article, indexEntry);
    if (indexEntry.excerpt.includes("...") || /[A-Za-z]\.\.\./.test(indexEntry.excerpt)) {
      throw new Error(`Mid-word excerpt cutoff for ${article.slug}: ${indexEntry.excerpt}`);
    }
    fs.writeFileSync(
      path.join(postsDir, `${article.slug}.json`),
      `${JSON.stringify(post)}\n`,
    );
    index.push(indexEntry);
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    source: CONVEX_URL,
    count: index.length,
    articles: index,
  };
  fs.writeFileSync(path.join(outDir, "index.json"), `${JSON.stringify(payload)}\n`);
  writeSitemap(index);
  console.log(
    `Wrote ${index.length} articles to public/blog-content and updated public/sitemap.xml`,
  );
}

await main();
