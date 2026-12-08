const KEY = "monitorusa-selected-plan";

export function rememberPlan(planId: string) {
  try {
    sessionStorage.setItem(KEY, planId);
  } catch {
    // Private mode can block storage. Checkout still works from the URL.
  }
}

export function rememberedPlan(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function clearRememberedPlan() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Ignore storage failures.
  }
}

export function pathAfterAuth(): string {
  const planId = rememberedPlan();
  return planId ? `/checkout?plan=${encodeURIComponent(planId)}` : "/dashboard";
}
