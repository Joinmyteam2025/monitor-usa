import { BlogConvexBoundary } from "@/components/BlogConvexBoundary";
import { BlogPage as BlogPageComponent } from "./blog/BlogPageComponent";

export function BlogPage() {
  return (
    <BlogConvexBoundary>
      <BlogPageComponent
        siteName="MonitorUSA™.ai"
        siteUrl="https://monitorusa.ai"
        accentColor="#06B6D4"
        ctaUrl="https://monitorusa.ai/offer"
        ctaText="Get Protected with MonitorUSA™.ai"
      />
    </BlogConvexBoundary>
  );
}
