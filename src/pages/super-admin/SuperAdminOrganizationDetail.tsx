import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Trash2 } from "lucide-react";
import OrgWalletPanel from "../../components/super-admin/OrgWalletPanel";
import {
    addPayment,
    apiMessage,
    deletePayment,
    getOrganization,
    paymentBadge,
    paymentLabel,
    saveSubscription,
    setOrganizationFeature,
    setOrganizationStatus,
    setUserStatus,
    statusBadge,
    type OrgDetail,
} from "../../api/superAdminApi";

const when = (v: string | null) => (v ? new Date(v).toLocaleString("en-IN") : "-");
const day = (v: string | null | undefined) => (v ? new Date(`${v}T00:00:00`).toLocaleDateString("en-IN") : "-");
const money = (amount: number | null | undefined, currency?: string | null) =>
    amount == null ? "-" : `${!currency || currency === "INR" ? "Rs" : currency} ${Number(amount).toLocaleString("en-IN")}`;
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

const input = "h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-emerald-500";
const box = "rounded-xl border border-slate-200 bg-white p-5";

export default function SuperAdminOrganizationDetail() {
    const { id } = useParams();
    const orgId = Number(id);

    const [org, setOrg] = useState<OrgDetail | null>(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);

    const [sub, setSub] = useState({ planName: "", amount: "", currency: "INR", billingCycle: "", startDate: "", nextDueDate: "", notes: "" });
    const [pay, setPay] = useState({ amount: "", paidOn: today(), method: "UPI", reference: "", periodFrom: "", periodTo: "", notes: "", moveNextDueDate: true });

    const apply = (d: OrgDetail) => {
        setOrg(d);
        const s = d.subscription;
        setSub({
            planName: s.planName ?? "",
            amount: s.amount != null ? String(s.amount) : "",
            currency: s.currency ?? "INR",
            billingCycle: s.billingCycle ?? "",
            startDate: s.startDate ?? "",
            nextDueDate: s.nextDueDate ?? "",
            notes: s.notes ?? "",
        });
    };

    const load = useCallback(async () => {
        try {
            apply(await getOrganization(orgId));
            setError("");
        } catch (e) {
            setError(apiMessage(e, "Could not load organization."));
        }
    }, [orgId]);

    useEffect(() => {
        if (!Number.isNaN(orgId)) void load();
    }, [orgId, load]);

    const run = async (action: () => Promise<void>, ok?: string) => {
        setError("");
        setNotice("");
        setBusy(true);
        try {
            await action();
            if (ok) setNotice(ok);
        } catch (e) {
            setError(apiMessage(e, "Action failed."));
        } finally {
            setBusy(false);
        }
    };

    if (!org) {
        return <div className="p-6 text-sm text-slate-500">{error || "Loading..."}</div>;
    }

    const suspended = org.status === "SUSPENDED";

    return (
        <div className="space-y-5 p-4 sm:p-6">
            <Link to="/super-admin/organizations" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:underline">
                <ArrowLeft size={14} /> All organizations
            </Link>

            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-xl font-semibold text-slate-900">{org.name}</h1>
                    <p className="text-sm text-slate-500">{org.email} · created {when(org.createdAt)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusBadge(org.status)}`}>{org.status}</span>
                    {org.status !== "APPROVED" && (
                        <button type="button" disabled={busy}
                            onClick={() => void run(async () => apply(await setOrganizationStatus(orgId, "APPROVED")), "Organization approved / activated.")}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50">
                            {suspended ? "Activate service" : "Approve"}
                        </button>
                    )}
                    {!suspended && (
                        <button type="button" disabled={busy}
                            onClick={() => {
                                if (window.confirm(`Stop service for ${org.name}? Their users are logged out and WhatsApp automation stops. Data is kept.`)) {
                                    void run(async () => apply(await setOrganizationStatus(orgId, "SUSPENDED")), "Service stopped.");
                                }
                            }}
                            className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50">
                            Stop service
                        </button>
                    )}
                </div>
            </div>

            {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

            {/* Usage */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {[
                    ["Contacts", org.usage.contacts],
                    ["Conversations", org.usage.conversations],
                    ["Messages (30 days)", org.usage.messagesLast30Days],
                    ["Orders (30 days)", org.usage.ordersLast30Days],
                    ["Orders total", org.usage.ordersTotal],
                ].map(([label, value]) => (
                    <div key={String(label)} className="rounded-xl border border-slate-200 bg-white p-3">
                        <p className="text-[11px] text-slate-500">{label}</p>
                        <p className="text-lg font-semibold text-slate-900">{value}</p>
                    </div>
                ))}
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
                {/* Features */}
                <div className={box}>
                    <h2 className="mb-1 font-semibold text-slate-900">Features</h2>
                    <p className="mb-3 text-xs text-slate-500">
                        Turn features on or off for this organization. Features are defined on the <Link to="/super-admin/features" className="underline">Features</Link> page.
                    </p>
                    {org.features.length === 0 ? (
                        <p className="text-sm text-slate-500">No features defined yet, so nothing is restricted.</p>
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {org.features.map((f) => (
                                <li key={f.featureId} className="flex items-center justify-between gap-3 py-2.5">
                                    <div>
                                        <p className="text-sm font-medium text-slate-900">
                                            {f.name} {!f.active && <span className="text-[10px] text-slate-400">(inactive)</span>}
                                        </p>
                                        <p className="text-[11px] text-slate-500">
                                            {f.code} · {f.source === "DEFAULT" ? "using default" : `set ${when(f.updatedAt)}`}
                                        </p>
                                    </div>
                                    <button type="button" disabled={busy}
                                        onClick={() => void run(async () => {
                                            const features = await setOrganizationFeature(orgId, f.featureId, !f.enabled);
                                            setOrg({ ...org, features });
                                        }, `${f.name} turned ${f.enabled ? "off" : "on"}.`)}
                                        className={`relative h-6 w-11 rounded-full transition ${f.enabled ? "bg-emerald-500" : "bg-slate-300"} disabled:opacity-50`}
                                        aria-label={`${f.name} ${f.enabled ? "on" : "off"}`}>
                                        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${f.enabled ? "left-[22px]" : "left-0.5"}`} />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {/* Users */}
                <div className={box}>
                    <h2 className="mb-3 font-semibold text-slate-900">Users</h2>
                    {org.users.length === 0 ? (
                        <p className="text-sm text-slate-500">No users.</p>
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {org.users.map((u) => (
                                <li key={u.id} className="flex items-center justify-between gap-3 py-2.5">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-slate-900">{u.name} <span className="text-[11px] text-slate-500">· {u.role}</span></p>
                                        <p className="truncate text-[11px] text-slate-500">{u.email} · last login {when(u.lastLoginAt)}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusBadge(u.status)}`}>{u.status}</span>
                                        <button type="button" disabled={busy}
                                            onClick={() => void run(async () => {
                                                await setUserStatus(u.id, u.status === "ACTIVE" ? "INACTIVE" : "ACTIVE");
                                                await load();
                                            }, `${u.name} ${u.status === "ACTIVE" ? "disabled" : "enabled"}.`)}
                                            className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                                            {u.status === "ACTIVE" ? "Disable" : "Enable"}
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                    <p className="mt-3 text-[11px] text-slate-500">
                        WhatsApp: {org.whatsappNumbers.length === 0 ? "not connected" : org.whatsappNumbers.map((n) => `${n.phoneNumber} (${n.status})`).join(", ")}
                    </p>
                </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
                {/* Subscription */}
                <div className={box}>
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="font-semibold text-slate-900">What they pay</h2>
                        <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${paymentBadge(org.subscription.paymentState)}`}>
                            {paymentLabel[org.subscription.paymentState]}
                        </span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className="text-xs text-slate-600">Plan name
                            <input className={input} value={sub.planName} onChange={(e) => setSub({ ...sub, planName: e.target.value })} />
                        </label>
                        <label className="text-xs text-slate-600">Amount
                            <input className={input} inputMode="decimal" value={sub.amount} onChange={(e) => setSub({ ...sub, amount: e.target.value.replace(/[^0-9.]/g, "") })} />
                        </label>
                        <label className="text-xs text-slate-600">Billing cycle
                            <select className={input} value={sub.billingCycle} onChange={(e) => setSub({ ...sub, billingCycle: e.target.value })}>
                                <option value="">-</option>
                                <option value="MONTHLY">Monthly</option>
                                <option value="QUARTERLY">Quarterly</option>
                                <option value="YEARLY">Yearly</option>
                                <option value="CUSTOM">Custom</option>
                            </select>
                        </label>
                        <label className="text-xs text-slate-600">Currency
                            <input className={input} value={sub.currency} maxLength={3} onChange={(e) => setSub({ ...sub, currency: e.target.value.toUpperCase() })} />
                        </label>
                        <label className="text-xs text-slate-600">Start date
                            <input type="date" className={input} value={sub.startDate} onChange={(e) => setSub({ ...sub, startDate: e.target.value })} />
                        </label>
                        <label className="text-xs text-slate-600">Next due date
                            <input type="date" className={input} value={sub.nextDueDate} onChange={(e) => setSub({ ...sub, nextDueDate: e.target.value })} />
                        </label>
                        <label className="text-xs text-slate-600 sm:col-span-2">Notes
                            <input className={input} value={sub.notes} onChange={(e) => setSub({ ...sub, notes: e.target.value })} />
                        </label>
                    </div>
                    <div className="mt-3 flex justify-end">
                        <button type="button" disabled={busy}
                            onClick={() => void run(async () => {
                                await saveSubscription(orgId, {
                                    planName: sub.planName,
                                    amount: sub.amount === "" ? null : Number(sub.amount),
                                    currency: sub.currency,
                                    billingCycle: sub.billingCycle,
                                    startDate: sub.startDate,
                                    nextDueDate: sub.nextDueDate,
                                    notes: sub.notes,
                                });
                                await load();
                            }, "Saved.")}
                            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50">
                            Save
                        </button>
                    </div>
                </div>

                {/* Record payment */}
                <div className={box}>
                    <h2 className="mb-3 font-semibold text-slate-900">Record a payment</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className="text-xs text-slate-600">Amount
                            <input className={input} inputMode="decimal" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value.replace(/[^0-9.]/g, "") })} />
                        </label>
                        <label className="text-xs text-slate-600">Paid on
                            <input type="date" className={input} value={pay.paidOn} onChange={(e) => setPay({ ...pay, paidOn: e.target.value })} />
                        </label>
                        <label className="text-xs text-slate-600">Method
                            <select className={input} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>
                                <option value="UPI">UPI</option>
                                <option value="BANK">Bank transfer</option>
                                <option value="CASH">Cash</option>
                                <option value="CARD">Card</option>
                                <option value="OTHER">Other</option>
                            </select>
                        </label>
                        <label className="text-xs text-slate-600">Reference
                            <input className={input} value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} />
                        </label>
                        <label className="text-xs text-slate-600">Covers from
                            <input type="date" className={input} value={pay.periodFrom} onChange={(e) => setPay({ ...pay, periodFrom: e.target.value })} />
                        </label>
                        <label className="text-xs text-slate-600">Covers to
                            <input type="date" className={input} value={pay.periodTo} onChange={(e) => setPay({ ...pay, periodTo: e.target.value })} />
                        </label>
                    </div>
                    <label className="mt-3 flex items-center gap-2 text-xs text-slate-700">
                        <input type="checkbox" checked={pay.moveNextDueDate} onChange={(e) => setPay({ ...pay, moveNextDueDate: e.target.checked })} />
                        Move the next due date forward (to the day after "Covers to", or by one billing cycle)
                    </label>
                    <div className="mt-3 flex justify-end">
                        <button type="button" disabled={busy || !pay.amount}
                            onClick={() => void run(async () => {
                                apply(await addPayment(orgId, {
                                    amount: Number(pay.amount),
                                    currency: sub.currency || "INR",
                                    paidOn: pay.paidOn,
                                    method: pay.method,
                                    reference: pay.reference,
                                    periodFrom: pay.periodFrom,
                                    periodTo: pay.periodTo,
                                    notes: pay.notes,
                                    moveNextDueDate: pay.moveNextDueDate,
                                }));
                                setPay({ ...pay, amount: "", reference: "", periodFrom: "", periodTo: "" });
                            }, "Payment recorded.")}
                            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50">
                            Record payment
                        </button>
                    </div>
                </div>
            </div>

            {/* Wallet: balance, credit/debit, special prices, ledger */}
            <OrgWalletPanel orgId={orgId} />

            {/* Payment history */}
            <div className={box}>
                <h2 className="mb-3 font-semibold text-slate-900">Payment history</h2>
                {org.payments.length === 0 ? (
                    <p className="text-sm text-slate-500">No payments recorded.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="text-[11px] uppercase text-slate-500">
                                <tr><th className="py-2 pr-3">Paid on</th><th className="py-2 pr-3">Amount</th><th className="py-2 pr-3">Method</th><th className="py-2 pr-3">Reference</th><th className="py-2 pr-3">Covers</th><th /></tr>
                            </thead>
                            <tbody>
                                {org.payments.map((p) => (
                                    <tr key={p.id} className="border-t border-slate-100">
                                        <td className="py-2 pr-3">{day(p.paidOn)}</td>
                                        <td className="py-2 pr-3 font-medium">{money(p.amount, p.currency)}</td>
                                        <td className="py-2 pr-3">{p.method ?? "-"}</td>
                                        <td className="py-2 pr-3">{p.reference ?? "-"}</td>
                                        <td className="py-2 pr-3 text-xs">{p.periodFrom || p.periodTo ? `${day(p.periodFrom)} - ${day(p.periodTo)}` : "-"}</td>
                                        <td className="py-2 text-right">
                                            <button type="button" disabled={busy} title="Delete"
                                                onClick={() => {
                                                    if (window.confirm("Delete this payment record?")) {
                                                        void run(async () => apply(await deletePayment(orgId, p.id)), "Payment deleted.");
                                                    }
                                                }}
                                                className="rounded p-1 text-red-500 hover:bg-red-50 disabled:opacity-50">
                                                <Trash2 size={14} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
