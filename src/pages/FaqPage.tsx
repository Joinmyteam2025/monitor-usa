import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, HelpCircle } from "lucide-react";
import { COMPANY } from "../../convex/company";
import { PLANS } from "../../convex/plans";

const ACCENT = "#3B82F6";

const QUESTIONS = [
  {
    q: "What is MonitorUSA?",
    a: "MonitorUSA is an AI-assisted alarm monitoring portal from Garner Financial Partners. You keep properties, devices, alerts, emergency contacts, and a subscription in one account.",
  },
  {
    q: "How do I create an account?",
    a: "Open Sign up, enter your name, email, and a password, then confirm the code in the verification email. The first screen after that asks you to add a property.",
  },
  {
    q: "What do the plans cost?",
    a: PLANS.map((plan) => `${plan.name} is ${plan.priceLabel}/mo`).join(". ") + ". All three are month-to-month.",
  },
  {
    q: "Is there a long-term contract?",
    a: "No. The published plans are month-to-month. You can cancel from Settings. Cancellation tells Stripe to stop renewing when a Stripe subscription id is on the account.",
  },
  {
    q: "Does this website dispatch police or fire?",
    a: "No. The portal stores alerts and contacts. It does not place 911 calls. Dispatch is part of the AI Protect and Total Command offers and is not connected in this portal yet.",
  },
  {
    q: "Can I see live camera video here?",
    a: "Not yet. You can register a camera, but this portal does not stream video. New devices are saved as offline.",
  },
  {
    q: "Is there a money-back guarantee?",
    a: "The marketing site mentions a 30-day money-back guarantee. The terms for that guarantee are not published. See the Terms page.",
  },
  {
    q: "How do I reset my password?",
    a: "Use Forgot password on the sign-in page, or open Reset password. The email contains a code and a link. Set a new password on that page and you are signed in.",
  },
  {
    q: "Who do I contact?",
    a: `${COMPANY.legalName}, ${COMPANY.street}, ${COMPANY.city}, ${COMPANY.region} ${COMPANY.postalCode}. Phone ${COMPANY.phoneDisplay}. Email ${COMPANY.supportEmail}.`,
  },
];

export default function FaqPage() {
  const [open, setOpen] = useState(-1);

  return (
    <div className="min-h-screen bg-[#0a1628] text-white">
      <nav className="sticky top-0 z-50 backdrop-blur-xl border-b border-white/10" style={{ background: "rgba(10,22,40,0.92)" }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <Link to="/" className="font-extrabold text-lg">MonitorUSA</Link>
          <div className="flex items-center gap-4">
            <Link to="/blog" className="text-sm text-gray-400 hover:text-white">Blog</Link>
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
          <p className="text-gray-400">Answers about the MonitorUSA portal. Email {COMPANY.supportEmail} if you need something else.</p>
        </div>
        <div className="space-y-3">
          {QUESTIONS.map((item, index) => (
            <div key={item.q} className="border border-white/10 rounded-xl overflow-hidden">
              <button type="button" onClick={() => setOpen(open === index ? -1 : index)} className="w-full flex items-center justify-between p-5 text-left">
                <span className="font-semibold pr-4">{item.q}</span>
                <ChevronDown className={`w-5 h-5 text-gray-400 ${open === index ? "rotate-180" : ""}`} />
              </button>
              {open === index && (
                <div className="px-5 pb-5 text-gray-300 text-sm leading-relaxed border-t border-white/5 pt-4">{item.a}</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
