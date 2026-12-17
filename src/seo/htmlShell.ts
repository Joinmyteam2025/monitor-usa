import { canonicalUrl, OG_IMAGE, type SeoMeta } from "./site";

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

function upsertMeta(
  html: string,
  attr: "name" | "property",
  key: string,
  content: string,
): string {
  const pattern = new RegExp(
    `<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*/?>`,
    "i",
  );
  const tag = `<meta ${attr}="${key}" content="${escapeAttr(content)}" />`;
  if (pattern.test(html)) return html.replace(pattern, tag);
  return html.replace("</head>", `    ${tag}\n  </head>`);
}

function upsertCanonical(html: string, href: string | null): string {
  const pattern = /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i;
  if (!href) {
    return html.replace(pattern, "");
  }
  const tag = `<link rel="canonical" href="${escapeAttr(href)}" />`;
  if (pattern.test(html)) return html.replace(pattern, tag);
  return html.replace("</head>", `    ${tag}\n  </head>`);
}

export function applySeoToShell(
  shell: string,
  meta: SeoMeta,
  bodyInner: string,
): string {
  let html = shell.replace(
    /<title>[^<]*<\/title>/i,
    `<title>${escapeAttr(meta.title)}</title>`,
  );
  html = upsertMeta(html, "name", "description", meta.description);
  html = upsertMeta(html, "name", "robots", meta.robots);
  html = upsertMeta(html, "property", "og:title", meta.title);
  html = upsertMeta(html, "property", "og:description", meta.description);
  html = upsertMeta(html, "property", "og:type", meta.ogType ?? "website");
  html = upsertMeta(html, "property", "og:image", OG_IMAGE);
  html = upsertMeta(html, "name", "twitter:card", "summary_large_image");
  html = upsertMeta(html, "name", "twitter:title", meta.title);
  html = upsertMeta(html, "name", "twitter:description", meta.description);
  if (meta.path) {
    const url = canonicalUrl(meta.path);
    html = upsertCanonical(html, url);
    html = upsertMeta(html, "property", "og:url", url);
  } else {
    html = upsertCanonical(html, null);
  }
  html = html.replace(
    /<script[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi,
    "",
  );
  if (meta.jsonLd && meta.jsonLd.length > 0) {
    const json = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": meta.jsonLd,
    }).replace(/</g, "\\u003c");
    const script = `<script type="application/ld+json" data-seo-jsonld="true">${json}</script>`;
    html = html.replace("</head>", `    ${script}\n  </head>`);
  }
  const root = '<div id="root"></div>';
  if (!html.includes(root)) {
    throw new Error('Built HTML shell is missing <div id="root"></div>');
  }
  html = html.replace(root, `<div id="root">${bodyInner}</div>`);
  return html;
}
