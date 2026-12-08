import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { auth } from "./auth";

const http = httpRouter();
auth.addHttpRoutes(http);

http.route({
  path: "/stripe/webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const payload = await request.text();
    const signature = request.headers.get("stripe-signature") ?? "";
    const result = await ctx.runAction(internal.stripeCheckout.handleWebhook, {
      payload,
      signature,
    });
    return new Response(result.body, { status: result.status });
  }),
});

http.route({
  path: "/health",
  method: "GET",
  handler: httpAction(async () => {
    return Response.json({ ok: true, service: "monitor-usa" });
  }),
});

export default http;
