/**
 * Build-time prerender. Writes HTML files into dist/ so any static host that
 * serves files before an SPA fallback returns real content. HTTP 404s still
 * depend on the host: vercel.json only rewrites known app routes, and
 * 404.html is what Vercel serves for everything else. A host that rewrites
 * every miss to index.html will keep returning 200 for unknown URLs.
 */
import { createServer } from "vite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { replaceBrokenBlogImagesInHtml } from "./blog-images.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const publicDir = path.join(root, "public");

const vite = await createServer({
  root,
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});

try {
  const { renderPublicRoute } = await vite.ssrLoadModule(
    "/src/prerender/entry.tsx",
  );
  const { applySeoToShell } = await vite.ssrLoadModule("/src/seo/htmlShell.ts");
  const { PUBLIC_PAGE_LIST, NOINDEX_ROBOTS, PAGES } = await vite.ssrLoadModule(
    "/src/seo/site.ts",
  );
  const documents = await vite.ssrLoadModule("/src/seo/documents.ts");

  const builtIndex = fs.readFileSync(path.join(dist, "index.html"), "utf8");
  const shell = builtIndex.includes('<div id="root"></div>')
    ? builtIndex
    : fs.readFileSync(path.join(dist, "app.html"), "utf8");
  fs.writeFileSync(path.join(dist, "app.html"), shell);
  fs.writeFileSync(
    path.join(dist, "blog.html"),
    applySeoToShell(
      shell,
      {
        title: "MonitorUSA™.ai Blog",
        description: PAGES.blog.description,
        path: null,
        robots: NOINDEX_ROBOTS,
      },
      `<main><h1>MonitorUSA™.ai Blog</h1><p><a href="/blog">All articles</a></p></main>`,
    ),
  );

  for (const page of PUBLIC_PAGE_LIST) {
    const rendered = renderPublicRoute(page.path);
    if (!rendered.meta) {
      throw new Error(`No PageMeta for ${page.path}`);
    }
    if (rendered.meta.path !== page.path) {
      throw new Error(
        `Canonical path ${rendered.meta.path} did not match ${page.path}`,
      );
    }
    if (!rendered.html.includes("<h1")) {
      throw new Error(`Prerender of ${page.path} has no h1`);
    }
    const body = rendered.html.replaceAll("autoComplete=", "autocomplete=");
    const file = applySeoToShell(shell, rendered.meta, body);
    const out =
      page.path === "/"
        ? path.join(dist, "index.html")
        : path.join(dist, page.path.slice(1), "index.html");
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, file);
    console.log("prerendered", page.path);
  }

  const notFound = renderPublicRoute("/this-route-is-not-real");
  if (!notFound.meta || notFound.meta.robots !== NOINDEX_ROBOTS) {
    throw new Error("404 page did not set noindex");
  }
  fs.writeFileSync(
    path.join(dist, "404.html"),
    applySeoToShell(shell, notFound.meta, notFound.html),
  );

  const lastmod = new Date().toISOString().slice(0, 10);
  const articles = await loadArticles();
  for (const article of articles) {
    const file = applySeoToShell(shell, article.meta, article.body);
    const out = path.join(dist, "blog", article.slug, "index.html");
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, file);
    console.log("prerendered", `/blog/${article.slug}`);
  }

  const robots = documents.renderRobots();
  const sitemap = documents.renderSitemap(
    lastmod,
    articles.map((article) => ({
      path: `/blog/${article.slug}`,
      lastmod: article.lastmod,
    })),
  );
  const llms = documents.renderLlms();
  const llmsFull = documents.renderLlmsFull();
  for (const [name, contents] of [
    ["robots.txt", robots],
    ["sitemap.xml", sitemap],
    ["llms.txt", llms],
    ["llms-full.txt", llmsFull],
  ]) {
    fs.writeFileSync(path.join(dist, name), contents);
    fs.writeFileSync(path.join(publicDir, name), contents);
  }
  console.log(
    `wrote crawler files (${articles.length} blog article${articles.length === 1 ? "" : "s"})`,
  );
} finally {
  await vite.close();
}

async function loadArticles() {
  const convexUrl = process.env.VITE_CONVEX_URL;
  if (convexUrl) {
    try {
      const listed = await convexQuery(convexUrl, "articles:getSitemap", {});
      if (Array.isArray(listed) && listed.length > 0) {
        const articles = await loadArticlesFromConvex(convexUrl, listed);
        if (articles.length > 0) return articles;
      }
    } catch (error) {
      console.log(
        "article prerender Convex skipped:",
        error instanceof Error ? error.message : error,
      );
    }
  } else {
    console.log("VITE_CONVEX_URL unset; trying static blog archive");
  }
  return loadArticlesFromStaticArchive();
}

async function loadArticlesFromConvex(convexUrl, listed) {
  const articles = [];
  for (const item of listed) {
    if (!item || typeof item.slug !== "string" || item.slug.includes("..")) {
      continue;
    }
    const article = await convexQuery(convexUrl, "articles:getBySlug", {
      slug: item.slug,
    });
    if (!article || typeof article.title !== "string") continue;
    const prerendered = toPrerenderArticle(article, item.slug);
    if (prerendered) articles.push(prerendered);
  }
  return articles;
}

function loadArticlesFromStaticArchive() {
  const indexPath = path.join(publicDir, "blog-content", "index.json");
  if (!fs.existsSync(indexPath)) {
    console.log("static blog archive missing; blog index only, no article HTML");
    return [];
  }
  const payload = JSON.parse(fs.readFileSync(indexPath, "utf8"));
  const listed = Array.isArray(payload?.articles) ? payload.articles : [];
  const articles = [];
  for (const item of listed) {
    if (!item || typeof item.slug !== "string" || item.slug.includes("..")) {
      continue;
    }
    const postPath = path.join(publicDir, "blog-content", "posts", `${item.slug}.json`);
    if (!fs.existsSync(postPath)) continue;
    const article = JSON.parse(fs.readFileSync(postPath, "utf8"));
    if (!article || typeof article.title !== "string") continue;
    const prerendered = toPrerenderArticle(article, item.slug);
    if (prerendered) articles.push(prerendered);
  }
  console.log(`loaded ${articles.length} articles from static blog archive`);
  return articles;
}

function toPrerenderArticle(article, slug) {
  if (!article || typeof article.title !== "string") return null;
  const description =
    (typeof article.metaDescription === "string" && article.metaDescription) ||
    (typeof article.excerpt === "string" && article.excerpt) ||
    "";
  const title =
    (typeof article.metaTitle === "string" && article.metaTitle) ||
    `${article.title} — MonitorUSA™.ai`;
  const published =
    typeof article.publishedAt === "number"
      ? new Date(article.publishedAt).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10);
  const content =
    typeof article.content === "string"
      ? replaceBrokenBlogImagesInHtml(
          article.content.replace(/<script[\s\S]*?<\/script>/gi, ""),
        )
      : "";
  return {
    slug,
    lastmod: published,
    meta: {
      title,
      description,
      path: `/blog/${slug}`,
      robots:
        "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      ogType: "article",
      jsonLd: [
        {
          "@type": "BlogPosting",
          headline: article.title,
          description,
          datePublished: published,
          mainEntityOfPage: `https://monitorusa.ai/blog/${slug}`,
        },
      ],
    },
    body: `<article><h1>${escapeHtml(article.title)}</h1>${
      description ? `<p>${escapeHtml(description)}</p>` : ""
    }${content}</article>`,
  };
}

async function convexQuery(convexUrl, name, args) {
  const response = await fetch(`${convexUrl.replace(/\/$/, "")}/api/query`, {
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

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
