import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import AppointmentsNav from "../../components/appointments/AppointmentsNav";
import { apiMessage } from "../../api/superAdminApi";
import {
  deleteAppointmentService,
  getAppointmentServices,
  getAppointmentSettings,
  saveAppointmentService,
  type AppointmentServiceItem,
  type CalendarMode,
} from "../../api/appointmentApi";

const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";

interface Form {
  name: string;
  description: string;
  durationMinutes: string;
  bufferMinutes: string;
  price: string;
  capacity: string;
  active: boolean;
  sortOrder: string;
}

const empty: Form = { name: "", description: "", durationMinutes: "", bufferMinutes: "", price: "", capacity: "", active: true, sortOrder: "0" };

export default function AppointmentServices() {
  const [items, setItems] = useState<AppointmentServiceItem[]>([]);
  const [mode, setMode] = useState<CalendarMode | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, list] = await Promise.all([getAppointmentSettings(), getAppointmentServices()]);
      setMode(s.settings?.calendarMode ?? null);
      setItems(list);
    } catch (e) {
      setError(apiMessage(e, "Could not load services."));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    if (!form) return;
    setBusy(true);
    setError("");
    try {
      setItems(await saveAppointmentService(editingId, {
        name: form.name,
        description: form.description || null,
        durationMinutes: Number(form.durationMinutes),
        bufferMinutes: form.bufferMinutes === "" ? 0 : Number(form.bufferMinutes),
        price: form.price === "" ? null : Number(form.price),
        capacity: form.capacity === "" ? null : Number(form.capacity),
        active: form.active,
        sortOrder: Number(form.sortOrder || 0),
      }));
      setForm(null);
      setEditingId(null);
    } catch (e) {
      setError(apiMessage(e, "Could not save the service."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-slate-900">Appointments</h1>
        <button type="button" onClick={() => { setForm(empty); setEditingId(null); }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700">
          <Plus size={14} /> Add service
        </button>
      </div>
      <AppointmentsNav />
      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {form && (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">{editingId ? "Edit service" : "New service"}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-xs text-slate-600 sm:col-span-2">Name (shown on WhatsApp, keep it short)
              <input className={input} maxLength={150} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label className="text-xs text-slate-600">Price (optional)
              <input className={input} type="number" min={0} step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </label>
            <label className="text-xs text-slate-600">Duration (minutes)
              <input className={input} type="number" min={5} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
            </label>
            <label className="text-xs text-slate-600">Gap after (minutes, for cleaning / travel)
              <input className={input} type="number" min={0} value={form.bufferMinutes} onChange={(e) => setForm({ ...form, bufferMinutes: e.target.value })} />
            </label>
            {mode === "SHARED" && (
              <label className="text-xs text-slate-600">Bookings at the same time (empty = 1)
                <input className={input} type="number" min={1} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
              </label>
            )}
            <label className="text-xs text-slate-600 sm:col-span-3">Description (optional)
              <input className={input} maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            <label className="text-xs text-slate-600">Order in lists
              <input className={input} type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
            </label>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
              <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Bookable
            </label>
          </div>
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => void save()} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">Save</button>
            <button type="button" onClick={() => setForm(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700">Cancel</button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {items.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">No services yet. Add what customers can book, e.g. "Haircut, 30 min".</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Gap after</th>
                <th className="px-4 py-3">Price</th>
                {mode === "SHARED" && <th className="px-4 py-3">At the same time</th>}
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{s.name}<div className="text-xs font-normal text-slate-500">{s.description}</div></td>
                  <td className="px-4 py-3">{s.durationMinutes} min</td>
                  <td className="px-4 py-3">{s.bufferMinutes} min</td>
                  <td className="px-4 py-3">{s.price ?? "-"}</td>
                  {mode === "SHARED" && <td className="px-4 py-3">{s.capacity ?? 1}</td>}
                  <td className="px-4 py-3 text-xs">{s.active ? "Bookable" : "Hidden"}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button type="button" title="Edit" onClick={() => {
                        setEditingId(s.id);
                        setForm({ name: s.name, description: s.description ?? "", durationMinutes: String(s.durationMinutes), bufferMinutes: String(s.bufferMinutes),
                          price: s.price == null ? "" : String(s.price), capacity: s.capacity == null ? "" : String(s.capacity), active: s.active, sortOrder: String(s.sortOrder) });
                      }} className="text-slate-500 hover:text-slate-900"><Pencil size={15} /></button>
                      <button type="button" title="Delete" onClick={() => {
                        if (!window.confirm(`Delete "${s.name}"? If it has bookings it is hidden instead.`)) return;
                        deleteAppointmentService(s.id).then(setItems).catch((e) => setError(apiMessage(e, "Delete failed.")));
                      }} className="text-slate-500 hover:text-red-600"><Trash2 size={15} /></button>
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
