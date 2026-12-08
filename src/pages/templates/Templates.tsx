import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, RefreshCw, Search } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { apiMessage } from "../../api/superAdminApi";
import { component, getTemplates, statusBadgeClass, syncTemplates, type WhatsAppTemplate } from "../../api/templateApi";

const input = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";
const when = (v: string | null) => (v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "-");

export default function Templates() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const [items, setItems] = useState<WhatsAppTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");

  const load = useCallback(async () => {
    try {
      setItems(await getTemplates());
      setError("");
    } catch (e) {
      setError(apiMessage(e, "Could not load templates."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const sync = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const r = await syncTemplates();
      setNotice(r.message);
      await load();
    } catch (e) {
      setError(apiMessage(e, "Sync failed."));
    } finally {
      setBusy(false);
    }
  };

  const filtered = useMemo(
    () =>
      items.filter(
        (t) =>
          (!status || t.status === status) &&
          (!category || t.category === category) &&
          (!search || t.name.toLowerCase().includes(search.toLowerCase()) || (component(t, "BODY")?.text ?? "").toLowerCase().includes(search.toLowerCase()))
      ),
    [items, status, category, search]
  );

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    items.forEach((t) => (c[t.status] = (c[t.status] ?? 0) + 1));
    return c;
  }, [items]);

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Templates</h1>
          <p className="text-sm text-slate-500">
            Message templates approved by Meta. Campaigns and messages outside the 24-hour chat window must use an approved template.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" disabled={busy} onClick={() => void sync()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-60">
            <RefreshCw size={14} className={busy ? "animate-spin" : ""} /> Sync from Meta
          </button>
          {isAdmin && (
            <Link to="/templates/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700">
              <Plus size={14} /> New template
            </Link>
          )}
        </div>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

      <div className="flex flex-wrap gap-2 text-xs">
        {["APPROVED", "PENDING", "REJECTED", "PAUSED"].map((s) => (
          <button key={s} type="button" onClick={() => setStatus(status === s ? "" : s)}
            className={`rounded-full border px-3 py-1 ${status === s ? "ring-2 ring-emerald-300" : ""} ${statusBadgeClass(s)}`}>
            {s.charAt(0) + s.slice(1).toLowerCase()} {counts[s] ?? 0}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className={`${input} pl-8`} placeholder="Search name or text" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className={input} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          <option value="MARKETING">Marketing</option>
          <option value="UTILITY">Utility</option>
          <option value="AUTHENTICATION">Authentication</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <p className="p-5 text-sm text-slate-500">Loading...</p>
        ) : filtered.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">
            {items.length === 0 ? "No templates yet. Click Sync from Meta to import existing ones, or create a new template." : "No templates match the filters."}
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Language</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Message</th>
                <th className="px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link to={`/templates/${t.id}`} className="font-medium text-slate-900 hover:underline">{t.name}</Link>
                    {t.hasMarketingOptOut && <div className="text-[11px] text-slate-400">Has opt-out button</div>}
                  </td>
                  <td className="px-4 py-3 text-xs">{t.category}</td>
                  <td className="px-4 py-3 text-xs">{t.language}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded border px-2 py-0.5 text-xs ${statusBadgeClass(t.status)}`}>{t.status}</span>
                    {t.rejectedReason && <div className="mt-1 text-[11px] text-red-600">{t.rejectedReason}</div>}
                  </td>
                  <td className="max-w-md px-4 py-3 text-xs text-slate-600">
                    <div className="line-clamp-2">{component(t, "BODY")?.text ?? ""}</div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{when(t.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
