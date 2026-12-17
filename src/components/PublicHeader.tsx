import { Menu, Shield } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useConvexAuth } from "convex/react";
import { getEmailPasswordSignInAvailable } from "@/lib/viktor-spaces-access/config";

export function PublicHeader() {
  const authAvailable = getEmailPasswordSignInAvailable();
  const [open, setOpen] = useState(false);
  const convexAuth = (() => {
    try { return useConvexAuth(); } catch { return { isAuthenticated: false, isLoading: true }; }
  })();

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl border-b border-white/5" style={{ background: "rgba(11,27,43,0.9)" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg text-white hover:opacity-90 transition-opacity">
          <Shield className="size-6 text-cyan-400" />
          <span>MonitorUSA<sup>™</sup><span className="text-cyan-400">.ai</span></span>
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          <Link to="/#pricing" className="text-sm text-slate-300 hover:text-white transition-colors">Plans</Link>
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
          onClick={() => setOpen((value) => !value)}
        >
          <Menu className="size-5" />
        </button>

        <div className="flex items-center gap-3">
          {authAvailable && !convexAuth.isAuthenticated && (
            <>
              <Button variant="ghost" size="sm" className="text-slate-300 hover:text-white hover:bg-white/5" asChild>
                <Link to="/login">Sign In</Link>
              </Button>
              <Button size="sm" className="rounded-lg font-semibold" asChild
                style={{ background: "linear-gradient(135deg, #00D4FF, #0088FF)", color: "#0B1B2B" }}>
                <Link to="/signup">Get Started</Link>
              </Button>
            </>
          )}
          {convexAuth.isAuthenticated && (
            <Button size="sm" className="rounded-lg font-semibold" asChild
              style={{ background: "linear-gradient(135deg, #00D4FF, #0088FF)", color: "#0B1B2B" }}>
              <Link to="/dashboard">Dashboard</Link>
            </Button>
          )}
        </div>
      </div>
      {open && (
        <div className="md:hidden border-t border-white/10 px-4 py-3 flex flex-col gap-3">
          <Link to="/#pricing" onClick={() => setOpen(false)} className="text-sm text-slate-300">Plans</Link>
          <Link to="/#features" onClick={() => setOpen(false)} className="text-sm text-slate-300">Features</Link>
          <Link to="/faq" onClick={() => setOpen(false)} className="text-sm text-slate-300">FAQ</Link>
          <Link to="/blog" onClick={() => setOpen(false)} className="text-sm text-slate-300">Blog</Link>
          <Link to="/about-us" onClick={() => setOpen(false)} className="text-sm text-slate-300">About</Link>
          <Link to="/contact" onClick={() => setOpen(false)} className="text-sm text-slate-300">Contact</Link>
          <Link to="/offer" onClick={() => setOpen(false)} className="text-sm text-slate-300">Offer</Link>
        </div>
      )}
    </header>
  );
}
