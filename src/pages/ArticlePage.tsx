import { BlogConvexBoundary } from "@/components/BlogConvexBoundary";
import { ArticlePage as ArticlePageComponent } from "./blog/ArticlePageComponent";

export function ArticlePage() {
  return (
    <BlogConvexBoundary>
      <ArticlePageComponent
        siteName="MonitorUSA™.ai"
        siteUrl="https://monitorusa.ai"
        accentColor="#06B6D4"
        ctaUrl="https://monitorusa.ai/offer"
        ctaText="Get Protected with MonitorUSA™.ai"
      />
    </BlogConvexBoundary>
  );
}
