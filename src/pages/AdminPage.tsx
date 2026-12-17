import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";

const NAVY = "#0B1B2B";
const CARD = "#0F2A42";

export function AdminPage() {
  const user = useQuery(api.auth.currentUser);
  const isAdmin = user?.role === "admin";
  const overview = useQuery(api.admin.overview, isAdmin ? {} : "skip");
  const setRole = useMutation(api.admin.setUserRole);
  const enroll = useMutation(api.admin.enrollUser);
  const [sequence, setSequence] = useState("trial_onboarding");

  if (user === undefined || (isAdmin && overview === undefined)) {
    return <p className="text-slate-300 p-6">Loading admin…</p>;
  }
  if (!user || user.role !== "admin") {
    return (
      <div className="max-w-lg p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">Admin</h1>
        <p className="text-slate-400 mb-4">This account is not an admin. Sign in with an email on the ADMIN_EMAILS allowlist.</p>
        <Link to="/dashboard" className="text-cyan-400">Back to dashboard</Link>
      </div>
    );
  }
  if (!overview) return null;

  const metrics = [
    ["Users", overview.metrics.users],
    ["Admins", overview.metrics.admins],
    ["Properties", overview.metrics.properties],
    ["Devices", overview.metrics.devices],
    ["Devices online", overview.metrics.devicesOnline],
    ["Active alerts", overview.metrics.activeAlerts],
    ["Active plans", overview.metrics.activeSubscriptions],
    ["Active sequences", overview.metrics.activeSequences],
  ];

  return (
    <div className="min-h-screen text-white" style={{ background: NAVY }}>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <div>
          <p className="text-cyan-400 text-xs tracking-[0.2em] uppercase">Admin</p>
          <h1 className="text-3xl font-bold">MonitorUSA™ operations</h1>
          <p className="text-slate-400 text-sm mt-1">Signed in as {user.email}</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {metrics.map(([label, value]) => (
            <div key={String(label)} className="rounded-xl p-4" style={{ background: CARD }}>
              <p className="text-xs text-slate-400">{label}</p>
              <p className="text-2xl font-bold">{value}</p>
            </div>
          ))}
        </div>

        <section className="rounded-xl p-4 overflow-x-auto" style={{ background: CARD }}>
          <h2 className="font-semibold mb-3">Users</h2>
          <table className="w-full text-sm">
            <thead className="text-slate-400 text-left">
              <tr>
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2">Sequence</th>
              </tr>
            </thead>
            <tbody>
              {overview.users.map((row) => (
                <tr key={row.id} className="border-t border-white/10">
                  <td className="py-2 pr-3">{row.name || "—"}</td>
                  <td className="py-2 pr-3">{row.email}</td>
                  <td className="py-2 pr-3">
                    <select
                      className="bg-transparent border border-white/15 rounded px-2 py-1"
                      value={row.role}
                      onChange={async (event) => {
                        const role = event.target.value as "admin" | "user";
                        try {
                          await setRole({ userId: row.id as Id<"users">, role });
                          toast.success("Role updated");
                        } catch (error) {
                          toast.error(error instanceof Error ? error.message : "Could not update role");
                        }
                      }}
                    >
                      <option value="user">user</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="py-2">
                    <Button
                      size="sm"
                      className="bg-cyan-400 text-slate-950"
                      onClick={async () => {
                        try {
                          const result = await enroll({
                            userId: row.id as Id<"users">,
                            sequenceName: sequence,
                          });
                          toast.success(result.enrolled ? "Sequence enrolled" : "Already enrolled");
                        } catch (error) {
                          toast.error(error instanceof Error ? error.message : "Could not enroll");
                        }
                      }}
                    >
                      Enroll
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <label className="text-xs text-slate-400 mt-3 block">
            Sequence to enroll
            <select
              className="ml-2 bg-transparent border border-white/15 rounded px-2 py-1 text-white"
              value={sequence}
              onChange={(event) => setSequence(event.target.value)}
            >
              {overview.sequenceNames.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </label>
        </section>

        <section className="grid md:grid-cols-2 gap-4">
          <div className="rounded-xl p-4" style={{ background: CARD }}>
            <h2 className="font-semibold mb-3">Properties</h2>
            {overview.properties.length === 0 && <p className="text-sm text-slate-400">None yet.</p>}
            <ul className="space-y-2 text-sm">
              {overview.properties.map((property) => (
                <li key={property.id}>
                  <span className="font-medium">{property.name}</span>
                  <span className="text-slate-400"> · {property.plan} · {property.status}</span>
                  <div className="text-slate-500">{property.address}</div>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl p-4" style={{ background: CARD }}>
            <h2 className="font-semibold mb-3">Subscriptions</h2>
            {overview.subscriptions.length === 0 && <p className="text-sm text-slate-400">None yet.</p>}
            <ul className="space-y-2 text-sm">
              {overview.subscriptions.map((sub) => (
                <li key={sub.id}>{sub.plan} · {sub.status}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="rounded-xl p-4 overflow-x-auto" style={{ background: CARD }}>
          <h2 className="font-semibold mb-3">Email and SMS log</h2>
          {overview.deliveries.length === 0 && (
            <p className="text-sm text-slate-400">No messages recorded yet. Auth codes are sent even when this log is empty if the provider accepts them.</p>
          )}
          <table className="w-full text-sm">
            <thead className="text-slate-400 text-left">
              <tr>
                <th className="py-2 pr-3">When</th>
                <th className="py-2 pr-3">To</th>
                <th className="py-2 pr-3">Kind</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Detail</th>
              </tr>
            </thead>
            <tbody>
              {overview.deliveries.map((row) => (
                <tr key={row.id} className="border-t border-white/10 align-top">
                  <td className="py-2 pr-3 whitespace-nowrap">{new Date(row.createdAt).toLocaleString()}</td>
                  <td className="py-2 pr-3">{row.to}</td>
                  <td className="py-2 pr-3">{row.kind}</td>
                  <td className="py-2 pr-3">{row.status}</td>
                  <td className="py-2 text-slate-400">{row.error || row.provider || row.subject}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
