import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import { Route, Routes } from "react-router-dom";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { ViktorProductAuthProvider } from "@/lib/viktor-spaces-access/ViktorProductAuthProvider";
import { ViktorSpaceAccessProvider } from "@/lib/viktor-spaces-access/ViktorSpaceAccessProvider";
import { ArticlePage } from "@/pages/ArticlePage";
import { BlogPage } from "@/pages/BlogPage";
import ContactPage from "@/pages/ContactPage";
import FaqPage from "@/pages/FaqPage";
import { LandingPage } from "@/pages/LandingPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { OfferPage } from "@/pages/OfferPage";
import PricingPage from "@/pages/PricingPage";
import PrivacyPage from "@/pages/PrivacyPage";
import PublicAboutPage from "@/pages/PublicAboutPage";
import TermsPage from "@/pages/TermsPage";
import { readSeoSink, resetSeoSink } from "@/seo/PageMeta";

function PrerenderRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/offer" element={<OfferPage />} />
      <Route path="/faq" element={<FaqPage />} />
      <Route path="/about-us" element={<PublicAboutPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/pricing" element={<PricingPage />} />
      <Route path="/blog" element={<BlogPage />} />
      <Route path="/blog/:slug" element={<ArticlePage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export function renderPublicRoute(url: string) {
  resetSeoSink();
  const html = renderToString(
    <ThemeProvider defaultTheme="dark" switchable={false}>
      <StaticRouter location={url}>
        <ViktorSpaceAccessProvider>
          <ViktorProductAuthProvider enabled>
            <PrerenderRoutes />
          </ViktorProductAuthProvider>
        </ViktorSpaceAccessProvider>
      </StaticRouter>
    </ThemeProvider>,
  );
  return { html, meta: readSeoSink() };
}
