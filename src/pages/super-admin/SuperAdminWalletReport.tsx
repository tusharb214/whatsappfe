import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiMessage } from "../../api/superAdminApi";
import { getWalletReport, money, type WalletReport } from "../../api/walletApi";

const input = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";

export default function SuperAdminWalletReport() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [report, setReport] = useState<WalletReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (f?: string, t?: string) => {
    setLoading(true);
    try {
      const r = await getWalletReport(f, t);
      setReport(r);
      setFrom(r.from);
      setTo(r.to);
      setError("");
    } catch (e) {
      setError(apiMessage(e, "Could not load the report."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const cur = report?.currency ?? "INR";
  const cards = report
    ? [
        { label: "Charged to organizations", value: money(report.totals.charged, cur) },
        { label: "Meta cost (actual, from Meta billing)", value: money(report.totals.actualMetaCost, cur) },
        { label: "Your profit (charged - actual Meta cost)", value: money(report.totals.actualProfit, cur), strong: true },
        { label: "Meta cost (rate card estimate)", value: money(report.totals.metaCost, cur) },
        { label: "Recharges received", value: money(report.totals.recharged, cur) },
        { label: "Paid messages", value: String(report.totals.messages) },
        { label: "Balance held in wallets", value: money(report.totals.walletBalances, cur) },
      ]
    : [];

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Wallet report</h1>
          <p className="text-sm text-slate-500">What you charged, what Meta costs you, and your profit, per organization.</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-slate-600">From<br />
            <input type="date" className={input} value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="text-xs text-slate-600">To<br />
            <input type="date" className={input} value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <button type="button" onClick={() => void load(from, to)}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700">
            Show
          </button>
        </div>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {loading && !report ? (
        <p className="text-sm text-slate-500">Loading...</p>
      ) : report && (
        <>
          {report.totals.unpricedMessages > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {report.totals.unpricedMessages} billable messages had no matching price in the{" "}
              <Link to="/super-admin/rate-cards" className="underline">rate card</Link>, so they were recorded at {money(0, cur)} and their Meta cost is missing from this report.
            </div>
          )}

          <div className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs text-slate-600">
            {report.metaCostLastSyncAt
              ? <>Actual Meta cost last synced {new Date(report.metaCostLastSyncAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}. {report.metaCostLastSyncResult}</>
              : <>Actual Meta cost has not been synced yet (Rate card, Sync Meta cost now).</>}
            {" "}Until Meta bills you through a credit line, the actual Meta cost is paid by each organization's own card, not by you.
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((c) => (
              <div key={c.label} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">{c.label}</div>
                <div className={`mt-1 text-2xl font-semibold ${c.strong ? "text-emerald-700" : "text-slate-900"}`}>{c.value}</div>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3 text-right">Balance</th>
                  <th className="px-4 py-3 text-right">Recharged</th>
                  <th className="px-4 py-3 text-right">Adjusted</th>
                  <th className="px-4 py-3 text-right">Messages</th>
                  <th className="px-4 py-3 text-right">Charged</th>
                  <th className="px-4 py-3 text-right">Meta cost (actual)</th>
                  <th className="px-4 py-3 text-right">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.organizations.map((o) => (
                  <tr key={o.organizationId}>
                    <td className="px-4 py-3">
                      <Link to={`/super-admin/organizations/${o.organizationId}`} className="font-medium text-slate-900 hover:underline">
                        {o.organizationName}
                      </Link>
                    </td>
                    <td className={`px-4 py-3 text-right ${o.balance < 0 ? "text-red-600" : ""}`}>{money(o.balance, cur)}</td>
                    <td className="px-4 py-3 text-right">{money(o.recharged, cur)}</td>
                    <td className="px-4 py-3 text-right">{money(o.adjusted, cur)}</td>
                    <td className="px-4 py-3 text-right">
                      {o.messages}
                      {o.unpricedMessages > 0 && <span className="ml-1 text-xs text-amber-600">({o.unpricedMessages} unpriced)</span>}
                    </td>
                    <td className="px-4 py-3 text-right">{money(o.charged, cur)}</td>
                    <td className="px-4 py-3 text-right">
                      {money(o.actualMetaCost, cur)}
                      <div className="text-[11px] text-slate-400">est. {money(o.metaCost, cur)}</div>
                    </td>
                    <td className={`px-4 py-3 text-right font-medium ${o.actualProfit < 0 ? "text-red-600" : "text-emerald-700"}`}>{money(o.actualProfit, cur)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {report.categories.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Messages</th>
                    <th className="px-4 py-3 text-right">Charged</th>
                    <th className="px-4 py-3 text-right">Meta cost (actual)</th>
                    <th className="px-4 py-3 text-right">Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.categories.map((c) => (
                    <tr key={c.category}>
                      <td className="px-4 py-3 font-medium">{c.category}</td>
                      <td className="px-4 py-3 text-right">{c.messages}</td>
                      <td className="px-4 py-3 text-right">{money(c.charged, cur)}</td>
                      <td className="px-4 py-3 text-right">{money(c.actualMetaCost, cur)}</td>
                      <td className="px-4 py-3 text-right font-medium">{money(c.actualProfit, cur)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
