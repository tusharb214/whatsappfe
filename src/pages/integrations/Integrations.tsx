import { Fragment, useCallback, useEffect, useState } from "react";
import { CheckCircle2, Plug, RefreshCw, ShoppingBag, Trash2, XCircle } from "lucide-react";
import {
    apiMessage,
    connectShopify,
    disconnectIntegration,
    getIntegrationEvents,
    getIntegrations,
    reRegisterWebhooks,
    testIntegration,
    type StoreIntegration,
    type WebhookEventRow,
} from "../../api/integrationApi";

const when = (value: string | null | undefined) =>
    value ? new Date(value).toLocaleString("en-IN") : "-";

const eventBadge = (status: string) =>
    status === "PROCESSED"
        ? "bg-emerald-50 text-emerald-700"
        : status === "FAILED"
        ? "bg-red-50 text-red-700"
        : status === "IGNORED"
        ? "bg-slate-100 text-slate-600"
        : "bg-amber-50 text-amber-700";

const emptyForm = { storeDomain: "", accessToken: "", apiSecret: "", defaultCountryCode: "91" };

export default function Integrations() {
    const [items, setItems] = useState<StoreIntegration[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [connecting, setConnecting] = useState(false);

    const [busyId, setBusyId] = useState<number | null>(null);
    const [openId, setOpenId] = useState<number | null>(null);
    const [events, setEvents] = useState<WebhookEventRow[]>([]);

    const load = useCallback(async () => {
        try {
            setItems(await getIntegrations());
            setError("");
        } catch (e) {
            setError(apiMessage(e, "Could not load store connections."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const handleConnect = async () => {
        setError("");
        setNotice("");
        if (!form.storeDomain.trim() || !form.accessToken.trim() || !form.apiSecret.trim()) {
            setError("Store domain, Admin API access token and API secret key are all required.");
            return;
        }
        try {
            setConnecting(true);
            const saved = await connectShopify({
                storeDomain: form.storeDomain.trim(),
                accessToken: form.accessToken.trim(),
                apiSecret: form.apiSecret.trim(),
                defaultCountryCode: form.defaultCountryCode.trim() || "91",
            });
            setForm(emptyForm);
            setShowForm(false);
            setNotice(
                saved.lastError
                    ? `Connected ${saved.name}, but: ${saved.lastError}`
                    : `Connected ${saved.name}. New Shopify orders will now appear in Orders.`
            );
            await load();
        } catch (e) {
            setError(apiMessage(e, "Could not connect the store."));
        } finally {
            setConnecting(false);
        }
    };

    const run = async (id: number, action: () => Promise<void>) => {
        setError("");
        setNotice("");
        setBusyId(id);
        try {
            await action();
            await load();
        } catch (e) {
            setError(apiMessage(e, "Action failed."));
        } finally {
            setBusyId(null);
        }
    };

    const handleTest = (s: StoreIntegration) =>
        run(s.id, async () => {
            const r = await testIntegration(s.id);
            if (r.ok) setNotice(`Connection works: ${r.shopName ?? s.name}.`);
            else setError(r.error ?? "Connection test failed.");
        });

    const handleWebhooks = (s: StoreIntegration) =>
        run(s.id, async () => {
            const r = await reRegisterWebhooks(s.id);
            if (r.lastError) setError(r.lastError);
            else setNotice("Webhooks are registered in the store.");
        });

    const handleDisconnect = (s: StoreIntegration) => {
        if (!window.confirm(`Disconnect ${s.name}? New Shopify orders will stop coming in. Orders already imported stay.`)) {
            return;
        }
        void run(s.id, async () => {
            await disconnectIntegration(s.id);
            setNotice(`${s.name} disconnected.`);
        });
    };

    const toggleEvents = async (s: StoreIntegration) => {
        if (openId === s.id) {
            setOpenId(null);
            return;
        }
        setOpenId(s.id);
        setEvents([]);
        try {
            setEvents(await getIntegrationEvents(s.id));
        } catch (e) {
            setError(apiMessage(e, "Could not load recent webhooks."));
        }
    };

    const input =
        "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

    return (
        <div className="space-y-5 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="flex items-center gap-2 text-xl font-semibold text-slate-900">
                        <Plug size={20} /> Integrations
                    </h1>
                    <p className="text-sm text-slate-500">
                        Connect your online store. Its orders and customers come into SiteGenius automatically.
                    </p>
                </div>
                <div className="flex gap-2">
                    <button type="button" onClick={() => void load()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                        <RefreshCw size={14} /> Refresh
                    </button>
                    <button type="button" onClick={() => { setShowForm(!showForm); setError(""); setNotice(""); }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700">
                        <ShoppingBag size={14} /> Connect Shopify
                    </button>
                </div>
            </div>

            {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

            {showForm && (
                <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
                    <h2 className="font-semibold text-slate-900">Connect a Shopify store</h2>

                    <ol className="list-decimal space-y-1 pl-5 text-xs text-slate-600">
                        <li>In your Shopify admin, open <b>Settings → Apps and sales channels → Develop apps</b> and create an app.</li>
                        <li>Give it Admin API access: <b>read_orders</b>, <b>read_customers</b> and <b>read_fulfillments</b>. Install the app.</li>
                        <li>Copy the <b>Admin API access token</b> and the <b>API secret key</b> and paste them below.</li>
                    </ol>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className="space-y-1 text-xs font-medium text-slate-700">
                            Store domain
                            <input className={input} placeholder="mystore.myshopify.com" value={form.storeDomain}
                                onChange={(e) => setForm({ ...form, storeDomain: e.target.value })} />
                        </label>
                        <label className="space-y-1 text-xs font-medium text-slate-700">
                            Default country code (for phone numbers without one)
                            <input className={input} placeholder="91" value={form.defaultCountryCode}
                                onChange={(e) => setForm({ ...form, defaultCountryCode: e.target.value.replace(/[^0-9]/g, "") })} />
                        </label>
                        <label className="space-y-1 text-xs font-medium text-slate-700">
                            Admin API access token
                            <input className={input} type="password" autoComplete="off" placeholder="shpat_..." value={form.accessToken}
                                onChange={(e) => setForm({ ...form, accessToken: e.target.value })} />
                        </label>
                        <label className="space-y-1 text-xs font-medium text-slate-700">
                            API secret key
                            <input className={input} type="password" autoComplete="off" value={form.apiSecret}
                                onChange={(e) => setForm({ ...form, apiSecret: e.target.value })} />
                        </label>
                    </div>

                    <p className="text-[11px] text-slate-500">
                        The token and secret are stored encrypted and are never shown again.
                        Shopify orders never subscribe a customer to WhatsApp marketing.
                    </p>

                    <div className="flex justify-end gap-2">
                        <button type="button" disabled={connecting} onClick={() => { setShowForm(false); setForm(emptyForm); }}
                            className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                            Cancel
                        </button>
                        <button type="button" disabled={connecting} onClick={() => void handleConnect()}
                            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50">
                            {connecting ? "Connecting..." : "Connect store"}
                        </button>
                    </div>
                </div>
            )}

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                {loading ? (
                    <p className="p-6 text-sm text-slate-500">Loading...</p>
                ) : items.length === 0 ? (
                    <p className="p-6 text-sm text-slate-500">No store connected yet. Click <b>Connect Shopify</b> to start.</p>
                ) : (
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-4 py-3">Store</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Webhooks</th>
                                <th className="px-4 py-3">Last order event</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((s) => {
                                const active = s.status === "ACTIVE";
                                const busy = busyId === s.id;
                                return (
                                    <Fragment key={s.id}>
                                        <tr className="border-b border-slate-100 align-top">
                                            <td className="px-4 py-3">
                                                <p className="font-semibold text-slate-900">{s.name}</p>
                                                <p className="text-[11px] text-slate-500">{s.platform} · {s.storeDomain}</p>
                                                {s.lastError && <p className="mt-1 max-w-md text-[11px] text-red-600">{s.lastError}</p>}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                                                    {active ? "Connected" : "Disconnected"}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-xs">
                                                {s.webhooksRegisteredAt ? (
                                                    <span className="inline-flex items-center gap-1 text-emerald-700"><CheckCircle2 size={14} /> {when(s.webhooksRegisteredAt)}</span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 text-red-600"><XCircle size={14} /> Not registered</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate-700">{when(s.lastWebhookAt)}</td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap justify-end gap-1.5">
                                                    {active && (
                                                        <>
                                                            <button type="button" disabled={busy} onClick={() => void handleTest(s)}
                                                                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50">Test</button>
                                                            <button type="button" disabled={busy} onClick={() => void handleWebhooks(s)}
                                                                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50">Re-register webhooks</button>
                                                        </>
                                                    )}
                                                    <button type="button" onClick={() => void toggleEvents(s)}
                                                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50">
                                                        {openId === s.id ? "Hide activity" : "Activity"}
                                                    </button>
                                                    {active && (
                                                        <button type="button" disabled={busy} onClick={() => handleDisconnect(s)}
                                                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50">
                                                            <Trash2 size={12} /> Disconnect
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                        {openId === s.id && (
                                            <tr className="border-b border-slate-100 bg-slate-50">
                                                <td colSpan={5} className="px-4 py-3">
                                                    {events.length === 0 ? (
                                                        <p className="text-xs text-slate-500">No webhooks received yet. Place a test order in the store.</p>
                                                    ) : (
                                                        <table className="w-full text-xs">
                                                            <thead className="text-slate-500">
                                                                <tr><th className="py-1 pr-3 text-left">Received</th><th className="py-1 pr-3 text-left">Topic</th><th className="py-1 pr-3 text-left">Result</th><th className="py-1 text-left">Details</th></tr>
                                                            </thead>
                                                            <tbody>
                                                                {events.map((ev) => (
                                                                    <tr key={ev.id} className="border-t border-slate-200">
                                                                        <td className="py-1.5 pr-3 whitespace-nowrap">{when(ev.receivedAt)}</td>
                                                                        <td className="py-1.5 pr-3">{ev.topic}</td>
                                                                        <td className="py-1.5 pr-3"><span className={`rounded-full px-2 py-0.5 font-semibold ${eventBadge(ev.status)}`}>{ev.status}</span></td>
                                                                        <td className="py-1.5 text-slate-600">{ev.error ?? ""}</td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    )}
                                                </td>
                                            </tr>
                                        )}
                                    </Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
