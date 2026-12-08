import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Megaphone, Plus, RefreshCw } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { apiMessage } from "../../api/superAdminApi";
import { AUDIENCE_LABELS, campaignStatusBadge, getCampaigns, type Campaign } from "../../api/campaignApi";

const when = (v: string | null) => (v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "-");
const pct = (part = 0, total = 0) => (total > 0 ? Math.round((part / total) * 100) : 0);

export default function Campaigns() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const [items, setItems] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setItems(await getCampaigns());
      setError("");
    } catch (e) {
      setError(apiMessage(e, "Could not load campaigns."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Refresh while something is sending
  useEffect(() => {
    if (!items.some((c) => c.status === "RUNNING" || c.status === "SCHEDULED")) return;
    const t = window.setInterval(() => void load(), 8000);
    return () => window.clearInterval(t);
  }, [items, load]);

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Campaigns</h1>
          <p className="text-sm text-slate-500">Send an approved template to many contacts at once, now or at a scheduled time.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
            <RefreshCw size={14} /> Refresh
          </button>
          {isAdmin && (
            <Link to="/campaigns/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700">
              <Plus size={14} /> New campaign
            </Link>
          )}
        </div>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <p className="p-5 text-sm text-slate-500">Loading...</p>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-10 text-center text-sm text-slate-500">
            <Megaphone size={28} className="text-slate-300" />
            No campaigns yet. You need an approved template first (Templates page).
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Campaign</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Audience</th>
                <th className="px-4 py-3 text-right">Targeted</th>
                <th className="px-4 py-3 text-right">Sent</th>
                <th className="px-4 py-3 text-right">Delivered</th>
                <th className="px-4 py-3 text-right">Read</th>
                <th className="px-4 py-3 text-right">Failed</th>
                <th className="px-4 py-3">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link to={c.status === "DRAFT" && isAdmin ? `/campaigns/${c.id}/edit` : `/campaigns/${c.id}`}
                      className="font-medium text-slate-900 hover:underline">{c.name}</Link>
                    <div className="text-[11px] text-slate-400">{c.templateName}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded border px-2 py-0.5 text-xs ${campaignStatusBadge(c.status)}`}>{c.status}</span>
                  </td>
                  <td className="px-4 py-3 text-xs">{AUDIENCE_LABELS[c.audienceType] ?? c.audienceType}</td>
                  <td className="px-4 py-3 text-right">{c.totalTargeted}</td>
                  <td className="px-4 py-3 text-right">{c.sent ?? 0}</td>
                  <td className="px-4 py-3 text-right">{c.delivered ?? 0} <span className="text-[11px] text-slate-400">{pct(c.delivered, c.sent)}%</span></td>
                  <td className="px-4 py-3 text-right">{c.read ?? 0} <span className="text-[11px] text-slate-400">{pct(c.read, c.sent)}%</span></td>
                  <td className="px-4 py-3 text-right">{c.failed ?? 0}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                    {c.status === "SCHEDULED" ? `Scheduled ${when(c.scheduledAt)}` : when(c.startedAt ?? c.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
