/**
 * Serves dist/ the way a static host with this repo's vercel.json should:
 * real files win, known app routes rewrite to app.html, unknown paths 404.
 * The Cloudflare proxy in front of monitorusa.ai is not part of this check.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const APP = new Set([
  "login",
  "signup",
  "reset-password",
  "verify-email",
  "checkout",
  "dashboard",
  "properties",
  "devices",
  "alerts",
  "contacts",
  "support",
  "settings",
  "admin",
]);

function contentType(file) {
  if (file.endsWith(".html")) return "text/html; charset=utf-8";
  if (file.endsWith(".txt")) return "text/plain; charset=utf-8";
  if (file.endsWith(".xml")) return "application/xml; charset=utf-8";
  if (file.endsWith(".js")) return "text/javascript; charset=utf-8";
  if (file.endsWith(".css")) return "text/css; charset=utf-8";
  if (file.endsWith(".json")) return "application/json";
  return "application/octet-stream";
}

function resolvePath(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]);
  if (clean.includes("..")) return { status: 400, file: path.join(dist, "404.html") };
  const rel = clean === "/" ? "/index.html" : clean;
  const direct = path.join(dist, rel);
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) {
    return { status: 200, file: direct };
  }
  const index = path.join(dist, rel, "index.html");
  if (fs.existsSync(index)) return { status: 200, file: index };
  const parts = clean.split("/").filter(Boolean);
  if (parts.length === 1 && APP.has(parts[0])) {
    return { status: 200, file: path.join(dist, "app.html") };
  }
  if (parts[0] === "auth" && parts[1] === "callback" && parts.length === 2) {
    return { status: 200, file: path.join(dist, "app.html") };
  }
  if (parts[0] === "blog" && parts.length === 2) {
    return { status: 200, file: path.join(dist, "blog.html") };
  }
  return { status: 404, file: path.join(dist, "404.html") };
}

const server = http.createServer((req, res) => {
  const hit = resolvePath(req.url || "/");
  const body = fs.readFileSync(hit.file);
  res.writeHead(hit.status, { "content-type": contentType(hit.file) });
  res.end(body);
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const base = `http://127.0.0.1:${port}`;

const failures = [];
function check(name, ok, detail) {
  if (!ok) failures.push(`${name}: ${detail}`);
  else console.log("ok", name);
}

async function get(urlPath) {
  const response = await fetch(base + urlPath);
  const text = await response.text();
  return { status: response.status, type: response.headers.get("content-type") || "", text };
}

const home = await get("/");
check("home 200", home.status === 200, String(home.status));
check("home h1", home.text.includes("<h1"), "missing h1");
check("home title", home.text.includes("<title>MonitorUSA™.ai — AI-Powered Home Security Monitoring</title>"), "title");
check("home canonical", home.text.includes('rel="canonical" href="https://monitorusa.ai/"'), "canonical");
check("home description", home.text.includes('name="description"'), "description");
check("home og", home.text.includes('property="og:title"') && home.text.includes('property="og:description"') && home.text.includes('property="og:url" content="https://monitorusa.ai/"'), "og");
check("home price", home.text.includes("$14.99") && home.text.includes("$24.99") && home.text.includes("$34.99"), "prices");
check("home feature", home.text.includes("AI Intrusion Detection"), "feature");
check("home jsonld", home.text.includes("SoftwareApplication") && home.text.includes("FAQPage") && home.text.includes("Organization"), "jsonld");
check("home not empty root", !home.text.includes('<div id="root"></div>'), "empty root");

const faq = await get("/faq");
check("faq 200", faq.status === 200, String(faq.status));
check("faq h1", faq.text.includes("Frequently Asked Questions"), "h1");
check("faq canonical", faq.text.includes('href="https://monitorusa.ai/faq"'), "canonical");
check("faq answer", faq.text.includes("does not place 911 calls"), "answer in html");
check("faq schema", faq.text.includes("FAQPage"), "schema");

const contact = await get("/contact");
check("contact 200", contact.status === 200, String(contact.status));
check("contact label", contact.text.includes('for="contact-email"') && contact.text.includes("Send message"), "form");
check(
  "contact autocomplete",
  /autocomplete="email"/i.test(contact.text) && /autocomplete="name"/i.test(contact.text),
  "autocomplete",
);

const pricing = await get("/pricing");
check("pricing 200", pricing.status === 200, String(pricing.status));
check("pricing h1", pricing.text.includes("<h1"), "h1");
check("pricing canonical", pricing.text.includes('href="https://monitorusa.ai/pricing"'), "canonical");
check("pricing prices", pricing.text.includes("$14.99") && pricing.text.includes("$24.99") && pricing.text.includes("$34.99"), "prices");
check("pricing cta", pricing.text.includes("/signup?plan=smart_watch") && pricing.text.includes("/signup?plan=ai_protect") && pricing.text.includes("/signup?plan=total_command"), "checkout ctas");
check("pricing index", pricing.text.includes("index, follow"), "robots");

for (const route of ["/about-us", "/offer", "/blog", "/terms", "/privacy"]) {
  const page = await get(route);
  check(`${route} 200`, page.status === 200, String(page.status));
  check(`${route} h1`, page.text.includes("<h1"), "h1");
  check(`${route} canonical`, page.text.includes(`href="https://monitorusa.ai${route}"`), "canonical");
  check(`${route} index`, page.text.includes("index, follow"), "robots");
}

const login = await get("/login");
check("login 200", login.status === 200, String(login.status));
check("login noindex", login.text.includes("noindex"), "robots");
check("login shell", login.text.includes('<div id="root"></div>'), "expected client shell");

const dashboard = await get("/dashboard");
check("dashboard noindex", dashboard.status === 200 && dashboard.text.includes("noindex"), dashboard.status);

const missing = await get("/this-page-does-not-exist");
check("missing 404", missing.status === 404, String(missing.status));
check("missing copy", missing.text.includes("Page not found"), "body");
check("missing noindex", missing.text.includes("noindex"), "robots");

const openapi = await get("/openapi.json");
check("openapi 404", openapi.status === 404, String(openapi.status));
const wellKnown = await get("/.well-known/ai-plugin.json");
check("well-known 404", wellKnown.status === 404, String(wellKnown.status));

const llms = await get("/llms.txt");
check("llms 200", llms.status === 200 && llms.type.includes("text/plain"), `${llms.status} ${llms.type}`);
check("llms title", llms.text.startsWith("# MonitorUSA™.ai"), "start");
check("llms links", llms.text.includes("/signup") && llms.text.includes("/pricing") && llms.text.includes("/contact") && llms.text.includes("/faq"), "links");

const full = await get("/llms-full.txt");
check("llms-full", full.status === 200 && full.text.includes("Smart Watch") && full.text.includes("$14.99") && full.text.includes("support@garnerfinancialpartners.com"), "body");

const robots = await get("/robots.txt");
check("robots sitemap", robots.status === 200 && robots.text.includes("Sitemap: https://monitorusa.ai/sitemap.xml"), "sitemap");
for (const bot of ["Googlebot", "Bingbot", "GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot"]) {
  check(`robots ${bot}`, robots.text.includes(`User-agent: ${bot}`), "missing");
}

const sitemap = await get("/sitemap.xml");
check("sitemap type", sitemap.status === 200 && sitemap.type.includes("xml"), sitemap.type);
for (const loc of ["https://monitorusa.ai/", "https://monitorusa.ai/faq", "https://monitorusa.ai/about-us", "https://monitorusa.ai/contact", "https://monitorusa.ai/blog", "https://monitorusa.ai/offer", "https://monitorusa.ai/pricing", "https://monitorusa.ai/terms", "https://monitorusa.ai/privacy"]) {
  check(`sitemap ${loc}`, sitemap.text.includes(`<loc>${loc}</loc>`) && sitemap.text.includes("<lastmod>"), loc);
}
check("sitemap omits login", !sitemap.text.includes("/login"), "login listed");
check("sitemap omits /plans", !sitemap.text.includes("/plans"), "plans listed");

server.close();
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log("seo verification passed");
