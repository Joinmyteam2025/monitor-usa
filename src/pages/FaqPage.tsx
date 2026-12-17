import { Link } from "react-router-dom";
import { ChevronDown, HelpCircle } from "lucide-react";
import { COMPANY } from "../../convex/company";
import { PageMeta } from "@/seo/PageMeta";
import { PORTAL_FAQ } from "@/seo/portalFaq";
import { INDEX_ROBOTS, PAGES, portalFaqNode } from "@/seo/site";

const ACCENT = "#3B82F6";

export default function FaqPage() {
  return (
    <div className="min-h-screen bg-[#0a1628] text-white">
      <PageMeta
        title={PAGES.faq.title}
        description={PAGES.faq.description}
        path={PAGES.faq.path}
        robots={INDEX_ROBOTS}
        jsonLd={[portalFaqNode()]}
      />
      <nav className="sticky top-0 z-50 backdrop-blur-xl border-b border-white/10" style={{ background: "rgba(10,22,40,0.92)" }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <Link to="/" className="font-extrabold text-lg">MonitorUSA<sup>™</sup></Link>
          <div className="flex items-center gap-4">
            <Link to="/blog" className="text-sm text-gray-400 hover:text-white">Blog</Link>
            <Link to="/contact" className="text-sm text-gray-400 hover:text-white">Contact</Link>
            <Link to="/signup" className="px-5 py-2 rounded-lg text-sm font-semibold text-white" style={{ backgroundColor: ACCENT }}>Get Started</Link>
          </div>
        </div>
      </nav>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold mb-6" style={{ backgroundColor: `${ACCENT}15`, color: ACCENT }}>
            <HelpCircle className="w-3.5 h-3.5" /> FAQ
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold mb-4">Frequently Asked Questions</h1>
          <p className="text-gray-400">Answers about the MonitorUSA™ portal. Email {COMPANY.supportEmail} if you need something else.</p>
        </div>
        <div className="space-y-3">
          {PORTAL_FAQ.map((item) => (
            <details key={item.q} className="border border-white/10 rounded-xl overflow-hidden group">
              <summary className="w-full flex items-center justify-between p-5 text-left cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <span className="font-semibold pr-4">{item.q}</span>
                <ChevronDown className="w-5 h-5 text-gray-400 group-open:rotate-180" />
              </summary>
              <div className="px-5 pb-5 text-gray-300 text-sm leading-relaxed border-t border-white/5 pt-4">{item.a}</div>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}
