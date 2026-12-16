import { useAction, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { api } from "../../convex/_generated/api";
import { planById } from "../../convex/plans";
import { clearRememberedPlan, rememberedPlan } from "@/lib/selectedPlan";
import { useNoIndex } from "@/seo/PageMeta";

export function CheckoutPage() {
  useNoIndex();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const checkout = useAction(api.stripeCheckout.createCheckoutSession);
  const billing = useQuery(api.billing.mySubscription);
  const started = useRef(false);
  const [message, setMessage] = useState("Opening secure checkout…");
  const plan = planById(params.get("plan") || rememberedPlan() || "");

  useEffect(() => {
    if (billing === undefined || started.current) return;
    if (!plan) {
      clearRememberedPlan();
      navigate("/dashboard", { replace: true });
      return;
    }
    const current = billing?.subscription;
    if (
      current &&
      current.plan === plan.id &&
      (current.status === "active" || current.status === "trialing")
    ) {
      clearRememberedPlan();
      navigate("/dashboard", { replace: true });
      return;
    }
    started.current = true;
    checkout({ priceId: plan.stripePriceId })
      .then((result) => {
        clearRememberedPlan();
        if (result.skipped || !result.url) {
          navigate("/dashboard", { replace: true });
          return;
        }
        window.location.assign(result.url);
      })
      .catch((error: unknown) => {
        const text = error instanceof Error ? error.message : "Checkout failed";
        setMessage(text);
        toast.error(text);
      });
  }, [billing, checkout, navigate, plan]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "#0B1B2B" }}>
      <div className="max-w-md text-center text-white">
        <h1 className="text-2xl font-bold mb-2">{plan ? plan.name : "Checkout"}</h1>
        <p className="text-slate-400">
          {plan ? `${plan.priceLabel}${plan.period}` : ""} {message}
        </p>
      </div>
    </div>
  );
}
