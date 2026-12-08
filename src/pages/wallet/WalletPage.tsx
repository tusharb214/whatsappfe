import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, RefreshCw, Wallet } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { apiMessage } from "../../api/superAdminApi";
import {
  countryLabel,
  createRechargeOrder,
  getWallet,
  getWalletRates,
  getWalletTransactions,
  money,
  openRazorpayCheckout,
  typeBadge,
  verifyRecharge,
  type OrgRate,
  type TransactionPage,
  type WalletSummary,
} from "../../api/walletApi";

const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";
const PAGE_SIZE = 25;

const fmtDate = (v: string | null) => (v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "-");

export default function WalletPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [wallet, setWallet] = useState<WalletSummary | null>(null);
  const [rates, setRates] = useState<OrgRate[]>([]);
  const [txns, setTxns] = useState<TransactionPage | null>(null);
  const [page, setPage] = useState(0);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async (p: number) => {
    try {
      const [w, r, t] = await Promise.all([getWallet(), getWalletRates(), getWalletTransactions(p, PAGE_SIZE)]);
      setWallet(w);
      setRates(r);
      setTxns(t);
      setError("");
    } catch (e) {
      setError(apiMessage(e, "Could not load the wallet."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(page);
  }, [load, page]);

  const recharge = async () => {
    setError("");
    setNotice("");
    const value = Number(amount);
    if (!wallet || !Number.isFinite(value) || value <= 0) {
      setError("Enter the amount to add.");
      return;
    }
    if (wallet.minRecharge != null && value < wallet.minRecharge) {
      setError(`Minimum recharge is ${money(wallet.minRecharge, wallet.currency, 0)}.`);
      return;
    }
    if (wallet.maxRecharge != null && value > wallet.maxRecharge) {
      setError(`Maximum recharge is ${money(wallet.maxRecharge, wallet.currency, 0)}.`);
      return;
    }
    setBusy(true);
    try {
      const order = await createRechargeOrder(Math.round(value * 100) / 100);
      const paid = await openRazorpayCheckout(order, { name: user?.name, email: user?.email });
      const updated = await verifyRecharge({
        razorpayOrderId: paid.razorpay_order_id,
        razorpayPaymentId: paid.razorpay_payment_id,
        razorpaySignature: paid.razorpay_signature,
      });
      setWallet(updated);
      setAmount("");
      setNotice(`${money(order.amount, order.currency)} added to your wallet.`);
      setPage(0);
      await load(0);
    } catch (e) {
      const msg = e instanceof Error && !("isAxiosError" in e) ? e.message : apiMessage(e, "Recharge failed.");
      setError(
        msg === "Payment window closed"
          ? "Payment was not completed."
          : `${msg} If money was deducted, it is added automatically within a few minutes.`
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-sm text-slate-500">Loading wallet...</div>;
  }

  const totalPages = txns ? Math.max(1, Math.ceil(txns.total / PAGE_SIZE)) : 1;
  const cur = wallet?.currency ?? "INR";

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Wallet</h1>
          <p className="text-sm text-slate-500">
            Template and campaign messages are paid from this balance when WhatsApp delivers them. Replies inside the 24-hour chat window are free.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load(page)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

      {wallet && (wallet.blocked || wallet.low) && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>
            {wallet.blocked
              ? "Your balance is used up. Template and campaign messages are paused until you recharge. Chat replies keep working."
              : "Your balance is low. Recharge soon so campaigns are not paused."}
          </span>
        </div>
      )}

      {wallet && (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Wallet size={16} /> Balance
            </div>
            <div className={`mt-2 text-3xl font-semibold ${wallet.balance < 0 ? "text-red-600" : "text-slate-900"}`}>
              {money(wallet.balance, cur)}
            </div>
            {wallet.updatedAt && <div className="mt-1 text-xs text-slate-400">Updated {fmtDate(wallet.updatedAt)}</div>}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-sm text-slate-500">Spent this month</div>
            <div className="mt-2 text-3xl font-semibold text-slate-900">{money(wallet.monthSpent, cur)}</div>
            <div className="mt-1 text-xs text-slate-400">{wallet.monthMessages} paid messages</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-sm text-slate-500">Add money</div>
            {!wallet.rechargeEnabled ? (
              <p className="mt-2 text-sm text-slate-600">Online recharge is not available yet. Contact SiteGenius support to add balance.</p>
            ) : !isAdmin ? (
              <p className="mt-2 text-sm text-slate-600">Ask your organization admin to recharge.</p>
            ) : (
              <div className="mt-2 space-y-2">
                <div className="flex gap-2">
                  <input
                    className={input}
                    type="number"
                    min={wallet.minRecharge ?? 1}
                    step="1"
                    placeholder={wallet.minRecharge != null ? `Min ${wallet.minRecharge}` : "Amount"}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void recharge()}
                    className="shrink-0 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {busy ? "Processing..." : "Recharge"}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[500, 1000, 2000, 5000]
                    .filter((v) => (wallet.minRecharge == null || v >= wallet.minRecharge) && (wallet.maxRecharge == null || v <= wallet.maxRecharge))
                    .map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setAmount(String(v))}
                      className="rounded-full border border-slate-300 px-3 py-1 text-xs text-slate-700 hover:bg-slate-50"
                    >
                      {money(v, cur, 0)}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-400">Paid securely with Razorpay (UPI, cards, net banking).</p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-1 font-semibold text-slate-900">Price per delivered message</h2>
        <p className="mb-3 text-xs text-slate-500">Charged only when WhatsApp delivers the message. Failed messages are not charged.</p>
        {rates.length === 0 ? (
          <p className="text-sm text-slate-500">Prices have not been set yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Message type</th>
                  <th className="py-2 pr-4">Country</th>
                  <th className="py-2 pr-4">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rates.map((r) => (
                  <tr key={`${r.countryPrefix}-${r.category}`}>
                    <td className="py-2 pr-4 capitalize">{r.category.toLowerCase().replace(/_/g, " ")}</td>
                    <td className="py-2 pr-4">{countryLabel(r.countryPrefix)}</td>
                    <td className="py-2 pr-4 font-medium">
                      {money(r.price, r.currency)}
                      {r.special && <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-xs text-emerald-700">Your price</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-semibold text-slate-900">History</h2>
        {!txns || txns.items.length === 0 ? (
          <p className="text-sm text-slate-500">No transactions yet.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Details</th>
                    <th className="py-2 pr-4 text-right">Amount</th>
                    <th className="py-2 pr-4 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {txns.items.map((t) => (
                    <tr key={t.id}>
                      <td className="whitespace-nowrap py-2 pr-4 text-slate-600">{fmtDate(t.createdAt)}</td>
                      <td className="py-2 pr-4">
                        <span className={`rounded border px-2 py-0.5 text-xs ${typeBadge(t.type)}`}>
                          {t.type === "DEBIT" ? "Message" : t.type === "RECHARGE" ? "Recharge" : "Adjustment"}
                        </span>
                      </td>
                      <td className="py-2 pr-4 text-slate-600">
                        {t.type === "DEBIT"
                          ? `${(t.category ?? "").toLowerCase().replace(/_/g, " ")}${t.recipient ? " to +" + t.recipient : ""}`
                          : t.note ?? ""}
                      </td>
                      <td className={`whitespace-nowrap py-2 pr-4 text-right font-medium ${t.amount < 0 ? "text-slate-900" : "text-emerald-700"}`}>
                        {t.amount > 0 ? "+" : ""}
                        {money(t.amount, cur)}
                      </td>
                      <td className="whitespace-nowrap py-2 pr-4 text-right text-slate-600">{money(t.balanceAfter, cur)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="mt-3 flex items-center justify-end gap-2 text-sm">
                <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}
                  className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40">Previous</button>
                <span className="text-slate-500">Page {page + 1} of {totalPages}</span>
                <button type="button" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}
                  className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40">Next</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
