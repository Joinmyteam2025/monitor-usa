import { readFileSync } from "node:fs";
import { adminEmailAllowlist, isAdminEmail } from "../convex/adminAllowlist.ts";
import { PLANS, planByStripePriceId } from "../convex/plans.ts";

const prices = PLANS.map((plan) => `${plan.name} ${plan.priceLabel}/mo ${plan.stripePriceId}`);
if (PLANS.length !== 3) throw new Error("expected 3 plans");
if (PLANS[0].priceMonthlyCents !== 1499) throw new Error("smart watch price");
if (PLANS[1].priceMonthlyCents !== 2499) throw new Error("ai protect price");
if (PLANS[2].priceMonthlyCents !== 3499) throw new Error("total command price");
if (!planByStripePriceId(PLANS[2].stripePriceId)) throw new Error("price lookup");

const allow = adminEmailAllowlist("");
if (!allow.includes("ezachgarner@gmail.com")) throw new Error("default admin");
if (!isAdminEmail("EzachGarner@gmail.com", "")) throw new Error("case");
const custom = adminEmailAllowlist("owner@example.com, second@example.com");
if (custom.length !== 2 || custom.includes("ezachgarner@gmail.com")) {
  throw new Error("env allowlist should replace the default");
}

const sequences = readFileSync(new URL("../convex/sequences.ts", import.meta.url), "utf8");
if (/inspection/i.test(sequences)) throw new Error("sequence copy still mentions inspections");

console.log(prices.join("\n"));
console.log("launch checks ok");
