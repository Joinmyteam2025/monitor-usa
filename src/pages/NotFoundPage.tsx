import { Link } from "react-router-dom";
import { Shield } from "lucide-react";
import { PageMeta } from "@/seo/PageMeta";
import { NOINDEX_ROBOTS } from "@/seo/site";

export function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "#0B1B2B" }}>
      <PageMeta
        title="Page not found — MonitorUSA™.ai"
        description="That address is not part of MonitorUSA™."
        path={null}
        robots={NOINDEX_ROBOTS}
      />
      <div className="max-w-md text-center">
        <Shield className="size-10 mx-auto text-cyan-400 mb-4" />
        <h1 className="text-3xl font-bold text-white mb-2">Page not found</h1>
        <p className="text-slate-400 mb-6">
          That address is not part of MonitorUSA™. Use the links below to get back.
        </p>
        <div className="flex flex-wrap justify-center gap-3 text-sm">
          <Link to="/" className="text-cyan-400 hover:text-cyan-300">Home</Link>
          <Link to="/login" className="text-cyan-400 hover:text-cyan-300">Sign in</Link>
          <Link to="/signup" className="text-cyan-400 hover:text-cyan-300">Create account</Link>
          <Link to="/pricing" className="text-cyan-400 hover:text-cyan-300">Pricing</Link>
          <Link to="/faq" className="text-cyan-400 hover:text-cyan-300">FAQ</Link>
          <Link to="/contact" className="text-cyan-400 hover:text-cyan-300">Contact</Link>
          <Link to="/blog" className="text-cyan-400 hover:text-cyan-300">Blog</Link>
        </div>
      </div>
    </div>
  );
}
