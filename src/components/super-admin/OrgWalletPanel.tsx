import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { apiMessage } from "../../api/superAdminApi";
import {
  META_CATEGORY_SUGGESTIONS,
  PRICE_MODE_LABELS,
  adjustOrgWallet,
  countryLabel,
  deleteRateOverride,
  getOrgWallet,
  modeSummary,
  money,
  saveRateOverride,
  typeBadge,
  updateOrgWalletSettings,
  type PriceMode,
  type WalletDetail,
} from "../../api/walletApi";

const box = "rounded-xl border border-slate-200 bg-white p-5";
const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";
const when = (v: string | null) => (v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "-");

/** Super admin: one organization's wallet, special prices and ledger. */
export default function OrgWalletPanel({ orgId }: { orgId: number }) {
  const [w, setW] = useState<WalletDetail | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const [adjAmount, setAdjAmount] = useState("");
  const [adjNote, setAdjNote] = useState("");
  const [threshold, setThreshold] = useState("");
  const [credit, setCredit] = useState("0");
  const [ov, setOv] = useState<{ countryPrefix: string; category: string; priceMode: PriceMode; value: string }>(
    { countryPrefix: "", category: "", priceMode: "MARKUP_PERCENT", value: "" }
  );

  const apply = (d: WalletDetail) => {
    setW(d);
    setThreshold(d.lowBalanceThreshold == null ? "" : String(d.lowBalanceThreshold));
    setCredit(String(d.creditLimit ?? 0));
  };

  const load = useCallback(async () => {
    try {
      apply(await getOrgWallet(orgId));
      setError("");
    } catch (e) {
      setError(apiMessage(e, "Could not load the wallet."));
    }
  }, [orgId]);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (action: () => Promise<void>, ok: string) => {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await action();
      setNotice(ok);
    } catch (e) {
      setError(apiMessage(e, "Action failed."));
    } finally {
      setBusy(false);
    }
  };

  if (!w) {
    return (
      <div className={box}>
        <h2 className="font-semibold text-slate-900">Wallet</h2>
        <p className="mt-2 text-sm text-slate-500">{error || "Loading..."}</p>
      </div>
    );
  }

  const cur = w.currency;

  return (
    <div className={`${box} space-y-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-900">Wallet</h2>
          <p className="text-xs text-slate-500">Prepaid balance used for billable WhatsApp messages.</p>
        </div>
        <div className="text-right">
          <div className={`text-2xl font-semibold ${w.balance < 0 ? "text-red-600" : "text-slate-900"}`}>{money(w.balance, cur)}</div>
          <div className="text-xs text-slate-500">
            This month: {money(w.monthSpent, cur)} / {w.monthMessages} messages
            {w.blocked ? <span className="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-red-700">Sending paused</span>
              : w.low ? <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-amber-700">Low</span> : null}
          </div>
        </div>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">{notice}</div>}

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Credit / debit */}
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-slate-800">Credit or debit</h3>
          <input className={input} type="number" step="0.01" placeholder="500 to add, -50 to deduct" value={adjAmount}
            onChange={(e) => setAdjAmount(e.target.value)} />
          <input className={input} placeholder="Reason (required), e.g. Welcome bonus / UPI received" value={adjNote}
            onChange={(e) => setAdjNote(e.target.value)} />
          <button type="button" disabled={busy}
            onClick={() => {
              const amount = Number(adjAmount);
              if (!amount) { setError("Enter an amount."); return; }
              if (!window.confirm(`${amount > 0 ? "Add" : "Deduct"} ${money(Math.abs(amount), cur)} ${amount > 0 ? "to" : "from"} this wallet?`)) return;
              void run(async () => {
                apply(await adjustOrgWallet(orgId, amount, adjNote));
                setAdjAmount("");
                setAdjNote("");
              }, "Wallet updated.");
            }}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
            Apply
          </button>
        </div>

        {/* Settings */}
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-slate-800">Settings</h3>
          <label className="block text-xs text-slate-600">Low balance alert below
            <input className={input} type="number" min={0} step="1" placeholder="e.g. 200 (empty = only at 0)" value={threshold}
              onChange={(e) => setThreshold(e.target.value)} />
          </label>
          <label className="block text-xs text-slate-600">Credit limit (how far below 0 sending is allowed)
            <input className={input} type="number" min={0} step="1" value={credit} onChange={(e) => setCredit(e.target.value)} />
          </label>
          <button type="button" disabled={busy}
            onClick={() => void run(async () => apply(await updateOrgWalletSettings(orgId, threshold === "" ? null : Number(threshold), Number(credit || 0))), "Settings saved.")}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-60">
            Save settings
          </button>
        </div>

        {/* Special prices */}
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-slate-800">Special prices for this organization</h3>
          {w.overrides.length === 0 ? (
            <p className="text-xs text-slate-500">None. The rate card prices apply. Add one to give this organization its own margin.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {w.overrides.map((o) => (
                <li key={o.id} className="flex items-center justify-between py-1.5">
                  <span>
                    {o.category} / {countryLabel(o.countryPrefix)}: <b>{money(o.sellPrice, cur)}</b>
                    <span className="ml-1 text-xs text-slate-500">({modeSummary(o.priceMode, o.markupValue, cur)})</span>
                  </span>
                  <button type="button" title="Remove" disabled={busy}
                    onClick={() => void run(async () => { await deleteRateOverride(orgId, o.id); await load(); }, "Special price removed.")}
                    className="rounded p-1 text-red-500 hover:bg-red-50">
                    <Trash2 size={13} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="grid grid-cols-2 gap-2">
            <input className={input} placeholder="Country code, e.g. 91" value={ov.countryPrefix} onChange={(e) => setOv({ ...ov, countryPrefix: e.target.value })} />
            <input className={input} list="org-meta-categories" placeholder="MARKETING" value={ov.category}
              onChange={(e) => setOv({ ...ov, category: e.target.value.toUpperCase() })} />
            <select className={input} value={ov.priceMode} onChange={(e) => setOv({ ...ov, priceMode: e.target.value as PriceMode })}>
              {(Object.keys(PRICE_MODE_LABELS) as PriceMode[]).map((m) => <option key={m} value={m}>{PRICE_MODE_LABELS[m]}</option>)}
            </select>
            <input className={input} type="number" min={0} step="0.0001"
              placeholder={ov.priceMode === "MARKUP_PERCENT" ? "Markup %" : ov.priceMode === "FIXED_MARGIN" ? "Margin" : "Price"}
              value={ov.value} onChange={(e) => setOv({ ...ov, value: e.target.value })} />
            <datalist id="org-meta-categories">
              {META_CATEGORY_SUGGESTIONS.map((c) => <option key={c} value={c} />)}
            </datalist>
          </div>
          <button type="button" disabled={busy}
            onClick={() => void run(async () => {
              const value = ov.value === "" ? undefined : Number(ov.value);
              await saveRateOverride(orgId, {
                countryPrefix: ov.countryPrefix,
                category: ov.category,
                priceMode: ov.priceMode,
                sellPrice: ov.priceMode === "FIXED" ? value : undefined,
                markupValue: ov.priceMode === "FIXED" ? undefined : value,
              });
              setOv({ countryPrefix: "", category: "", priceMode: "MARKUP_PERCENT", value: "" });
              await load();
            }, "Special price saved.")}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-60">
            Save special price
          </button>
        </div>
      </div>

      {/* Ledger */}
      <div>
        <h3 className="mb-2 text-sm font-medium text-slate-800">Last 100 transactions</h3>
        {w.transactions.length === 0 ? (
          <p className="text-sm text-slate-500">No transactions yet.</p>
        ) : (
          <div className="max-h-96 overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-white text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Details</th>
                  <th className="py-2 pr-3 text-right">Amount</th>
                  <th className="py-2 pr-3 text-right">Meta cost</th>
                  <th className="py-2 pr-3 text-right">Balance</th>
                </tr>
              </thead>
              <tbody>
                {w.transactions.map((t) => (
                  <tr key={t.id} className="border-t border-slate-100">
                    <td className="whitespace-nowrap py-2 pr-3 text-slate-600">{when(t.createdAt)}</td>
                    <td className="py-2 pr-3"><span className={`rounded border px-2 py-0.5 text-xs ${typeBadge(t.type)}`}>{t.type}</span></td>
                    <td className="py-2 pr-3 text-xs text-slate-600">
                      {t.type === "DEBIT"
                        ? `${t.category ?? ""} ${t.countryPrefix ? "(" + countryLabel(t.countryPrefix) + ")" : ""} ${t.recipient ? "+" + t.recipient : ""}${t.note ? " - " + t.note : ""}`
                        : `${t.note ?? ""}${t.razorpayPaymentId ? " (" + t.razorpayPaymentId + ")" : ""}`}
                    </td>
                    <td className={`whitespace-nowrap py-2 pr-3 text-right font-medium ${t.amount < 0 ? "" : "text-emerald-700"}`}>
                      {t.amount > 0 ? "+" : ""}{money(t.amount, cur)}
                    </td>
                    <td className="whitespace-nowrap py-2 pr-3 text-right text-slate-500">{t.metaCost == null ? "-" : money(t.metaCost, cur)}</td>
                    <td className="whitespace-nowrap py-2 pr-3 text-right text-slate-600">{money(t.balanceAfter, cur)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {w.rechargeOrders.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-medium text-slate-800">Online recharges</h3>
          <ul className="divide-y divide-slate-100 text-sm">
            {w.rechargeOrders.map((r) => (
              <li key={r.id} className="flex flex-wrap justify-between gap-2 py-1.5">
                <span>{when(r.createdAt)} - {money(r.amount, r.currency)}</span>
                <span className={`text-xs ${r.status === "PAID" ? "text-emerald-700" : "text-slate-500"}`}>
                  {r.status === "PAID" ? "Paid" : r.status === "CREATED" ? "Not completed" : r.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
