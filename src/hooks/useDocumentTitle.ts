import { useEffect } from "react";
import { setMeta } from "@/seo/head";
import { NOINDEX_ROBOTS } from "@/seo/site";

/**
 * Sets the browser tab title for app pages and marks them noindex.
 * Appends " — MonitorUSA™.ai" suffix automatically.
 */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    const prev = document.title;
    const robots = document.querySelector('meta[name="robots"]');
    const prevRobots = robots?.getAttribute("content") ?? "";
    document.title = title
      ? `${title} — MonitorUSA™.ai`
      : "MonitorUSA™.ai — AI-Powered Home Security Monitoring";
    setMeta("name", "robots", NOINDEX_ROBOTS);
    return () => {
      document.title = prev;
      if (prevRobots) setMeta("name", "robots", prevRobots);
    };
  }, [title]);
}
