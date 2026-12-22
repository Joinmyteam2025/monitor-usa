import { Check, Menu, Shield } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useConvexAuth } from "convex/react";
import { COMPANY } from "../../convex/company";
import { PLANS, STARTING_PRICE_LABEL } from "../../convex/plans";
import { PageMeta } from "@/seo/PageMeta";
import { INDEX_ROBOTS, PAGES, softwareNode } from "@/seo/site";

const BRAND = {
  navy: "#0B1B2B",
  navyLight: "#0F2A42",
  cyan: "#00D4FF",
  electric: "#0088FF",
  gray: "#94A3B8",
  green: "#22C55E",
};

function readAuthState() {
  try {
    return useConvexAuth();
  } catch {
    return { isAuthenticated: false, isLoading: false };
  }
}

export default function PricingPage() {
  const [open, setOpen] = useState(false);
  const liveAuth = readAuthState();
  const { isAuthenticated, isLoading } = import.meta.env.SSR
    ? { isAuthenticated: false, isLoading: false }
    : liveAuth;

  return (
    <div className="min-h-screen flex flex-col text-white" style={{ background: BRAND.navy }}>
      <PageMeta
        title={PAGES.pricing.title}
        description={PAGES.pricing.description}
        path={PAGES.pricing.path}
        robots={INDEX_ROBOTS}
        jsonLd={[softwareNode()]}
      />

      <header
        className="sticky top-0 z-50 backdrop-blur-xl border-b border-white/5"
        style={{ background: "rgba(11,27,43,0.9)" }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg text-white hover:opacity-90 transition-opacity">
            <Shield className="size-6 text-cyan-400" />
            <span>
              MonitorUSA<sup>™</sup>
              <span className="text-cyan-400">.ai</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8">
            <Link to="/pricing" className="text-sm text-white">Plans</Link>
            <Link to="/#features" className="text-sm text-slate-300 hover:text-white transition-colors">Features</Link>
            <Link to="/faq" className="text-sm text-slate-300 hover:text-white transition-colors">FAQ</Link>
            <Link to="/blog" className="text-sm text-slate-300 hover:text-white transition-colors">Blog</Link>
            <Link to="/about-us" className="text-sm text-slate-300 hover:text-white transition-colors">About</Link>
            <Link to="/contact" className="text-sm text-slate-300 hover:text-white transition-colors">Contact</Link>
          </nav>

          <button
            type="button"
            className="md:hidden text-slate-300"
            aria-label="Open menu"
            onClick={() => setOpen(value => !value)}
          >
            <Menu className="size-5" />
          </button>

          <div className="hidden md:flex items-center gap-3">
            {!isAuthenticated && !isLoading && (
              <>
                <Link to="/login" className="text-sm text-slate-300 hover:text-white">Sign In</Link>
                <Link
                  to="/signup"
                  className="px-4 py-2 rounded-lg text-sm font-semibold"
                  style={{ background: `linear-gradient(135deg, ${BRAND.cyan}, ${BRAND.electric})`, color: BRAND.navy }}
                >
                  Get Started
                </Link>
              </>
            )}
            {isAuthenticated && (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-lg text-sm font-semibold"
                style={{ background: `linear-gradient(135deg, ${BRAND.cyan}, ${BRAND.electric})`, color: BRAND.navy }}
              >
                Dashboard
              </Link>
            )}
          </div>
        </div>
        {open && (
          <div className="md:hidden border-t border-white/10 px-4 py-3 flex flex-col gap-3">
            <Link to="/pricing" onClick={() => setOpen(false)} className="text-sm text-white">Plans</Link>
            <Link to="/#features" onClick={() => setOpen(false)} className="text-sm text-slate-300">Features</Link>
            <Link to="/faq" onClick={() => setOpen(false)} className="text-sm text-slate-300">FAQ</Link>
            <Link to="/blog" onClick={() => setOpen(false)} className="text-sm text-slate-300">Blog</Link>
            <Link to="/about-us" onClick={() => setOpen(false)} className="text-sm text-slate-300">About</Link>
            <Link to="/contact" onClick={() => setOpen(false)} className="text-sm text-slate-300">Contact</Link>
            <Link to="/login" onClick={() => setOpen(false)} className="text-sm text-slate-300">Sign In</Link>
            <Link to="/signup" onClick={() => setOpen(false)} className="text-sm text-cyan-300">Get Started</Link>
          </div>
        )}
      </header>

      <main className="flex-1">
        <section className="py-16 md:py-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12 md:mb-16">
              <p className="text-sm font-semibold tracking-widest uppercase mb-3" style={{ color: BRAND.cyan }}>
                Monitoring Plans
              </p>
              <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4">
                MonitorUSA™ plans from {STARTING_PRICE_LABEL}/mo
              </h1>
              <p className="max-w-xl mx-auto text-lg" style={{ color: BRAND.gray }}>
                Smart Watch, AI Protect, and Total Command. Month-to-month. Cancel or switch anytime.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
              {PLANS.map(plan => {
                const checkoutHref = isAuthenticated
                  ? `/checkout?plan=${plan.id}`
                  : `/signup?plan=${plan.id}`;
                return (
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
                        style={{
                          background: plan.highlight ? BRAND.cyan : BRAND.electric,
                          color: BRAND.navy,
                        }}
                      >
                        {plan.badge}
                      </div>
                    )}

                    <div className="mb-6">
                      <h2 className="text-xl font-bold text-white mb-1">{plan.name}</h2>
                      <p className="text-sm mb-4" style={{ color: BRAND.gray }}>{plan.description}</p>
                      <div className="flex items-end gap-1">
                        <span
                          className="text-4xl font-bold"
                          style={{ color: plan.highlight ? BRAND.cyan : "#FFFFFF" }}
                        >
                          {plan.priceLabel}
                        </span>
                        <span className="text-lg mb-1" style={{ color: BRAND.gray }}>{plan.period}</span>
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

                    <Link
                      to={checkoutHref}
                      className="inline-flex items-center justify-center w-full rounded-xl font-semibold h-12"
                      style={
                        plan.highlight
                          ? {
                              background: `linear-gradient(135deg, ${BRAND.cyan}, ${BRAND.electric})`,
                              color: BRAND.navy,
                            }
                          : { background: "rgba(255,255,255,0.08)", color: "#FFFFFF" }
                      }
                    >
                      {plan.cta}
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="py-10 border-t border-white/5" style={{ background: BRAND.navy }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm text-center" style={{ color: BRAND.gray }}>
            © {new Date().getFullYear()} MonitorUSA™.ai — {COMPANY.legalName}
            <br />
            {COMPANY.street}, {COMPANY.city}, {COMPANY.region} {COMPANY.postalCode}
            <br />
            <a href={`tel:${COMPANY.phoneTel}`} className="hover:text-white">{COMPANY.phoneDisplay}</a>
            {" · "}
            <a href={`mailto:${COMPANY.supportEmail}`} className="hover:text-white">{COMPANY.supportEmail}</a>
          </p>
        </div>
      </footer>
    </div>
  );
}
