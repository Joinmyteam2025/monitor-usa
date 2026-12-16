import { ConvexReactClient } from "convex/react";

const configuredUrl = import.meta.env.VITE_CONVEX_URL;
// Prerender has no deployment URL. The browser build still requires the real one.
const convexUrl =
  configuredUrl ||
  (import.meta.env.SSR ? "https://placeholder.convex.cloud" : configuredUrl);

export const convex = new ConvexReactClient(convexUrl);
