import { useEffect, useState } from "react";
import AppointmentsNav from "../../components/appointments/AppointmentsNav";
import { apiMessage } from "../../api/superAdminApi";
import { getAppointmentSettings, saveAppointmentSettings, type AppointmentSettings } from "../../api/appointmentApi";

const box = "rounded-xl border border-slate-200 bg-white p-5";
const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";

type Form = Omit<AppointmentSettings, "slotIntervalMinutes" | "minNoticeMinutes" | "maxDaysAhead" | "cancelCutoffHours" | "rescheduleCutoffHours"> & {
  slotIntervalMinutes: string;
  minNoticeMinutes: string;
  maxDaysAhead: string;
  cancelCutoffHours: string;
  rescheduleCutoffHours: string;
};

const browserZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "";
  }
};

const blank: Form = {
  calendarMode: "STAFF",
  timezone: browserZone(),
  currency: "",
  slotIntervalMinutes: "",
  minNoticeMinutes: "",
  maxDaysAhead: "",
  autoConfirm: true,
  bookingKeywords: "",
  welcomeText: "",
  confirmationEnabled: true,
  confirmationText: "",
  pendingText: "",
  allowCancel: true,
  cancelCutoffHours: "",
  allowReschedule: true,
  rescheduleCutoffHours: "",
};

