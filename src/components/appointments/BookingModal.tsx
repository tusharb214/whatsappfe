import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { apiMessage } from "../../api/superAdminApi";
import {
  createBooking,
  dayKey,
  fmtTime,
  getAvailability,
  rescheduleBooking,
  type AppointmentServiceItem,
  type AppointmentSettings,
  type Booking,
  type Slot,
  type StaffMember,
} from "../../api/appointmentApi";

const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";

interface Props {
  settings: AppointmentSettings;
  services: AppointmentServiceItem[];
  staff: StaffMember[];
  booking?: Booking | null; // given = reschedule
  initialDate?: string;
  onClose: () => void;
  onSaved: () => void;
}

/** New booking (walk-in / phone) or reschedule, from the dashboard. */
export default function BookingModal({ settings, services, staff, booking, initialDate, onClose, onSaved }: Props) {
  const tz = settings.timezone;
  const reschedule = !!booking;
  const activeServices = services.filter((s) => s.active);
  const [serviceId, setServiceId] = useState<number | null>(booking?.serviceId ?? activeServices[0]?.id ?? null);
  const [staffId, setStaffId] = useState<number | null>(booking?.staffId ?? null);
  const [date, setDate] = useState(initialDate ?? dayKey(new Date(), tz));
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState<string>("");
  const [override, setOverride] = useState(false);
  const [manualTime, setManualTime] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const staffForService = useMemo(
    () => staff.filter((s) => s.active && serviceId != null && s.serviceIds.includes(serviceId)),
    [staff, serviceId]
  );

  useEffect(() => {
    setSlot("");
    if (!serviceId || !date || override) {
      setSlots([]);
      return;
    }
    getAvailability(serviceId, date, settings.calendarMode === "STAFF" ? staffId : null)
      .then(setSlots)
      .catch((e) => {
        setSlots([]);
        setError(apiMessage(e, "Could not load free times."));
      });
  }, [serviceId, staffId, date, override, settings.calendarMode]);

  const save = async () => {
    setError("");
    if (!serviceId) return setError("Choose a service.");
    const start = override ? (manualTime ? `${date}T${manualTime}` : "") : slot;
    if (!start) return setError("Choose a time.");
    if (override && settings.calendarMode === "STAFF" && !staffId) return setError("Choose a staff member for a manual time.");
    if (!reschedule && !phone.trim()) return setError("Enter the customer's WhatsApp number with country code.");
    setBusy(true);
    try {
      if (reschedule && booking) {
        await rescheduleBooking(booking.id, start, staffId, override);
      } else {
        await createBooking({
          serviceId,
          staffId: settings.calendarMode === "STAFF" ? staffId : null,
          start,
          customerName: name.trim() || undefined,
          customerPhone: phone.trim(),
          notes: notes.trim() || undefined,
          overrideHours: override,
        });
      }
      onSaved();
    } catch (e) {
      setError(apiMessage(e, "Could not save the booking."));
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            {reschedule ? `Reschedule ${booking?.referenceCode}` : "New booking"}
          </h2>
          <button type="button" onClick={onClose} className="rounded p-1 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
        </div>

        {error && <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

        <div className="space-y-3">
          <label className="block text-xs text-slate-600">Service
            <select className={input} value={serviceId ?? ""} disabled={reschedule}
              onChange={(e) => { setServiceId(Number(e.target.value)); setStaffId(null); }}>
              {activeServices.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.durationMinutes} min)</option>)}
            </select>
          </label>

          {settings.calendarMode === "STAFF" && (
            <label className="block text-xs text-slate-600">Staff
              <select className={input} value={staffId ?? ""} onChange={(e) => setStaffId(e.target.value ? Number(e.target.value) : null)}>
                <option value="">Any available</option>
                {staffForService.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
          )}

          <label className="block text-xs text-slate-600">Date
            <input type="date" className={input} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          {!override ? (
            <div>
              <div className="mb-1 text-xs text-slate-600">Free times</div>
              {slots.length === 0 ? (
                <p className="text-sm text-slate-500">No free times on this day.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {slots.map((s) => (
                    <button key={s.start} type="button" onClick={() => setSlot(s.start)}
                      className={`rounded-lg border px-3 py-1.5 text-sm ${slot === s.start ? "border-emerald-500 bg-emerald-50 text-emerald-800" : "border-slate-300 text-slate-700 hover:bg-slate-50"}`}>
                      {fmtTime(s.start, tz)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <label className="block text-xs text-slate-600">Time ({tz})
              <input type="time" className={input} value={manualTime} onChange={(e) => setManualTime(e.target.value)} />
            </label>
          )}
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} />
            Book outside working hours (time must still be free)
          </label>

          {!reschedule && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs text-slate-600">WhatsApp number (with country code)
                  <input className={input} placeholder="919876543210" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </label>
                <label className="block text-xs text-slate-600">Customer name
                  <input className={input} value={name} onChange={(e) => setName(e.target.value)} />
                </label>
              </div>
              <label className="block text-xs text-slate-600">Notes (optional)
                <input className={input} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </label>
            </>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">Close</button>
          <button type="button" disabled={busy} onClick={() => void save()}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
            {busy ? "Saving..." : reschedule ? "Move booking" : "Book"}
          </button>
        </div>
      </div>
    </div>
  );
}
