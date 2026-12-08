import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, Search } from "lucide-react";
import {
    apiMessage,
    getOrganizations,
    getSummary,
    paymentBadge,
    paymentLabel,
    statusBadge,
    type OrgOverview,
    type Summary,
} from "../../api/superAdminApi";

const when = (v: string | null) => (v ? new Date(v).toLocaleString("en-IN") : "-");
const day = (v: string | null) => (v ? new Date(`${v}T00:00:00`).toLocaleDateString("en-IN") : "-");
const money = (amount: number | null | undefined, currency?: string | null) =>
    amount == null ? "-" : `${!currency || currency === "INR" ? "Rs" : currency} ${Number(amount).toLocaleString("en-IN")}`;

function Card({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
            {sub && <p className="mt-1 text-[11px] text-slate-500">{sub}</p>}
        </div>
    );
}

export default function SuperAdminOrganizations() {
    const [summary, setSummary] = useState<Summary | null>(null);
    const [rows, setRows] = useState<OrgOverview[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("ALL");
    const [payment, setPayment] = useState("ALL");

    const load = useCallback(async () => {
        try {
            const [s, o] = await Promise.all([getSummary(), getOrganizations()]);
            setSummary(s);
            setRows(o);
            setError("");
        } catch (e) {
            setError(apiMessage(e, "Could not load organizations."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const visible = useMemo(() => {
        const k = search.trim().toLowerCase();
        return rows.filter(
            (o) =>
                (status === "ALL" || o.status === status) &&
                (payment === "ALL" || o.paymentState === payment) &&
                (!k || o.name.toLowerCase().includes(k) || o.email.toLowerCase().includes(k))
        );
    }, [rows, search, status, payment]);

    return (
        <div className="space-y-5 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-semibold text-slate-900">Organizations</h1>
                    <p className="text-sm text-slate-500">Status, users, payments and features of every organization.</p>
                </div>
                <button type="button" onClick={() => void load()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                    <RefreshCw size={14} /> Refresh
                </button>
            </div>

            {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

            {summary && (
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <Card label="Organizations" value={summary.organizations.total}
                        sub={`${summary.organizations.approved} active · ${summary.organizations.pending} pending · ${summary.organizations.suspended} suspended`} />
                    <Card label="Active users (30 days)" value={summary.users.activeLast30Days}
                        sub={`${summary.users.enabled} enabled of ${summary.users.total}`} />
                    <Card label="Received this month" value={money(summary.revenueThisMonth, "INR")} />
                    <Card label="Payments" value={`${summary.payments.PAID ?? 0} paid`}
                        sub={`${summary.payments.DUE_SOON ?? 0} due soon · ${summary.payments.OVERDUE ?? 0} overdue · ${summary.payments.NOT_SET ?? 0} not set`} />
                </div>
            )}

            {summary && summary.needsAttention.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <p className="mb-2 text-sm font-semibold text-amber-900">Needs attention</p>
                    <ul className="space-y-1 text-sm">
                        {summary.needsAttention.map((o) => (
                            <li key={o.id} className="flex flex-wrap items-center gap-2">
                                <Link to={`/super-admin/organizations/${o.id}`} className="font-medium text-amber-900 underline">{o.name}</Link>
                                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${paymentBadge(o.paymentState)}`}>{paymentLabel[o.paymentState]}</span>
                                <span className="text-xs text-amber-800">due {day(o.nextDueDate)} · {money(o.amount, o.currency)}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <div className="flex flex-wrap gap-2">
                <div className="relative min-w-[220px] flex-1">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email"
                        className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm outline-none focus:border-emerald-500" />
                </div>
                <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 rounded-lg border border-slate-300 px-2 text-sm">
                    <option value="ALL">All statuses</option>
                    <option value="APPROVED">Approved</option>
                    <option value="PENDING">Pending</option>
                    <option value="SUSPENDED">Suspended</option>
                    <option value="REJECTED">Rejected</option>
                </select>
                <select value={payment} onChange={(e) => setPayment(e.target.value)} className="h-10 rounded-lg border border-slate-300 px-2 text-sm">
                    <option value="ALL">All payments</option>
                    <option value="PAID">Paid</option>
                    <option value="DUE_SOON">Due soon</option>
                    <option value="OVERDUE">Overdue</option>
                    <option value="NOT_SET">Not set</option>
                </select>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                {loading ? (
                    <p className="p-6 text-sm text-slate-500">Loading...</p>
                ) : visible.length === 0 ? (
                    <p className="p-6 text-sm text-slate-500">No organizations match.</p>
                ) : (
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-4 py-3">Organization</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Users</th>
                                <th className="px-4 py-3">WhatsApp</th>
                                <th className="px-4 py-3">Plan</th>
                                <th className="px-4 py-3">Next due</th>
                                <th className="px-4 py-3">Payment</th>
                                <th className="px-4 py-3">Last activity</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visible.map((o) => (
                                <tr key={o.id} className="border-b border-slate-100 align-top hover:bg-slate-50">
                                    <td className="px-4 py-3">
                                        <Link to={`/super-admin/organizations/${o.id}`} className="font-semibold text-slate-900 hover:underline">{o.name}</Link>
                                        <p className="text-[11px] text-slate-500">{o.email}</p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${statusBadge(o.status)}`}>{o.status}</span>
                                    </td>
                                    <td className="px-4 py-3 text-xs text-slate-700">
                                        {o.usersActive30d} active / {o.usersTotal}
                                    </td>
                                    <td className="px-4 py-3 text-xs">{o.whatsappConnected ? "Connected" : <span className="text-slate-400">Not connected</span>}</td>
                                    <td className="px-4 py-3 text-xs text-slate-700">
                                        {o.planName || "-"}
                                        {o.amount != null && <p className="text-slate-500">{money(o.amount, o.currency)} {o.billingCycle ? `· ${o.billingCycle.toLowerCase()}` : ""}</p>}
                                    </td>
                                    <td className="px-4 py-3 text-xs text-slate-700">{day(o.nextDueDate)}</td>
                                    <td className="px-4 py-3">
                                        <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${paymentBadge(o.paymentState)}`}>{paymentLabel[o.paymentState]}</span>
                                        {o.lastPaidOn && <p className="mt-1 text-[10px] text-slate-500">last paid {day(o.lastPaidOn)}</p>}
                                    </td>
                                    <td className="px-4 py-3 text-xs text-slate-600">{when(o.lastActivityAt)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
