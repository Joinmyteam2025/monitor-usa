import { canonicalUrl, OG_IMAGE } from "./site";

export function setMeta(
  attr: "name" | "property",
  key: string,
  content: string,
) {
  let el = document.head.querySelector(`meta[${attr}="${CSS.escape(key)}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function setCanonical(href: string | null) {
  const el = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    el?.remove();
    return;
  }
  const link = el ?? document.createElement("link");
  link.setAttribute("rel", "canonical");
  link.setAttribute("href", href);
  if (!el) document.head.appendChild(link);
}

export function replaceJsonLd(nodes: unknown[] | undefined) {
  for (const node of document.head.querySelectorAll(
    "script[data-seo-jsonld]",
  )) {
    node.remove();
  }
  if (!nodes || nodes.length === 0) return;
  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.setAttribute("data-seo-jsonld", "true");
  script.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": nodes,
  });
  document.head.appendChild(script);
}

export function applyClientMeta(meta: {
  title: string;
  description: string;
  path: string | null;
  robots: string;
  ogType?: string;
  jsonLd?: unknown[];
}) {
  document.title = meta.title;
  setMeta("name", "description", meta.description);
  setMeta("name", "robots", meta.robots);
  setMeta("property", "og:title", meta.title);
  setMeta("property", "og:description", meta.description);
  setMeta("property", "og:type", meta.ogType ?? "website");
  setMeta("property", "og:image", OG_IMAGE);
  setMeta("name", "twitter:card", "summary_large_image");
  setMeta("name", "twitter:title", meta.title);
  setMeta("name", "twitter:description", meta.description);
  if (meta.path) {
    const url = canonicalUrl(meta.path);
    setCanonical(url);
    setMeta("property", "og:url", url);
  } else {
    setCanonical(null);
  }
  replaceJsonLd(meta.jsonLd);
}
