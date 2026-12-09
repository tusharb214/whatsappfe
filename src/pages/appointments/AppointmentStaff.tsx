import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import AppointmentsNav from "../../components/appointments/AppointmentsNav";
import HoursEditor from "../../components/appointments/HoursEditor";
import { apiMessage } from "../../api/superAdminApi";
import {
  addTimeOff,
  deleteStaff,
  deleteTimeOff,
  fmtDate,
  fmtTime,
  getAppointmentServices,
  getAppointmentSettings,
  getHours,
  getLinkableUsers,
  getStaff,
  getTimeOff,
  saveHours,
  saveStaff,
  type AppointmentServiceItem,
  type AppointmentSettings,
  type HoursRow,
  type StaffMember,
  type TimeOff,
} from "../../api/appointmentApi";

const box = "rounded-xl border border-slate-200 bg-white p-5";
const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";

interface Form {
  name: string;
  phone: string;
  email: string;
  userId: string;
  active: boolean;
  sortOrder: string;
  serviceIds: number[];
}

export default function AppointmentStaff() {
  const [settings, setSettings] = useState<AppointmentSettings | null>(null);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [services, setServices] = useState<AppointmentServiceItem[]>([]);
  const [users, setUsers] = useState<{ id: number; name: string; email: string }[]>([]);
  const [timeOff, setTimeOff] = useState<TimeOff[]>([]);
  const [form, setForm] = useState<Form | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [hoursFor, setHoursFor] = useState<number | null | undefined>(undefined); // undefined = closed, null = business hours
  const [hours, setHours] = useState<HoursRow[]>([]);
  const [off, setOff] = useState({ staffId: "", start: "", end: "", reason: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, st, sv, u, t] = await Promise.all([getAppointmentSettings(), getStaff(), getAppointmentServices(), getLinkableUsers(), getTimeOff()]);
      setSettings(s.settings);
      setStaff(st);
      setServices(sv);
      setUsers(u);
      setTimeOff(t);
    } catch (e) {
      setError(apiMessage(e, "Could not load staff."));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
      setNotice(ok);
    } catch (e) {
      setError(apiMessage(e, "Could not save."));
    } finally {
      setBusy(false);
    }
  };

  const openHours = async (staffId: number | null) => {
    setHoursFor(staffId);
    try {
      setHours(await getHours(staffId));
    } catch (e) {
      setError(apiMessage(e, "Could not load hours."));
    }
  };

  const shared = settings?.calendarMode === "SHARED";
  const tz = settings?.timezone;

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-slate-900">Appointments</h1>
        {!shared && (
          <button type="button" onClick={() => { setEditingId(null); setForm({ name: "", phone: "", email: "", userId: "", active: true, sortOrder: "0", serviceIds: [] }); }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700">
            <Plus size={14} /> Add staff
          </button>
        )}
      </div>
      <AppointmentsNav />
      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}
      {!settings && <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Save Settings first.</div>}

      {shared ? (
        <div className={`${box} space-y-3`}>
          <h2 className="font-semibold text-slate-900">Business hours</h2>
          <p className="text-xs text-slate-500">Your calendar is shared (no staff). Bookings are offered inside these hours.</p>
          {hoursFor !== null ? (
            <button type="button" onClick={() => void openHours(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">Edit business hours</button>
          ) : null}
        </div>
      ) : (
        <>
          {form && (
            <div className={`${box} space-y-3`}>
              <h2 className="font-semibold text-slate-900">{editingId ? "Edit staff member" : "New staff member"}</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs text-slate-600">Name (shown to customers)
                  <input className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </label>
                <label className="text-xs text-slate-600">Phone (optional)
                  <input className={input} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </label>
                <label className="text-xs text-slate-600">Email (optional)
                  <input className={input} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </label>
                <label className="text-xs text-slate-600">Dashboard login (optional)
                  <select className={input} value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })}>
                    <option value="">None</option>
                    {users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
                  </select>
                </label>
                <label className="text-xs text-slate-600">Order in lists
                  <input className={input} type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
                </label>
                <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
                  <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Takes bookings
                </label>
              </div>
              <div>
                <div className="mb-1 text-xs text-slate-600">Services this person does</div>
                <div className="flex flex-wrap gap-2">
                  {services.map((s) => (
                    <label key={s.id} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2 py-1 text-sm">
                      <input type="checkbox" checked={form.serviceIds.includes(s.id)}
                        onChange={(e) => setForm({ ...form, serviceIds: e.target.checked ? [...form.serviceIds, s.id] : form.serviceIds.filter((x) => x !== s.id) })} />
                      {s.name}
                    </label>
                  ))}
                  {services.length === 0 && <span className="text-xs text-slate-500">Add services first.</span>}
                </div>
              </div>
              <div className="flex gap-2">
                <button type="button" disabled={busy} onClick={() => void run(async () => {
                  setStaff(await saveStaff(editingId, { name: form.name, phone: form.phone || null, email: form.email || null,
                    userId: form.userId ? Number(form.userId) : null, active: form.active, sortOrder: Number(form.sortOrder || 0), serviceIds: form.serviceIds }));
                  setForm(null);
                }, "Staff saved.")} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">Save</button>
                <button type="button" onClick={() => setForm(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700">Cancel</button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            {staff.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">No staff yet. Add each person who takes bookings, then set their working hours.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Services</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" /></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staff.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-medium text-slate-900">{s.name}<div className="text-xs font-normal text-slate-500">{s.phone}</div></td>
                      <td className="px-4 py-3 text-xs">{s.serviceIds.map((id) => services.find((x) => x.id === id)?.name).filter(Boolean).join(", ") || "-"}</td>
                      <td className="px-4 py-3 text-xs">{s.active ? "Takes bookings" : "Inactive"}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <button type="button" onClick={() => void openHours(s.id)} className="rounded border border-slate-300 px-2 py-1 text-xs">Working hours</button>
                          <button type="button" title="Edit" onClick={() => { setEditingId(s.id); setForm({ name: s.name, phone: s.phone ?? "", email: s.email ?? "", userId: s.userId ? String(s.userId) : "", active: s.active, sortOrder: String(s.sortOrder), serviceIds: s.serviceIds }); }}
                            className="text-slate-500 hover:text-slate-900"><Pencil size={15} /></button>
                          <button type="button" title="Delete" onClick={() => {
                            if (!window.confirm(`Remove ${s.name}? If they have bookings they are made inactive instead.`)) return;
                            deleteStaff(s.id).then(setStaff).catch((e) => setError(apiMessage(e, "Delete failed.")));
                          }} className="text-slate-500 hover:text-red-600"><Trash2 size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {hoursFor !== undefined && (
        <div className={`${box} space-y-3`}>
          <h2 className="font-semibold text-slate-900">
            Working hours: {hoursFor === null ? "Business" : staff.find((s) => s.id === hoursFor)?.name} <span className="text-xs font-normal text-slate-500">({tz})</span>
          </h2>
          <HoursEditor rows={hours} onChange={setHours} />
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => void run(async () => { setHours(await saveHours(hoursFor ?? null, hours.filter((h) => h.startTime && h.endTime))); }, "Working hours saved.")}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">Save hours</button>
            <button type="button" onClick={() => setHoursFor(undefined)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700">Close</button>
          </div>
        </div>
      )}

      {settings && (
        <div className={`${box} space-y-3`}>
          <h2 className="font-semibold text-slate-900">Leave & holidays</h2>
          <div className="grid items-end gap-2 sm:grid-cols-5">
            <label className="text-xs text-slate-600">Who
              <select className={input} value={off.staffId} onChange={(e) => setOff({ ...off, staffId: e.target.value })}>
                <option value="">Whole business closed</option>
                {!shared && staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
            <label className="text-xs text-slate-600">From
              <input type="datetime-local" className={input} value={off.start} onChange={(e) => setOff({ ...off, start: e.target.value })} />
            </label>
            <label className="text-xs text-slate-600">To
              <input type="datetime-local" className={input} value={off.end} onChange={(e) => setOff({ ...off, end: e.target.value })} />
            </label>
            <label className="text-xs text-slate-600">Reason
              <input className={input} value={off.reason} onChange={(e) => setOff({ ...off, reason: e.target.value })} />
            </label>
            <button type="button" disabled={busy} onClick={() => void run(async () => {
              setTimeOff(await addTimeOff({ staffId: off.staffId ? Number(off.staffId) : null, startAt: off.start, endAt: off.end, reason: off.reason }));
              setOff({ staffId: "", start: "", end: "", reason: "" });
            }, "Added.")} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">Add</button>
          </div>
          <p className="text-[11px] text-slate-500">Times are in {tz}. Existing bookings in this period are not cancelled automatically; check the Bookings page.</p>
          {timeOff.length > 0 && (
            <ul className="divide-y divide-slate-100 text-sm">
              {timeOff.map((t) => (
                <li key={t.id} className="flex items-center justify-between py-2">
                  <span>
                    <b>{t.staffName ?? "Whole business"}</b>: {fmtDate(t.startAt, tz)} {fmtTime(t.startAt, tz)} to {fmtDate(t.endAt, tz)} {fmtTime(t.endAt, tz)}
                    {t.reason && <span className="text-slate-500"> ({t.reason})</span>}
                  </span>
                  <button type="button" onClick={() => deleteTimeOff(t.id).then(setTimeOff).catch((e) => setError(apiMessage(e, "Delete failed.")))}
                    className="rounded p-1 text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
