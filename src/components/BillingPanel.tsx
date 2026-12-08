import { useAction, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "../../convex/_generated/api";
import { Button } from "@/components/ui/button";

export function BillingPanel() {
  const billing = useQuery(api.billing.mySubscription);
  const checkout = useAction(api.stripeCheckout.createCheckoutSession);
  const cancel = useAction(api.stripeCheckout.cancelSubscription);
  const [busy, setBusy] = useState("");

  if (billing === undefined) {
    return <p className="text-sm text-muted-foreground">Loading billing…</p>;
  }
  if (billing === null) return null;

  const current = billing.subscription;

  return (
    <div className="space-y-4">
      <div>
        <p className="font-medium text-sm">Current plan</p>
        <p className="text-sm text-muted-foreground">
          {current
            ? `${current.plan.replaceAll("_", " ")} · ${current.status}`
            : "No subscription yet"}
        </p>
      </div>
      <div className="grid gap-3">
        {billing.plans.map((plan) => (
          <div key={plan.id} className="rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="font-medium text-sm">{plan.name}</p>
              <p className="text-sm text-muted-foreground">
                {plan.priceLabel}{plan.period} — {plan.description}
              </p>
            </div>
            <Button
              type="button"
              disabled={busy !== "" || current?.plan === plan.id && (current.status === "active" || current.status === "trialing")}
              onClick={async () => {
                setBusy(plan.id);
                try {
                  const result = await checkout({ priceId: plan.stripePriceId });
                  if (result.skipped) {
                    toast.success("Admin accounts are not charged.");
                    return;
                  }
                  if (result.url) window.location.href = result.url;
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : "Checkout failed");
                } finally {
                  setBusy("");
                }
              }}
            >
              {current?.plan === plan.id && (current.status === "active" || current.status === "trialing")
                ? "Current plan"
                : busy === plan.id
                  ? "Opening checkout…"
                  : `Choose ${plan.priceLabel}/mo`}
            </Button>
          </div>
        ))}
      </div>
      {current && (current.status === "active" || current.status === "trialing" || current.status === "past_due") && (
        <Button
          type="button"
          variant="outline"
          disabled={busy !== ""}
          onClick={async () => {
            setBusy("cancel");
            try {
              await cancel({});
              toast.success("Subscription marked cancelled. Stripe is updated when STRIPE_SECRET_KEY is set and the subscription has a Stripe id.");
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Could not cancel");
            } finally {
              setBusy("");
            }
          }}
        >
          Cancel subscription
        </Button>
      )}
    </div>
  );
}
