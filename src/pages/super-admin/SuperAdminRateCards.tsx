import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { apiMessage } from "../../api/superAdminApi";
import {
  META_CATEGORY_SUGGESTIONS,
  PRICE_MODE_LABELS,
  computePrice,
  countryLabel,
  createRateCard,
  deleteRateCard,
  getMetaCostStatus,
  getRateCards,
  modeSummary,
  money,
  syncMetaCost,
  updateRateCard,
  type MetaCostStatus,
  type PriceMode,
  type RateCard,
} from "../../api/walletApi";

interface Form {
  countryPrefix: string;
  category: string;
  metaCost: string;
  metaCostAuto: boolean;
  priceMode: PriceMode;
  markupValue: string;
  fixedPrice: string;
  currency: string;
  active: boolean;
  notes: string;
}

const empty: Form = {
  countryPrefix: "",
  category: "",
  metaCost: "",
  metaCostAuto: true,
  priceMode: "MARKUP_PERCENT",
  markupValue: "",
  fixedPrice: "",
  currency: "INR",
  active: true,
  notes: "",
};
const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";
const when = (v: string | null) => (v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : null);

export default function SuperAdminRateCards() {
  const [items, setItems] = useState<RateCard[]>([]);
  const [status, setStatus] = useState<MetaCostStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState<Form>(empty);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [cards, st] = await Promise.all([getRateCards(), getMetaCostStatus()]);
      setItems(cards);
      setStatus(st);
      setError("");
    } catch (e) {
      setError(apiMessage(e, "Could not load the rate card."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (action: () => Promise<unknown>, ok: string) => {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await action();
      setNotice(ok);
      await load();
    } catch (e) {
      setError(apiMessage(e, "Action failed."));
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (r: RateCard) => {
    setEditingId(r.id);
    setForm({
      countryPrefix: r.countryPrefix,
      category: r.category,
      metaCost: String(r.metaCost),
      metaCostAuto: r.metaCostAuto,
      priceMode: r.priceMode,
      markupValue: r.markupValue == null ? "" : String(r.markupValue),
      fixedPrice: String(r.fixedPrice),
      currency: r.currency,
      active: r.active,
      notes: r.notes ?? "",
    });
    setShowForm(true);
  };

  const startFromUsage = (prefix: string, category: string, metaCost: number | null, currency: string | null) => {
    setEditingId(null);
    setForm({ ...empty, countryPrefix: prefix, category, metaCost: metaCost == null ? "" : String(metaCost), currency: currency ?? "INR" });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = () =>
    run(async () => {
      const body = {
        countryPrefix: form.countryPrefix.trim(),
        category: form.category.trim(),
        metaCost: Number(form.metaCost || 0),
        metaCostAuto: form.metaCostAuto,
        priceMode: form.priceMode,
        markupValue: form.priceMode === "FIXED" ? undefined : form.markupValue === "" ? undefined : Number(form.markupValue),
        sellPrice: form.priceMode === "FIXED" ? (form.fixedPrice === "" ? undefined : Number(form.fixedPrice)) : undefined,
        currency: form.currency.trim() || "INR",
        active: form.active,
        notes: form.notes.trim() || undefined,
      };
      if (editingId) await updateRateCard(editingId, body);
      else await createRateCard(body);
      setShowForm(false);
      setEditingId(null);
      setForm(empty);
    }, editingId ? "Price updated." : "Price added.");

  const runSync = async () => {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const r = await syncMetaCost();
      if (r.ok) setNotice(r.message);
      else setError(r.message);
      await load();
    } catch (e) {
      setError(apiMessage(e, "Sync failed."));
    } finally {
      setBusy(false);
    }
  };

  const preview = computePrice(form.priceMode, Number(form.markupValue || 0), Number(form.fixedPrice || 0), Number(form.metaCost || 0));
  const previewMargin = preview - Number(form.metaCost || 0);
  const cur = form.currency || "INR";
  const autoLocked = form.metaCostAuto && form.countryPrefix.trim() !== "*";
  const starCategories = new Set(items.filter((i) => i.countryPrefix === "*" && i.active).map((i) => i.category));

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Rate card</h1>
          <p className="text-sm text-slate-500">
            <b>Meta cost</b> is synced from what Meta actually billed. <b>You decide the margin</b> per row: a markup %, a fixed margin, or a fixed price.
            The result is deducted from the organization's wallet per delivered message.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" disabled={busy} onClick={() => void runSync()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-60">
            <RefreshCw size={14} className={busy ? "animate-spin" : ""} /> Sync Meta cost now
          </button>
          <button type="button" onClick={() => { setShowForm(!showForm); setEditingId(null); setForm(empty); }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700">
            <Plus size={14} /> Add price
          </button>
        </div>
      </div>

      {status && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          {status.lastSyncAt ? (
            <>Last Meta sync: <b>{when(status.lastSyncAt)}</b> ({status.lastSyncResult}). Meta cost = average of the last {status.windowDays} days. Syncs automatically every night.</>
          ) : (
            <>Meta cost has not been synced yet. Click <b>Sync Meta cost now</b>; it also runs automatically every night.</>
          )}
        </div>
      )}

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

      {showForm && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">{editingId ? "Edit price" : "Add price"}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-xs text-slate-600">Country code (91 = India, * = all other countries)
              <input className={input} placeholder="91" value={form.countryPrefix}
                onChange={(e) => setForm({ ...form, countryPrefix: e.target.value })} />
            </label>
            <label className="text-xs text-slate-600">Meta category
              <input className={input} list="meta-categories" placeholder="MARKETING" value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value.toUpperCase() })} />
              <datalist id="meta-categories">
                {META_CATEGORY_SUGGESTIONS.map((c) => <option key={c} value={c} />)}
              </datalist>
            </label>
            <label className="text-xs text-slate-600">Currency
              <input className={input} maxLength={3} value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} />
            </label>
          </div>

          <div className="rounded-lg border border-slate-200 p-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs text-slate-600">Meta cost per message
                <input className={`${input} ${autoLocked ? "bg-slate-50" : ""}`} type="number" min={0} step="0.0001"
                  placeholder={autoLocked ? "Filled by Meta sync" : "0.0000"}
                  value={form.metaCost} readOnly={autoLocked && !!editingId}
                  onChange={(e) => setForm({ ...form, metaCost: e.target.value })} />
              </label>
              <label className="col-span-2 flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
                <input type="checkbox" checked={form.metaCostAuto} disabled={form.countryPrefix.trim() === "*"}
                  onChange={(e) => setForm({ ...form, metaCostAuto: e.target.checked })} />
                {form.countryPrefix.trim() === "*"
                  ? "\"All other countries\" cannot be synced (Meta reports per country); enter it manually."
                  : "Update automatically from Meta's billing (recommended). Untick to type it yourself."}
              </label>
            </div>
          </div>

          <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3">
            <div className="mb-2 text-sm font-medium text-slate-800">Your margin</div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs text-slate-600">How to price
                <select className={input} value={form.priceMode}
                  onChange={(e) => setForm({ ...form, priceMode: e.target.value as PriceMode })}>
                  {(Object.keys(PRICE_MODE_LABELS) as PriceMode[]).map((m) => <option key={m} value={m}>{PRICE_MODE_LABELS[m]}</option>)}
                </select>
              </label>
              {form.priceMode === "FIXED" ? (
                <label className="text-xs text-slate-600">Your price per message
                  <input className={input} type="number" min={0} step="0.0001" value={form.fixedPrice}
                    onChange={(e) => setForm({ ...form, fixedPrice: e.target.value })} />
                </label>
              ) : (
                <label className="text-xs text-slate-600">{form.priceMode === "MARKUP_PERCENT" ? "Markup %" : `Margin per message (${cur})`}
                  <input className={input} type="number" min={0} step={form.priceMode === "MARKUP_PERCENT" ? "0.1" : "0.0001"}
                    placeholder={form.priceMode === "MARKUP_PERCENT" ? "e.g. 20" : "e.g. 0.15"}
                    value={form.markupValue} onChange={(e) => setForm({ ...form, markupValue: e.target.value })} />
                </label>
              )}
              <div className="text-xs text-slate-600">Organizations pay now
                <div className={`mt-1 rounded-lg border px-3 py-2 text-sm font-medium ${previewMargin < 0 ? "border-red-200 bg-red-50 text-red-700" : "border-slate-200 bg-white text-slate-800"}`}>
                  {money(preview, cur)} <span className="font-normal text-slate-500">(margin {money(previewMargin, cur)})</span>
                </div>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              {form.priceMode === "FIXED"
                ? "Stays the same when Meta's cost changes. A warning shows if it falls below Meta cost."
                : "Follows Meta's cost automatically after every sync, so your margin is kept."}
            </p>
          </div>

          <label className="block text-xs text-slate-600">Notes
            <input className={input} placeholder="Optional" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
            Active (inactive prices are not charged)
          </label>
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => void save()}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
              Save
            </button>
            <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <p className="p-5 text-sm text-slate-500">Loading...</p>
        ) : items.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">
            No prices yet. Until you add one, billable messages are recorded at {money(0)} so you can still see the usage.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Country</th>
                <th className="px-4 py-3 text-right">Meta cost</th>
                <th className="px-4 py-3">Your margin</th>
                <th className="px-4 py-3 text-right">Price now</th>
                <th className="px-4 py-3 text-right">Margin</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{r.category}</td>
                  <td className="px-4 py-3">{countryLabel(r.countryPrefix)}</td>
                  <td className="px-4 py-3 text-right">
                    {money(r.metaCost, r.currency)}
                    <div className="text-[11px] text-slate-400">
                      {r.metaCostAuto && r.countryPrefix !== "*"
                        ? r.metaCostSyncedAt ? `Auto, ${when(r.metaCostSyncedAt)} (${r.metaCostSampleVolume} msgs)` : "Auto, waiting for Meta data"
                        : "Manual"}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">{modeSummary(r.priceMode, r.markupValue, r.currency)}</td>
                  <td className="px-4 py-3 text-right font-medium">{money(r.sellPrice, r.currency)}</td>
                  <td className={`px-4 py-3 text-right ${r.margin < 0 ? "font-medium text-red-600" : "text-emerald-700"}`}>
                    {money(r.margin, r.currency)}
                    {r.margin < 0 && <div className="text-[11px]">Below Meta cost</div>}
                  </td>
                  <td className="px-4 py-3 text-xs">{r.active ? "Active" : "Inactive"}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button type="button" title="Edit" onClick={() => startEdit(r)} className="text-slate-500 hover:text-slate-900">
                        <Pencil size={15} />
                      </button>
                      <button type="button" title="Delete" disabled={busy}
                        onClick={() => {
                          if (window.confirm(`Delete the ${r.category} price for ${countryLabel(r.countryPrefix)}?`)) {
                            void run(() => deleteRateCard(r.id), "Price deleted.");
                          }
                        }}
                        className="text-slate-500 hover:text-red-600">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {status && status.unpriced.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="mb-1 font-semibold text-amber-900">Meta billed these, but they have no row of their own</h2>
          <p className="mb-3 text-xs text-amber-800">Last {status.windowDays} days. Click Add to price them with Meta's real cost filled in.</p>
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-amber-800">
              <tr>
                <th className="py-2 pr-4">Category</th>
                <th className="py-2 pr-4">Country</th>
                <th className="py-2 pr-4 text-right">Messages</th>
                <th className="py-2 pr-4 text-right">Meta cost / message</th>
                <th className="py-2 pr-4">Charged now</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {status.unpriced.map((u) => (
                <tr key={`${u.countryPrefix}-${u.category}`} className="border-t border-amber-200">
                  <td className="py-2 pr-4">{u.category}</td>
                  <td className="py-2 pr-4">{countryLabel(u.countryPrefix)}</td>
                  <td className="py-2 pr-4 text-right">{u.volume}</td>
                  <td className="py-2 pr-4 text-right">{money(u.metaCostPerMessage, u.currency ?? "INR")}</td>
                  <td className="py-2 pr-4 text-xs">{starCategories.has(u.category) ? "At the \"All other countries\" price" : "Not charged (no price)"}</td>
                  <td className="py-2 text-right">
                    <button type="button" onClick={() => startFromUsage(u.countryPrefix, u.category, u.metaCostPerMessage, u.currency)}
                      className="rounded border border-amber-300 bg-white px-2 py-1 text-xs text-amber-900 hover:bg-amber-100">
                      Add
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
