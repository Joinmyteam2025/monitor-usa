import { ConvexReactClient } from "convex/react";

const configuredUrl = import.meta.env.VITE_CONVEX_URL;
// Prerender has no deployment URL. Keep a client so public pages can fall back
// to the static blog archive when Convex is unset or unreachable.
const convexUrl = configuredUrl || "https://placeholder.convex.cloud";

export const convex = new ConvexReactClient(convexUrl);
