import { Shield } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SignUp } from "@/components/SignUp";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { rememberPlan } from "@/lib/selectedPlan";
import { PLANS, planById, type PlanId } from "../../convex/plans";

export function SignupPage() {
  useDocumentTitle("Sign Up");
  const [params] = useSearchParams();
  const requested = planById(params.get("plan") || "");
  const [planId, setPlanId] = useState<PlanId>(requested?.id ?? "ai_protect");

  useEffect(() => {
    rememberPlan(planId);
  }, [planId]);

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center px-4 py-12" style={{ background: "#0B1B2B" }}>
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Shield className="size-8 text-cyan-400" />
            <span className="text-2xl font-bold text-white">MonitorUSA<sup>™</sup><span className="text-cyan-400">.ai</span></span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Create an account</h1>
          <p className="text-slate-400">Choose a plan, then verify your email. Checkout starts after your account is created.</p>
        </div>
        <div className="grid gap-2 mb-4">
          {PLANS.map((plan) => {
            const selected = plan.id === planId;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => setPlanId(plan.id)}
                className="text-left rounded-xl px-4 py-3 border"
                style={{
                  borderColor: selected ? "#00D4FF" : "rgba(255,255,255,0.12)",
                  background: selected ? "rgba(0,212,255,0.08)" : "#0F2A42",
                }}
              >
                <span className="flex items-center justify-between gap-3 text-white">
                  <span className="font-semibold">{plan.name}</span>
                  <span className="text-cyan-300">{plan.priceLabel}{plan.period}</span>
                </span>
                <span className="block text-xs text-slate-400 mt-1">{plan.description}</span>
              </button>
            );
          })}
        </div>
        <div className="rounded-2xl p-8" style={{ background: "#0F2A42", border: "1px solid rgba(255,255,255,0.08)" }}>
          <SignUp />
        </div>
        <p className="text-center text-sm text-slate-400 mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-cyan-400 hover:text-cyan-300 font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
