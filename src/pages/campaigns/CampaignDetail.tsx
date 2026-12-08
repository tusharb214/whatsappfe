import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pause, Pencil, Play, RefreshCw, RotateCcw, Trash2, XCircle } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { apiMessage } from "../../api/superAdminApi";
import { money } from "../../api/walletApi";
import {
  AUDIENCE_LABELS,
  campaignStatusBadge,
  cancelCampaign,
  deleteCampaign,
  getCampaign,
  getRecipients,
  pauseCampaign,
  recipientStatusLabel,
  resumeCampaign,
  retryFailedCampaign,
  type CampaignDetail as Detail,
  type Recipient,
} from "../../api/campaignApi";

const box = "rounded-xl border border-slate-200 bg-white p-5";
const when = (v: string | null) => (v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "-");
const PAGE = 50;

export default function CampaignDetail() {
  const { id } = useParams();
  const campaignId = Number(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const [c, setC] = useState<Detail | null>(null);
  const [rows, setRows] = useState<Recipient[]>([]);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [d, r] = await Promise.all([getCampaign(campaignId), getRecipients(campaignId, filter, page, PAGE)]);
      setC(d);
      setRows(r.items);
      setTotal(r.total);
      setError("");
    } catch (e) {
      setError(apiMessage(e, "Could not load the campaign."));
    }
  }, [campaignId, filter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!c || !["RUNNING", "SCHEDULED"].includes(c.status)) return;
    const t = window.setInterval(() => void load(), 5000);
    return () => window.clearInterval(t);
  }, [c, load]);

  const act = async (fn: () => Promise<unknown>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setError("");
    try {
      await fn();
      await load();
    } catch (e) {
      setError(apiMessage(e, "Action failed."));
    } finally {
      setBusy(false);
    }
  };

  if (!c) {
    return <div className="p-6 text-sm text-slate-500">{error || "Loading..."}</div>;
  }

  const n = (k: string) => c.counts?.[k] ?? 0;
  const done = c.sentTotal + n("FAILED") + n("SKIPPED_OPTED_OUT") + n("CANCELLED");
  const progress = c.totalTargeted > 0 ? Math.min(100, Math.round((done / c.totalTargeted) * 100)) : 0;
  const pct = (x: number) => (c.sentTotal > 0 ? `${Math.round((x / c.sentTotal) * 100)}%` : "-");
  const cards = [
    { label: "Targeted", value: c.totalTargeted },
    { label: "Sent", value: c.sentTotal },
    { label: "Delivered", value: c.deliveredTotal, sub: pct(c.deliveredTotal) },
    { label: "Read", value: n("READ"), sub: pct(n("READ")) },
    { label: "Failed", value: n("FAILED") },
    { label: "Skipped", value: n("SKIPPED_OPTED_OUT") },
    { label: "Waiting", value: n("QUEUED") + n("SENDING") },
    { label: "Charged", value: money(c.charged) },
  ];

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/campaigns" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
            <ArrowLeft size={14} /> Campaigns
          </Link>
          <h1 className="mt-1 text-xl font-semibold text-slate-900">{c.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className={`rounded border px-2 py-0.5 ${campaignStatusBadge(c.status)}`}>{c.status}</span>
            <span>Template <Link to={`/templates/${c.templateId}`} className="underline">{c.templateName}</Link></span>
            <span>{AUDIENCE_LABELS[c.audienceType] ?? c.audienceType}</span>
            <span>{c.audience?.consent === "OPTED_IN_AND_UNKNOWN" ? "Opted in + not asked" : "Opted in only"}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
            <RefreshCw size={14} /> Refresh
          </button>
          {isAdmin && c.status === "DRAFT" && (
            <>
              <Link to={`/campaigns/${c.id}/edit`} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm text-white hover:bg-emerald-700">
                <Pencil size={14} /> Edit & send
              </Link>
              <button type="button" disabled={busy} onClick={() => void act(async () => { await deleteCampaign(c.id); navigate("/campaigns"); }, "Delete this draft?")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm text-red-600 hover:bg-red-50">
                <Trash2 size={14} /> Delete
              </button>
            </>
          )}
          {isAdmin && ["RUNNING", "SCHEDULED"].includes(c.status) && (
            <button type="button" disabled={busy} onClick={() => void act(() => pauseCampaign(c.id))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
              <Pause size={14} /> Pause
            </button>
          )}
          {isAdmin && c.status === "PAUSED" && (
            <button type="button" disabled={busy} onClick={() => void act(() => resumeCampaign(c.id))}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm text-white hover:bg-emerald-700">
              <Play size={14} /> Resume
            </button>
          )}
          {isAdmin && c.retryableFailed > 0 && ["RUNNING", "PAUSED", "COMPLETED"].includes(c.status) && (
            <button type="button" disabled={busy}
              onClick={() => void act(() => retryFailedCampaign(c.id), `Send again to ${c.retryableFailed} contacts whose message failed because of an account problem? Fix the problem in Meta first.`)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm text-white hover:bg-emerald-700">
              <RotateCcw size={14} /> Retry failed ({c.retryableFailed})
            </button>
          )}
          {isAdmin && ["RUNNING", "SCHEDULED", "PAUSED"].includes(c.status) && (
            <button type="button" disabled={busy} onClick={() => void act(() => cancelCampaign(c.id), "Cancel the campaign? Messages not sent yet will not be sent.")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm text-red-600 hover:bg-red-50">
              <XCircle size={14} /> Cancel
            </button>
          )}
        </div>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {c.status === "PAUSED" && c.pausedReason && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Paused: {c.pausedReason}
          {c.pausedReason.toLowerCase().includes("wallet") && <> <Link to="/wallet" className="underline">Recharge the wallet</Link>, then click Resume.</>}
          {c.pausedReason.includes("131042") && <> Add a payment method in Meta Business Suite (Billing), then click Retry failed.</>}
        </div>
      )}
      {c.status === "SCHEDULED" && (
        <div className="rounded-lg border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-800">Scheduled for {when(c.scheduledAt)}.</div>
      )}

      {c.status !== "DRAFT" && (
        <div className={box}>
          <div className="mb-2 flex justify-between text-xs text-slate-500">
            <span>Progress</span>
            <span>{progress}% · started {when(c.startedAt)}{c.completedAt ? ` · finished ${when(c.completedAt)}` : ""}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {cards.map((k) => (
              <div key={k.label}>
                <div className="text-[11px] uppercase text-slate-500">{k.label}</div>
                <div className="text-lg font-semibold text-slate-900">{k.value}</div>
                {k.sub && <div className="text-[11px] text-slate-400">{k.sub}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {c.errors.length > 0 && (
        <div className={box}>
          <h2 className="mb-2 font-semibold text-slate-900">Why messages failed</h2>
          <ul className="space-y-1 text-sm">
            {c.errors.map((e) => (
              <li key={e.code} className="flex justify-between gap-3">
                <span className="text-slate-700"><span className="text-xs text-slate-400">{e.code}</span> {e.message}</span>
                <span className="font-medium">{e.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {c.status !== "DRAFT" && (
        <div className={box}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-slate-900">Recipients</h2>
            <select className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm" value={filter}
              onChange={(e) => { setFilter(e.target.value); setPage(0); }}>
              <option value="">All</option>
              {Object.keys(recipientStatusLabel).map((s) => <option key={s} value={s}>{recipientStatusLabel[s]} ({n(s)})</option>)}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Contact</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Sent</th>
                  <th className="py-2 pr-3">Delivered</th>
                  <th className="py-2 pr-3">Read</th>
                  <th className="py-2 pr-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3">{r.contactName && r.contactName !== r.phoneNumber ? r.contactName : ""} <span className="text-xs text-slate-500">+{r.phoneNumber}</span></td>
                    <td className="py-2 pr-3 text-xs">{recipientStatusLabel[r.status] ?? r.status}</td>
                    <td className="py-2 pr-3 text-xs text-slate-500">{when(r.sentAt)}</td>
                    <td className="py-2 pr-3 text-xs text-slate-500">{when(r.deliveredAt)}</td>
                    <td className="py-2 pr-3 text-xs text-slate-500">{when(r.readAt)}</td>
                    <td className="py-2 pr-3 text-xs text-red-600">{r.errorMessage ? `${r.errorCode ? r.errorCode + ": " : ""}${r.errorMessage}` : ""}</td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={6} className="py-3 text-xs text-slate-500">No recipients.</td></tr>}
              </tbody>
            </table>
          </div>
          {total > PAGE && (
            <div className="mt-3 flex items-center justify-end gap-2 text-sm">
              <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40">Previous</button>
              <span className="text-slate-500">Page {page + 1} of {Math.ceil(total / PAGE)}</span>
              <button type="button" disabled={(page + 1) * PAGE >= total} onClick={() => setPage(page + 1)} className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40">Next</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