export default function AppointmentSettingsPage() {
  const [form, setForm] = useState<Form>(blank);
  const [zones, setZones] = useState<string[]>([]);
  const [configured, setConfigured] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getAppointmentSettings()
      .then((r) => {
        setZones(r.timezones);
        setConfigured(r.configured);
        if (r.settings) {
          const s = r.settings;
          setForm({
            ...s,
            currency: s.currency ?? "",
            bookingKeywords: s.bookingKeywords ?? "",
            welcomeText: s.welcomeText ?? "",
            confirmationText: s.confirmationText ?? "",
            pendingText: s.pendingText ?? "",
            slotIntervalMinutes: String(s.slotIntervalMinutes),
            minNoticeMinutes: String(s.minNoticeMinutes),
            maxDaysAhead: String(s.maxDaysAhead),
            cancelCutoffHours: String(s.cancelCutoffHours),
            rescheduleCutoffHours: String(s.rescheduleCutoffHours),
          });
        }
      })
      .catch((e) => setError(apiMessage(e, "Could not load settings.")));
  }, []);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm({ ...form, [k]: v });
  const num = (v: string) => (v === "" ? (undefined as unknown as number) : Number(v));

  const save = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await saveAppointmentSettings({
        ...form,
        currency: form.currency || null,
        bookingKeywords: form.bookingKeywords || null,
        welcomeText: form.welcomeText || null,
        confirmationText: form.confirmationText || null,
        pendingText: form.pendingText || null,
        slotIntervalMinutes: num(form.slotIntervalMinutes),
        minNoticeMinutes: form.minNoticeMinutes === "" ? 0 : Number(form.minNoticeMinutes),
        maxDaysAhead: num(form.maxDaysAhead),
        cancelCutoffHours: form.cancelCutoffHours === "" ? 0 : Number(form.cancelCutoffHours),
        rescheduleCutoffHours: form.rescheduleCutoffHours === "" ? 0 : Number(form.rescheduleCutoffHours),
      });
      setConfigured(true);
      setNotice("Settings saved.");
    } catch (e) {
      setError(apiMessage(e, "Could not save settings."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <h1 className="text-xl font-semibold text-slate-900">Appointments</h1>
      <AppointmentsNav />
      {!configured && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Not set up yet. Fill in these settings and save, then add Services and Staff & hours.
        </div>
      )}
      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

      <div className={`${box} space-y-4`}>
        <h2 className="font-semibold text-slate-900">Calendar</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={`flex cursor-pointer gap-2 rounded-lg border p-3 text-sm ${form.calendarMode === "STAFF" ? "border-emerald-500 bg-emerald-50" : "border-slate-200"}`}>
            <input type="radio" checked={form.calendarMode === "STAFF"} onChange={() => set("calendarMode", "STAFF")} />
            <span><b>Per staff member</b><span className="block text-xs text-slate-500">Each person has their own hours; customers pick a person or "any available".</span></span>
          </label>
          <label className={`flex cursor-pointer gap-2 rounded-lg border p-3 text-sm ${form.calendarMode === "SHARED" ? "border-emerald-500 bg-emerald-50" : "border-slate-200"}`}>
            <input type="radio" checked={form.calendarMode === "SHARED"} onChange={() => set("calendarMode", "SHARED")} />
            <span><b>One shared calendar</b><span className="block text-xs text-slate-500">Business hours; each service allows a number of bookings at the same time.</span></span>
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-xs text-slate-600">Time zone
            <input className={input} list="apt-zones" value={form.timezone} onChange={(e) => set("timezone", e.target.value)} />
            <datalist id="apt-zones">{zones.map((z) => <option key={z} value={z} />)}</datalist>
          </label>
          <label className="text-xs text-slate-600">Currency for prices (e.g. INR)
            <input className={input} maxLength={3} value={form.currency ?? ""} onChange={(e) => set("currency", e.target.value.toUpperCase())} />
          </label>
          <label className="text-xs text-slate-600">Start times every (minutes)
            <input className={input} type="number" min={5} value={form.slotIntervalMinutes} onChange={(e) => set("slotIntervalMinutes", e.target.value)} />
          </label>
          <label className="text-xs text-slate-600">Minimum notice (minutes before)
            <input className={input} type="number" min={0} value={form.minNoticeMinutes} onChange={(e) => set("minNoticeMinutes", e.target.value)} />
          </label>
          <label className="text-xs text-slate-600">Customers can book up to (days ahead)
            <input className={input} type="number" min={1} value={form.maxDaysAhead} onChange={(e) => set("maxDaysAhead", e.target.value)} />
          </label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.autoConfirm} onChange={(e) => set("autoConfirm", e.target.checked)} />
            Confirm bookings automatically (untick = staff confirms)
          </label>
        </div>
      </div>

      <div className={`${box} space-y-4`}>
        <h2 className="font-semibold text-slate-900">WhatsApp booking</h2>
        <label className="block text-xs text-slate-600">Words that start booking (comma separated, any language)
          <input className={input} placeholder="book, appointment" value={form.bookingKeywords ?? ""} onChange={(e) => set("bookingKeywords", e.target.value)} />
          <span className="mt-1 block text-[11px] text-slate-400">Customers send one of these words (whole message) to start. Empty = booking only from your own buttons/flows.</span>
        </label>
        <label className="block text-xs text-slate-600">Welcome message (optional)
          <textarea className={input} rows={2} maxLength={1000} value={form.welcomeText ?? ""} onChange={(e) => set("welcomeText", e.target.value)} />
        </label>
      </div>

      <div className={`${box} space-y-4`}>
        <h2 className="font-semibold text-slate-900">Messages to the customer</h2>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={form.confirmationEnabled} onChange={(e) => set("confirmationEnabled", e.target.checked)} />
          Send a confirmation after booking / rescheduling
        </label>
        {form.confirmationEnabled && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-slate-600">Confirmed message (empty = standard text)
              <textarea className={input} rows={4} maxLength={1000} value={form.confirmationText ?? ""} onChange={(e) => set("confirmationText", e.target.value)} />
            </label>
            <label className="text-xs text-slate-600">Waiting-for-approval message (when not confirmed automatically)
              <textarea className={input} rows={4} maxLength={1000} value={form.pendingText ?? ""} onChange={(e) => set("pendingText", e.target.value)} />
            </label>
            <p className="text-[11px] text-slate-500 sm:col-span-2">
              You can use: {"{name} {service} {staff} {date} {time} {duration} {ref}"}. Messages are sent free inside WhatsApp's 24-hour window;
              bookings from WhatsApp are always inside it.
            </p>
          </div>
        )}
      </div>

      <div className={`${box} space-y-4`}>
        <h2 className="font-semibold text-slate-900">Changes by the customer</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={form.allowCancel} onChange={(e) => set("allowCancel", e.target.checked)} /> Customers can cancel on WhatsApp
            </label>
            {form.allowCancel && (
              <label className="block text-xs text-slate-600">Up to (hours before the appointment)
                <input className={input} type="number" min={0} value={form.cancelCutoffHours} onChange={(e) => set("cancelCutoffHours", e.target.value)} />
              </label>
            )}
          </div>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={form.allowReschedule} onChange={(e) => set("allowReschedule", e.target.checked)} /> Customers can reschedule on WhatsApp
            </label>
            {form.allowReschedule && (
              <label className="block text-xs text-slate-600">Up to (hours before the appointment)
                <input className={input} type="number" min={0} value={form.rescheduleCutoffHours} onChange={(e) => set("rescheduleCutoffHours", e.target.value)} />
              </label>
            )}
          </div>
        </div>
      </div>

      <button type="button" disabled={busy} onClick={() => void save()}
        className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
        {busy ? "Saving..." : "Save settings"}
      </button>
    </div>
  );
}
