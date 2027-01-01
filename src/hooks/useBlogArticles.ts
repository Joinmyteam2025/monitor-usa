import { useQuery } from "convex/react";
import { useEffect, useMemo, useState } from "react";
import { useBlogConvexStatus } from "@/components/BlogConvexBoundary";
import {
  replaceBrokenBlogImagesInHtml,
  replaceBrokenBlogImageUrl,
} from "@/lib/blogImages";
import { brandHtml, brandText } from "@/lib/brandText";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import blogIndex from "../../public/blog-content/index.json";

export type BlogArticleSummary = {
  _id?: Id<"articles">;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  tags?: string[];
  author?: string;
  readTime?: number;
  publishedAt: number;
  featuredImage?: string;
  heroImage?: string;
  heroImageAlt?: string;
  metaTitle?: string;
  metaDescription?: string;
};

export type BlogArticle = BlogArticleSummary & {
  content?: string;
  schemaMarkup?: string;
  ctaUrl?: string;
  ctaText?: string;
  viewCount?: number;
  likeCount?: number;
  comments?: Array<{
    _id?: string;
    name?: string;
    content?: string;
    createdAt: number;
  }>;
  reactionCounts?: Record<string, number>;
};

type IndexPayload = {
  articles?: BlogArticleSummary[];
};

const CONVEX_TIMEOUT_MS = 3500;
const INDEX_URL = "/blog-content/index.json";

function postUrl(slug: string) {
  return `/blog-content/posts/${encodeURIComponent(slug)}.json`;
}

function normalizeSummary(article: BlogArticleSummary): BlogArticleSummary {
  const heroImage = replaceBrokenBlogImageUrl(
    article.heroImage || article.featuredImage || "",
  );
  return {
    ...article,
    title: brandText(article.title),
    excerpt: brandText(article.excerpt),
    featuredImage: article.featuredImage
      ? replaceBrokenBlogImageUrl(article.featuredImage)
      : article.featuredImage,
    heroImage,
    heroImageAlt: brandText(article.heroImageAlt || article.title),
    metaTitle: article.metaTitle
      ? brandText(article.metaTitle)
      : article.metaTitle,
    metaDescription: article.metaDescription
      ? brandText(article.metaDescription)
      : article.metaDescription,
    author: article.author || "Zach Garner",
  };
}

function normalizeArticle(article: BlogArticle): BlogArticle {
  return {
    ...normalizeSummary(article),
    content: brandHtml(replaceBrokenBlogImagesInHtml(article.content || "")),
    schemaMarkup: article.schemaMarkup
      ? brandHtml(replaceBrokenBlogImageUrl(article.schemaMarkup))
      : article.schemaMarkup,
    ctaText: article.ctaText ? brandText(article.ctaText) : article.ctaText,
    comments: article.comments ?? [],
    likeCount: article.likeCount ?? 0,
    reactionCounts: article.reactionCounts ?? {},
    viewCount: article.viewCount ?? 0,
  };
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load ${url}: ${response.status}`);
  }
  return (await response.json()) as T;
}

export function useBlogArticleList(category?: string | null) {
  const { convexFailed, markConvexFailed } = useBlogConvexStatus();
  const convexResult = useQuery(
    api.articles.list,
    convexFailed ? "skip" : { category: category ?? undefined, limit: 500 },
  );
  const bundledArticles = Array.isArray((blogIndex as IndexPayload).articles)
    ? ((blogIndex as IndexPayload).articles as BlogArticleSummary[])
    : [];
  const [staticArticles, setStaticArticles] = useState<
    BlogArticleSummary[] | null
  >(bundledArticles.length > 0 ? bundledArticles : null);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchJson<IndexPayload>(INDEX_URL)
      .then(payload => {
        if (!cancelled) setStaticArticles(payload.articles ?? []);
      })
      .catch(() => {
        if (!cancelled) {
          setStaticArticles(current => current ?? []);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (convexFailed || convexResult !== undefined) return;
    const timer = window.setTimeout(() => {
      setTimedOut(true);
      markConvexFailed();
    }, CONVEX_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [convexFailed, convexResult, markConvexFailed]);

  const liveArticles = Array.isArray(convexResult)
    ? (convexResult as BlogArticleSummary[])
    : null;
  // An empty unfiltered list means the live backend has no archive.
  const liveReady = Boolean(
    liveArticles && (liveArticles.length > 0 || Boolean(category)),
  );

  useEffect(() => {
    if (!category && liveArticles && liveArticles.length === 0) {
      markConvexFailed();
    }
  }, [category, liveArticles, markConvexFailed]);

  const articles = useMemo(() => {
    const source = liveReady
      ? liveArticles!.map(normalizeSummary)
      : (staticArticles ?? []).map(normalizeSummary);
    if (!category) return source;
    return source.filter(article => article.category === category);
  }, [category, liveArticles, liveReady, staticArticles]);

  const loading =
    !liveReady && staticArticles === null && !convexFailed && !timedOut;

  return {
    articles,
    loading,
    source: liveReady ? ("convex" as const) : ("static" as const),
  };
}

export function useBlogArticle(slug: string | undefined) {
  const { convexFailed, markConvexFailed } = useBlogConvexStatus();
  const convexResult = useQuery(
    api.articles.getBySlug,
    convexFailed || !slug ? "skip" : { slug },
  );
  const [staticArticle, setStaticArticle] = useState<
    BlogArticle | null | undefined
  >(undefined);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setStaticArticle(undefined);
    if (!slug) {
      setStaticArticle(null);
      return;
    }
    fetchJson<BlogArticle>(postUrl(slug))
      .then(article => {
        if (!cancelled) setStaticArticle(article);
      })
      .catch(() => {
        if (!cancelled) setStaticArticle(null);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (convexFailed || convexResult !== undefined) return;
    const timer = window.setTimeout(() => {
      setTimedOut(true);
      markConvexFailed();
    }, CONVEX_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [convexFailed, convexResult, markConvexFailed]);

  const liveArticle =
    convexResult && typeof convexResult === "object"
      ? (convexResult as BlogArticle)
      : null;
  const liveReady = Boolean(liveArticle?.slug);

  useEffect(() => {
    if (convexResult === null) {
      markConvexFailed();
    }
  }, [convexResult, markConvexFailed]);

  const article = liveReady
    ? normalizeArticle(liveArticle!)
    : staticArticle
      ? normalizeArticle(staticArticle)
      : staticArticle;

  const loading =
    !liveReady && staticArticle === undefined && !convexFailed && !timedOut;

  return {
    article: loading ? undefined : (article ?? null),
    loading,
    source: liveReady ? ("convex" as const) : ("static" as const),
  };
}
