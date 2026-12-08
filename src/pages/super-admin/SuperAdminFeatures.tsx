import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
    apiMessage,
    createFeature,
    deleteFeature,
    getFeatures,
    setFeatureForAll,
    updateFeature,
    type FeatureRequest,
    type PlatformFeature,
} from "../../api/superAdminApi";

const empty: FeatureRequest = { code: "", name: "", description: "", apiPatterns: "", uiPaths: "", defaultEnabled: true, active: true };
const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";

export default function SuperAdminFeatures() {
    const [items, setItems] = useState<PlatformFeature[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [form, setForm] = useState<FeatureRequest>(empty);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        try {
            setItems(await getFeatures());
            setError("");
        } catch (e) {
            setError(apiMessage(e, "Could not load features."));
        } finally {
            setLoading(false);
        }
    }, []);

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
            await load();
        } catch (e) {
            setError(apiMessage(e, "Action failed."));
        } finally {
            setBusy(false);
        }
    };

    const startEdit = (f: PlatformFeature) => {
        setEditingId(f.id);
        setForm({
            code: f.code,
            name: f.name,
            description: f.description ?? "",
            apiPatterns: f.apiPatterns ?? "",
            uiPaths: f.uiPaths ?? "",
            defaultEnabled: f.defaultEnabled,
            active: f.active,
        });
        setShowForm(true);
    };

    const save = () =>
        run(async () => {
            if (editingId) await updateFeature(editingId, form);
            else await createFeature(form);
            setShowForm(false);
            setEditingId(null);
            setForm(empty);
        }, editingId ? "Feature updated." : form.defaultEnabled
            ? "Feature created. It is ON for every organization; switch it OFF per organization on Organizations & billing."
            : "Feature created. It is OFF for every organization until you turn it on.");

    return (
        <div className="space-y-5 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-semibold text-slate-900">Features</h1>
                    <p className="text-sm text-slate-500">
                        Define a feature once (it stays ON for everyone). Then open an organization on Organizations &amp; billing and switch it OFF for that organization only. OFF hides its pages and blocks its API and automation.
                    </p>
                </div>
                <button type="button" onClick={() => { setShowForm(!showForm); setEditingId(null); setForm(empty); }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700">
                    <Plus size={14} /> New feature
                </button>
            </div>

            {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

            {showForm && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
                    <h2 className="font-semibold text-slate-900">{editingId ? "Edit feature" : "New feature"}</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className="text-xs text-slate-600">Code (cannot change later)
                            <input className={input} disabled={!!editingId} placeholder="WHATSAPP_FLOWS" value={form.code}
                                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
                        </label>
                        <label className="text-xs text-slate-600">Name
                            <input className={input} placeholder="WhatsApp Flows" value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })} />
                        </label>
                        <label className="text-xs text-slate-600 sm:col-span-2">Description
                            <input className={input} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                        </label>
                        <label className="text-xs text-slate-600">API paths it controls (one per line)
                            <textarea className={input} rows={4} placeholder={"/api/flows/**"} value={form.apiPatterns}
                                onChange={(e) => setForm({ ...form, apiPatterns: e.target.value })} />
                        </label>
                        <label className="text-xs text-slate-600">Pages it controls (one per line)
                            <textarea className={input} rows={4} placeholder={"/flows"} value={form.uiPaths}
                                onChange={(e) => setForm({ ...form, uiPaths: e.target.value })} />
                        </label>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-slate-700">
                        <label className="flex items-center gap-2">
                            <input type="checkbox" checked={form.defaultEnabled} onChange={(e) => setForm({ ...form, defaultEnabled: e.target.checked })} />
                            On for every organization (untick only if most organizations should NOT get it)
                        </label>
                        <label className="flex items-center gap-2">
                            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
                            Active (inactive = not enforced)
                        </label>
                    </div>
                    <p className="text-[11px] text-slate-500">
                        WhatsApp automation follows these paths too: a feature covering /api/flows stops flow replies,
                        /api/orders stops ordering, /api/subscription-plans stops the subscription flow, /api/integrations stops store imports.
                    </p>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => { setShowForm(false); setEditingId(null); setForm(empty); }}
                            className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">Cancel</button>
                        <button type="button" disabled={busy || !form.code.trim() || !form.name.trim()} onClick={() => void save()}
                            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50">Save</button>
                    </div>
                </div>
            )}

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                {loading ? (
                    <p className="p-6 text-sm text-slate-500">Loading...</p>
                ) : items.length === 0 ? (
                    <p className="p-6 text-sm text-slate-500">No features yet. Until you create one, nothing is restricted for any organization.</p>
                ) : (
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-4 py-3">Feature</th>
                                <th className="px-4 py-3">Controls</th>
                                <th className="px-4 py-3">Default</th>
                                <th className="px-4 py-3">Turned on for</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((f) => (
                                <tr key={f.id} className="border-b border-slate-100 align-top">
                                    <td className="px-4 py-3">
                                        <p className="font-semibold text-slate-900">{f.name} {!f.active && <span className="text-[10px] text-slate-400">(inactive)</span>}</p>
                                        <p className="text-[11px] text-slate-500">{f.code}</p>
                                        {f.description && <p className="mt-1 text-xs text-slate-600">{f.description}</p>}
                                    </td>
                                    <td className="px-4 py-3 text-[11px] text-slate-600">
                                        <p className="whitespace-pre-line">{f.apiPatterns || "-"}</p>
                                        <p className="mt-1 whitespace-pre-line text-slate-500">{f.uiPaths || ""}</p>
                                    </td>
                                    <td className="px-4 py-3 text-xs">{f.defaultEnabled ? "On" : "Off"}</td>
                                    <td className="px-4 py-3 text-xs">{f.organizationsEnabled} organization(s)</td>
                                    <td className="px-4 py-3">
                                        <div className="flex flex-wrap justify-end gap-1.5">
                                            <button type="button" disabled={busy} onClick={() => void run(async () => { await setFeatureForAll(f.id, true); }, `${f.name} turned on for all organizations.`)}
                                                className="rounded-lg border border-slate-300 px-2 py-1 text-xs hover:bg-slate-50 disabled:opacity-50">On for all</button>
                                            <button type="button" disabled={busy} onClick={() => void run(async () => { await setFeatureForAll(f.id, false); }, `${f.name} turned off for all organizations.`)}
                                                className="rounded-lg border border-slate-300 px-2 py-1 text-xs hover:bg-slate-50 disabled:opacity-50">Off for all</button>
                                            <button type="button" onClick={() => startEdit(f)} className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-50" title="Edit"><Pencil size={12} /></button>
                                            <button type="button" disabled={busy} title="Delete"
                                                onClick={() => { if (window.confirm(`Delete ${f.name}? Its pages and APIs become open for everyone again.`)) void run(async () => { await deleteFeature(f.id); }, "Feature deleted."); }}
                                                className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"><Trash2 size={12} /></button>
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
