import { useEffect } from "react";
import { applyClientMeta, setMeta } from "./head";
import { NOINDEX_ROBOTS, type SeoMeta } from "./site";

let seoSink: SeoMeta | null = null;

export function resetSeoSink() {
  seoSink = null;
}

export function readSeoSink(): SeoMeta | null {
  return seoSink;
}

/** Sets document head during render so prerender can read it, and on the client after navigation. */
export function PageMeta(props: SeoMeta) {
  seoSink = props;
  useEffect(() => {
    applyClientMeta(props);
  }, [props]);
  return null;
}

/** Account and app screens stay out of the index after a client-side navigation. */
export function useNoIndex() {
  useEffect(() => {
    const robots = document.querySelector('meta[name="robots"]');
    const prevRobots = robots?.getAttribute("content") ?? "";
    setMeta("name", "robots", NOINDEX_ROBOTS);
    return () => {
      if (prevRobots) setMeta("name", "robots", prevRobots);
    };
  }, []);
}
