import { Link } from "react-router-dom";
import { ArrowRight, Check, Shield } from "lucide-react";
import { COMPANY } from "../../convex/company";
import { PLANS } from "../../convex/plans";
import { Button } from "@/components/ui/button";
import { PageMeta } from "@/seo/PageMeta";
import { INDEX_ROBOTS, PAGES, softwareNode } from "@/seo/site";

const BRAND = {
  navy: "#0B1B2B",
  navyLight: "#0F2A42",
  cyan: "#00D4FF",
  electric: "#0088FF",
  white: "#FFFFFF",
  gray: "#94A3B8",
  grayDark: "#334155",
  green: "#22C55E",
};

export default function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: BRAND.navy }}>
      <PageMeta
        title={PAGES.pricing.title}
        description={PAGES.pricing.description}
        path={PAGES.pricing.path}
        robots={INDEX_ROBOTS}
        jsonLd={[softwareNode()]}
      />

      <nav
        className="sticky top-0 z-50 backdrop-blur-xl border-b border-white/5"
        style={{ background: "rgba(11,27,43,0.9)" }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 h-16">
          <Link to="/" className="flex items-center gap-2 font-bold text-base sm:text-lg text-white hover:opacity-90 transition-opacity shrink-0">
            <Shield className="size-6 text-cyan-400" />
            <span>
              MonitorUSA<sup>™</sup>
              <span className="text-cyan-400">.ai</span>
            </span>
          </Link>
          <div className="flex items-center gap-4 sm:gap-6">
            <Link to="/" className="hidden sm:inline text-sm text-slate-300 hover:text-white transition-colors">
              Home
            </Link>
            <Link to="/faq" className="hidden sm:inline text-sm text-slate-300 hover:text-white transition-colors">
              FAQ
            </Link>
            <Link to="/contact" className="hidden sm:inline text-sm text-slate-300 hover:text-white transition-colors">
              Contact
            </Link>
            <Link
              to="/signup"
              className="shrink-0 whitespace-nowrap px-3 sm:px-4 py-2 rounded-lg text-sm font-semibold"
              style={{ background: `linear-gradient(135deg, ${BRAND.cyan}, ${BRAND.electric})`, color: BRAND.navy }}
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      <main className="flex-1">
        <section id="pricing" className="py-16 md:py-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12 md:mb-16">
              <p className="text-sm font-semibold tracking-widest uppercase mb-3" style={{ color: BRAND.cyan }}>
                Monitoring Plans
              </p>
              <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4">
                Plans that secure your home <span style={{ color: BRAND.cyan }}>your way</span>
              </h1>
              <p className="max-w-xl mx-auto text-lg" style={{ color: BRAND.gray }}>
                Month-to-month MonitorUSA™.ai plans. No long-term contracts. Cancel or switch anytime.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
              {PLANS.map(plan => (
                <div
                  key={plan.id}
                  className="relative rounded-2xl p-8 flex flex-col"
                  style={{
                    background: plan.highlight
                      ? `linear-gradient(135deg, ${BRAND.navyLight}, ${BRAND.navy})`
                      : BRAND.navyLight,
                    border: plan.highlight ? `2px solid ${BRAND.cyan}` : "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  {plan.badge && (
                    <div
                      className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-bold tracking-wider"
                      style={{ background: plan.highlight ? BRAND.cyan : BRAND.electric, color: BRAND.navy }}
                    >
                      {plan.badge}
                    </div>
                  )}

                  <div className="mb-6">
                    <h2 className="text-xl font-bold text-white mb-1">{plan.name}</h2>
                    <p className="text-sm mb-4" style={{ color: BRAND.gray }}>
                      {plan.description}
                    </p>
                    <div className="flex items-end gap-1">
                      <span
                        className="text-4xl font-bold"
                        style={{ color: plan.highlight ? BRAND.cyan : BRAND.white }}
                      >
                        {plan.priceLabel}
                      </span>
                      <span className="text-lg mb-1" style={{ color: BRAND.gray }}>
                        {plan.period}
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 space-y-3 mb-8">
                    {plan.features.map(feat => (
                      <div key={feat} className="flex items-start gap-2.5">
                        <Check className="size-4 shrink-0 mt-0.5" style={{ color: BRAND.green }} />
                        <span className="text-sm text-white/90">{feat}</span>
                      </div>
                    ))}
                    {plan.excluded.map(feat => (
                      <div key={feat} className="flex items-start gap-2.5 opacity-40">
                        <span className="size-4 shrink-0 mt-0.5 text-center text-xs text-slate-500">—</span>
                        <span className="text-sm line-through">{feat}</span>
                      </div>
                    ))}
                  </div>

                  <Button
                    size="lg"
                    className="w-full rounded-xl font-semibold h-12"
                    asChild
                    style={
                      plan.highlight
                        ? { background: `linear-gradient(135deg, ${BRAND.cyan}, ${BRAND.electric})`, color: BRAND.navy }
                        : { background: "rgba(255,255,255,0.08)", color: BRAND.white }
                    }
                  >
                    <Link to={`/signup?plan=${plan.id}`}>
                      {plan.cta}
                      <ArrowRight className="size-4 ml-1" />
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="py-10 border-t border-white/5" style={{ background: BRAND.navy }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Shield className="size-5" style={{ color: BRAND.cyan }} />
              <span className="font-bold text-white">
                MonitorUSA<sup>™</sup>
                <span style={{ color: BRAND.cyan }}>.ai</span>
              </span>
            </div>
            <p className="text-sm text-center md:text-right" style={{ color: BRAND.grayDark }}>
              © {new Date().getFullYear()} MonitorUSA™.ai — {COMPANY.legalName}
              <br />
              {COMPANY.street}, {COMPANY.city}, {COMPANY.region} {COMPANY.postalCode}
              <br />
              <a href={`tel:${COMPANY.phoneTel}`} className="hover:text-white">
                {COMPANY.phoneDisplay}
              </a>
              {" · "}
              <a href={`mailto:${COMPANY.supportEmail}`} className="hover:text-white">
                {COMPANY.supportEmail}
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
