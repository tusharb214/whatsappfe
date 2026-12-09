import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarPlus, ChevronLeft, ChevronRight, RefreshCw, X } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import AppointmentsNav from "../../components/appointments/AppointmentsNav";
import BookingModal from "../../components/appointments/BookingModal";
import { apiMessage } from "../../api/superAdminApi";
import {
  addDays,
  bookingBadge,
  cancelBooking,
  dayKey,
  fmtDate,
  fmtTime,
  getAppointmentServices,
  getAppointmentSettings,
  getBookings,
  getStaff,
  setBookingStatus,
  type AppointmentServiceItem,
  type AppointmentSettings,
  type Booking,
  type StaffMember,
} from "../../api/appointmentApi";

const select = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";

/** Monday of the week containing ymd. */
const weekStart = (ymd: string) => {
  const [y, m, d] = ymd.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
  return addDays(ymd, dow === 0 ? -6 : 1 - dow);
};

export default function Appointments() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const [settings, setSettings] = useState<AppointmentSettings | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [services, setServices] = useState<AppointmentServiceItem[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [view, setView] = useState<"DAY" | "WEEK">("DAY");
  const [date, setDate] = useState<string>("");
  const [staffFilter, setStaffFilter] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState<Booking | null>(null);
  const [modal, setModal] = useState<"NEW" | "RESCHEDULE" | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const tz = settings?.timezone;

  useEffect(() => {
    Promise.all([getAppointmentSettings(), getAppointmentServices(), getStaff()])
      .then(([s, sv, st]) => {
        setConfigured(s.configured);
        setSettings(s.settings);
        setServices(sv);
        setStaff(st);
        if (s.settings) setDate(dayKey(new Date(), s.settings.timezone));
      })
      .catch((e) => setError(apiMessage(e, "Could not load appointments.")));
  }, []);

  const range = useMemo(() => {
    if (!date) return null;
    return view === "DAY" ? { from: date, to: date } : { from: weekStart(date), to: addDays(weekStart(date), 6) };
  }, [date, view]);

  const load = useCallback(async () => {
    if (!range) return;
    try {
      setBookings(await getBookings({ ...range, status: statusFilter, staffId: staffFilter }));
      setError("");
    } catch (e) {
      setError(apiMessage(e, "Could not load bookings."));
    }
  }, [range, statusFilter, staffFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (fn: () => Promise<Booking>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    try {
      const updated = await fn();
      setSelected(updated);
      await load();
    } catch (e) {
      setError(apiMessage(e, "Action failed."));
    } finally {
      setBusy(false);
    }
  };

  if (configured === false) {
    return (
      <div className="space-y-5 p-4 sm:p-6">
        <h1 className="text-xl font-semibold text-slate-900">Appointments</h1>
        <AppointmentsNav />
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          Appointments are not set up yet.{" "}
          {isAdmin ? <>Start with <Link to="/appointments/settings" className="text-emerald-700 underline">Settings</Link>, then add Services and Staff & hours.</>
            : "Ask your organization admin to set them up."}
        </div>
      </div>
    );
  }

  const days = range ? Array.from({ length: view === "DAY" ? 1 : 7 }, (_, i) => addDays(range.from, i)) : [];
  const byDay = (d: string) => bookings.filter((b) => dayKey(b.startAt, tz) === d);
  const columns: { key: string; title: string; filter: (b: Booking) => boolean }[] =
    view === "DAY" && settings?.calendarMode === "STAFF" && !staffFilter
      ? [
          ...staff.filter((s) => s.active).map((s) => ({ key: `s${s.id}`, title: s.name, filter: (b: Booking) => b.staffId === s.id })),
          ...(bookings.some((b) => b.staffId == null) ? [{ key: "none", title: "No staff", filter: (b: Booking) => b.staffId == null }] : []),
        ]
      : days.map((d) => ({ key: d, title: fmtDate(`${d}T12:00:00Z`, "UTC"), filter: (b: Booking) => dayKey(b.startAt, tz) === d }));

  const card = (b: Booking) => (
    <button key={b.id} type="button" onClick={() => setSelected(b)}
      className={`w-full rounded-lg border p-2 text-left text-xs hover:shadow-sm ${b.status === "CANCELLED" ? "opacity-50" : ""} ${bookingBadge(b.status)}`}>
      <div className="font-semibold">{fmtTime(b.startAt, tz)} · {b.serviceName}</div>
      <div className="truncate">{b.customerName || `+${b.customerPhone}`}</div>
      {view === "WEEK" && b.staffName && <div className="truncate opacity-80">{b.staffName}</div>}
    </button>
  );

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-slate-900">Appointments</h1>
        {settings && (
          <button type="button" onClick={() => setModal("NEW")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700">
            <CalendarPlus size={15} /> New booking
          </button>
        )}
      </div>
      <AppointmentsNav />

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {settings && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex overflow-hidden rounded-lg border border-slate-300">
            {(["DAY", "WEEK"] as const).map((v) => (
              <button key={v} type="button" onClick={() => setView(v)}
                className={`px-3 py-2 text-sm ${view === v ? "bg-emerald-600 text-white" : "bg-white text-slate-700"}`}>{v === "DAY" ? "Day" : "Week"}</button>
            ))}
          </div>
          <button type="button" onClick={() => setDate(addDays(date, view === "DAY" ? -1 : -7))} className="rounded-lg border border-slate-300 p-2"><ChevronLeft size={15} /></button>
          <input type="date" className={select} value={date} onChange={(e) => setDate(e.target.value)} />
          <button type="button" onClick={() => setDate(addDays(date, view === "DAY" ? 1 : 7))} className="rounded-lg border border-slate-300 p-2"><ChevronRight size={15} /></button>
          <button type="button" onClick={() => setDate(dayKey(new Date(), tz))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">Today</button>
          {settings.calendarMode === "STAFF" && (
            <select className={select} value={staffFilter ?? ""} onChange={(e) => setStaffFilter(e.target.value ? Number(e.target.value) : null)}>
              <option value="">All staff</option>
              {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
          <select className={select} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            {["PENDING", "CONFIRMED", "COMPLETED", "NO_SHOW", "CANCELLED"].map((s) => <option key={s} value={s}>{s.replace("_", " ").toLowerCase()}</option>)}
          </select>
          <button type="button" onClick={() => void load()} className="rounded-lg border border-slate-300 p-2" title="Refresh"><RefreshCw size={15} /></button>
          <span className="text-xs text-slate-500">Times in {tz}</span>
        </div>
      )}

      {settings && (
        <div className="overflow-x-auto">
          <div className="grid min-w-[640px] gap-3" style={{ gridTemplateColumns: `repeat(${Math.max(1, columns.length)}, minmax(150px, 1fr))` }}>
            {columns.map((col) => {
              const items = (view === "DAY" ? byDay(date) : bookings).filter(col.filter);
              return (
                <div key={col.key} className="rounded-xl border border-slate-200 bg-white p-2">
                  <div className="mb-2 px-1 text-xs font-semibold uppercase text-slate-500">{col.title} <span className="font-normal">({items.length})</span></div>
                  <div className="space-y-2">
                    {items.length === 0 ? <p className="px-1 text-xs text-slate-400">No bookings</p> : items.map(card)}
                  </div>
                </div>
              );
            })}
            {columns.length === 0 && <p className="text-sm text-slate-500">Add staff first (Staff & hours).</p>}
          </div>
        </div>
      )}

      {/* Booking detail */}
      {selected && settings && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/30" onClick={() => setSelected(null)}>
          <div className="h-full w-full max-w-md overflow-auto bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-start justify-between">
              <div>
                <div className="text-xs text-slate-500">{selected.referenceCode} · {selected.source.toLowerCase()}</div>
                <h2 className="text-lg font-semibold text-slate-900">{selected.serviceName}</h2>
                <span className={`mt-1 inline-block rounded border px-2 py-0.5 text-xs ${bookingBadge(selected.status)}`}>{selected.status.replace("_", " ")}</span>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="rounded p-1 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <dl className="space-y-2 text-sm">
              <div><dt className="text-xs text-slate-500">When</dt><dd>{fmtDate(selected.startAt, tz)}, {fmtTime(selected.startAt, tz)} - {fmtTime(selected.endAt, tz)}</dd></div>
              {selected.staffName && <div><dt className="text-xs text-slate-500">Staff</dt><dd>{selected.staffName}</dd></div>}
              <div><dt className="text-xs text-slate-500">Customer</dt><dd>{selected.customerName || "-"} <span className="text-slate-500">+{selected.customerPhone}</span></dd></div>
              {selected.price != null && <div><dt className="text-xs text-slate-500">Price</dt><dd>{selected.price}</dd></div>}
              {selected.notes && <div><dt className="text-xs text-slate-500">Notes</dt><dd>{selected.notes}</dd></div>}
              {selected.rescheduleCount > 0 && <div className="text-xs text-slate-500">Rescheduled {selected.rescheduleCount} time(s)</div>}
              {selected.status === "CANCELLED" && (
                <div className="text-xs text-red-600">Cancelled by {selected.cancelledBy?.toLowerCase()}{selected.cancelReason ? `: ${selected.cancelReason}` : ""}</div>
              )}
              {selected.lastNotifyError && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  WhatsApp message to the customer was not delivered: {selected.lastNotifyError}
                  <div className="mt-1">Usually this means the customer has not messaged you in the last 24 hours.</div>
                </div>
              )}
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              {selected.status === "PENDING" && (
                <button type="button" disabled={busy} onClick={() => void act(() => setBookingStatus(selected.id, "CONFIRMED"))}
                  className="rounded-lg bg-emerald-600 px-3 py-2 text-sm text-white hover:bg-emerald-700">Confirm</button>
              )}
              {["PENDING", "CONFIRMED"].includes(selected.status) && (
                <>
                  <button type="button" disabled={busy} onClick={() => setModal("RESCHEDULE")}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">Reschedule</button>
                  <button type="button" disabled={busy} onClick={() => void act(() => setBookingStatus(selected.id, "COMPLETED"))}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">Completed</button>
                  <button type="button" disabled={busy} onClick={() => void act(() => setBookingStatus(selected.id, "NO_SHOW"))}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">No-show</button>
                  <button type="button" disabled={busy}
                    onClick={() => {
                      const reason = window.prompt("Cancel this booking? Reason (sent to the customer, optional):", "");
                      if (reason === null) return;
                      void act(() => cancelBooking(selected.id, reason));
                    }}
                    className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50">Cancel booking</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {modal && settings && (
        <BookingModal settings={settings} services={services} staff={staff}
          booking={modal === "RESCHEDULE" ? selected : null} initialDate={date}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); setSelected(null); void load(); }} />
      )}
    </div>
  );
}
