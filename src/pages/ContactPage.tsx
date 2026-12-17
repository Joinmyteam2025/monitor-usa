import { Link } from "react-router-dom";
import { PageMeta } from "@/seo/PageMeta";
import { INDEX_ROBOTS, organizationNode, PAGES } from "@/seo/site";
import { COMPANY } from "../../convex/company";

const ACCENT = "#3B82F6";

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-[#0a1628] text-white">
      <PageMeta
        title={PAGES.contact.title}
        description={PAGES.contact.description}
        path={PAGES.contact.path}
        robots={INDEX_ROBOTS}
        jsonLd={[
          organizationNode(),
          {
            "@type": "ContactPage",
            "@id": "https://monitorusa.ai/contact#page",
            url: "https://monitorusa.ai/contact",
            name: PAGES.contact.title,
            description: PAGES.contact.description,
            about: { "@id": "https://monitorusa.ai/#organization" },
          },
        ]}
      />
      <nav
        className="sticky top-0 z-50 backdrop-blur-xl border-b border-white/10"
        style={{ background: "rgba(10,22,40,0.92)" }}
      >
        <div className="max-w-3xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <Link to="/" className="font-extrabold text-lg">
            MonitorUSA<sup>™</sup>
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/faq" className="text-sm text-gray-400 hover:text-white">
              FAQ
            </Link>
            <Link
              to="/signup"
              className="px-5 py-2 rounded-lg text-sm font-semibold text-white"
              style={{ backgroundColor: ACCENT }}
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <h1 className="text-3xl md:text-5xl font-extrabold mb-4">
          Contact MonitorUSA™
        </h1>
        <p className="text-gray-300 leading-relaxed mb-6">
          {COMPANY.legalName}
          <br />
          {COMPANY.street}
          <br />
          {COMPANY.city}, {COMPANY.region} {COMPANY.postalCode}
        </p>
        <p className="text-gray-300 mb-8">
          <a
            className="text-cyan-300 hover:text-cyan-200"
            href={`tel:${COMPANY.phoneTel}`}
          >
            {COMPANY.phoneDisplay}
          </a>
          {" · "}
          <a
            className="text-cyan-300 hover:text-cyan-200"
            href={`mailto:${COMPANY.supportEmail}`}
          >
            {COMPANY.supportEmail}
          </a>
        </p>
        <p className="text-gray-400 text-sm mb-6">
          Send a message about your account, pricing, or a demo. Submitting
          opens an email to {COMPANY.supportEmail}. It does not create a ticket
          in the portal.
        </p>
        <form
          className="space-y-4 rounded-2xl border border-white/10 p-6"
          action={`mailto:${COMPANY.supportEmail}`}
          method="post"
          encType="text/plain"
          onSubmit={event => {
            const data = new FormData(event.currentTarget);
            const name = String(data.get("name") || "");
            const email = String(data.get("email") || "");
            const phone = String(data.get("phone") || "");
            const topic = String(data.get("topic") || "");
            const message = String(data.get("message") || "");
            const body = [
              `Name: ${name}`,
              `Email: ${email}`,
              `Phone: ${phone}`,
              `Topic: ${topic}`,
              "",
              message,
            ].join("\n");
            window.location.href = `mailto:${COMPANY.supportEmail}?subject=${encodeURIComponent(topic || "MonitorUSA message")}&body=${encodeURIComponent(body)}`;
            event.preventDefault();
          }}
        >
          <div className="space-y-2">
            <label htmlFor="contact-name" className="text-sm font-medium">
              Name
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              className="w-full h-11 rounded-lg bg-white/5 border border-white/10 px-3"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="contact-email" className="text-sm font-medium">
              Email
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="w-full h-11 rounded-lg bg-white/5 border border-white/10 px-3"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="contact-phone" className="text-sm font-medium">
              Phone
            </label>
            <input
              id="contact-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              className="w-full h-11 rounded-lg bg-white/5 border border-white/10 px-3"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="contact-topic" className="text-sm font-medium">
              What is this about?
            </label>
            <select
              id="contact-topic"
              name="topic"
              className="w-full h-11 rounded-lg bg-white/5 border border-white/10 px-3"
              defaultValue="Account question"
            >
              <option>Account question</option>
              <option>Pricing</option>
              <option>Demo request</option>
              <option>Something else</option>
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="contact-message" className="text-sm font-medium">
              Message
            </label>
            <textarea
              id="contact-message"
              name="message"
              required
              rows={5}
              className="w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg font-semibold text-white"
            style={{ backgroundColor: ACCENT }}
          >
            Send message
          </button>
        </form>
      </main>
    </div>
  );
}
