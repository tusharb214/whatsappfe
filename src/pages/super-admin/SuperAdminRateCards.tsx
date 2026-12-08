import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { apiMessage } from "../../api/superAdminApi";
import {
  META_CATEGORY_SUGGESTIONS,
  countryLabel,
  createRateCard,
  deleteRateCard,
  getRateCards,
  money,
  updateRateCard,
  type RateCard,
} from "../../api/walletApi";

interface Form {
  countryPrefix: string;
  category: string;
  metaCost: string;
  sellPrice: string;
  currency: string;
  active: boolean;
  notes: string;
}

const empty: Form = { countryPrefix: "", category: "", metaCost: "", sellPrice: "", currency: "INR", active: true, notes: "" };
const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";

export default function SuperAdminRateCards() {
  const [items, setItems] = useState<RateCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState<Form>(empty);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await getRateCards());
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
      sellPrice: String(r.sellPrice),
      currency: r.currency,
      active: r.active,
      notes: r.notes ?? "",
    });
    setShowForm(true);
  };

  const save = () =>
    run(async () => {
      const body = {
        countryPrefix: form.countryPrefix.trim(),
        category: form.category.trim(),
        metaCost: Number(form.metaCost || 0),
        sellPrice: Number(form.sellPrice || 0),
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

  const margin = Number(form.sellPrice || 0) - Number(form.metaCost || 0);

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Rate card</h1>
          <p className="text-sm text-slate-500">
            Price per delivered message, by country code and Meta category. <b>Meta cost</b> is what Meta charges you;
            <b> your price</b> is deducted from the organization's wallet. Until Meta bills you through a credit line, set your price to your fee only.
          </p>
        </div>
        <button
          type="button"
          onClick={() => { setShowForm(!showForm); setEditingId(null); setForm(empty); }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
        >
          <Plus size={14} /> Add price
        </button>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

      {showForm && (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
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
            <label className="text-xs text-slate-600">Meta cost per message
              <input className={input} type="number" min={0} step="0.0001" value={form.metaCost}
                onChange={(e) => setForm({ ...form, metaCost: e.target.value })} />
            </label>
            <label className="text-xs text-slate-600">Your price per message
              <input className={input} type="number" min={0} step="0.0001" value={form.sellPrice}
                onChange={(e) => setForm({ ...form, sellPrice: e.target.value })} />
            </label>
            <div className="text-xs text-slate-600">Your margin per message
              <div className={`mt-1 rounded-lg border px-3 py-2 text-sm font-medium ${margin < 0 ? "border-red-200 bg-red-50 text-red-700" : "border-slate-200 bg-slate-50 text-slate-800"}`}>
                {money(margin, form.currency || "INR", 2)}
              </div>
            </div>
            <label className="text-xs text-slate-600 sm:col-span-3">Notes
              <input className={input} placeholder="e.g. Meta rate from 1 Jan" value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </label>
          </div>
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
                <th className="px-4 py-3 text-right">Your price</th>
                <th className="px-4 py-3 text-right">Margin</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Notes</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{r.category}</td>
                  <td className="px-4 py-3">{countryLabel(r.countryPrefix)}</td>
                  <td className="px-4 py-3 text-right">{money(r.metaCost, r.currency)}</td>
                  <td className="px-4 py-3 text-right">{money(r.sellPrice, r.currency)}</td>
                  <td className={`px-4 py-3 text-right ${r.margin < 0 ? "text-red-600" : "text-emerald-700"}`}>{money(r.margin, r.currency)}</td>
                  <td className="px-4 py-3 text-xs">{r.active ? "Active" : "Inactive"}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{r.notes ?? ""}</td>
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
    </div>
  );
}
