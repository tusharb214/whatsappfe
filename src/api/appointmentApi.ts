import api from "./axios";

/* All times from the server are ISO strings with the business's offset, e.g. 2026-12-10T10:00+05:30. */

export type CalendarMode = "STAFF" | "SHARED";
export type BookingStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED" | "NO_SHOW";

export interface AppointmentSettings {
  calendarMode: CalendarMode;
  timezone: string;
  currency: string | null;
  slotIntervalMinutes: number;
  minNoticeMinutes: number;
  maxDaysAhead: number;
  autoConfirm: boolean;
  bookingKeywords: string | null;
  welcomeText: string | null;
  confirmationEnabled: boolean;
  confirmationText: string | null;
  pendingText: string | null;
  allowCancel: boolean;
  cancelCutoffHours: number;
  allowReschedule: boolean;
  rescheduleCutoffHours: number;
}

export interface SettingsResponse {
  configured: boolean;
  settings: AppointmentSettings | null;
  timezones: string[];
}

export interface AppointmentServiceItem {
  id: number;
  name: string;
  description: string | null;
  durationMinutes: number;
  bufferMinutes: number;
  price: number | null;
  capacity: number | null;
  active: boolean;
  sortOrder: number;
}

export interface StaffMember {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  userId: number | null;
  active: boolean;
  sortOrder: number;
  serviceIds: number[];
}

export interface HoursRow {
  dayOfWeek: number; // 1 = Monday ... 7 = Sunday
  startTime: string; // "09:00"
  endTime: string;
}

export interface TimeOff {
  id: number;
  staffId: number | null;
  staffName: string | null;
  startAt: string;
  endAt: string;
  reason: string | null;
}

export interface Booking {
  id: number;
  referenceCode: string;
  contactId: number | null;
  customerName: string | null;
  customerPhone: string;
  serviceId: number;
  serviceName: string;
  durationMinutes: number;
  staffId: number | null;
  staffName: string | null;
  startAt: string;
  endAt: string;
  status: BookingStatus;
  source: string;
  price: number | null;
  notes: string | null;
  rescheduleCount: number;
  cancelReason: string | null;
  cancelledBy: string | null;
  lastNotifyError: string | null;
  createdAt: string;
}

export interface Slot {
  start: string;
  staffIds: number[];
}

const b = "/appointments";

export const getAppointmentSettings = async () => (await api.get<SettingsResponse>(`${b}/settings`)).data;
export const saveAppointmentSettings = async (s: AppointmentSettings) =>
  (await api.put<AppointmentSettings>(`${b}/settings`, s)).data;

export const getAppointmentServices = async () => (await api.get<AppointmentServiceItem[]>(`${b}/services`)).data;
export const saveAppointmentService = async (id: number | null, body: Partial<AppointmentServiceItem>) =>
  (id ? await api.put<AppointmentServiceItem[]>(`${b}/services/${id}`, body) : await api.post<AppointmentServiceItem[]>(`${b}/services`, body)).data;
export const deleteAppointmentService = async (id: number) =>
  (await api.delete<AppointmentServiceItem[]>(`${b}/services/${id}`)).data;

export const getStaff = async () => (await api.get<StaffMember[]>(`${b}/staff`)).data;
export const saveStaff = async (id: number | null, body: Partial<StaffMember>) =>
  (id ? await api.put<StaffMember[]>(`${b}/staff/${id}`, body) : await api.post<StaffMember[]>(`${b}/staff`, body)).data;
export const deleteStaff = async (id: number) => (await api.delete<StaffMember[]>(`${b}/staff/${id}`)).data;
export const getLinkableUsers = async () =>
  (await api.get<{ id: number; name: string; email: string }[]>(`${b}/users`)).data;

export const getHours = async (staffId: number | null) =>
  (await api.get<HoursRow[]>(`${b}/hours`, { params: { staffId: staffId ?? undefined } })).data;
export const saveHours = async (staffId: number | null, rows: HoursRow[]) =>
  (await api.put<HoursRow[]>(`${b}/hours`, rows, { params: { staffId: staffId ?? undefined } })).data;

export const getTimeOff = async () => (await api.get<TimeOff[]>(`${b}/time-off`)).data;
export const addTimeOff = async (body: { staffId: number | null; startAt: string; endAt: string; reason?: string }) =>
  (await api.post<TimeOff[]>(`${b}/time-off`, body)).data;
export const deleteTimeOff = async (id: number) => (await api.delete<TimeOff[]>(`${b}/time-off/${id}`)).data;

export const getAvailability = async (serviceId: number, date: string, staffId?: number | null) =>
  (await api.get<Slot[]>(`${b}/availability`, { params: { serviceId, date, staffId: staffId ?? undefined } })).data;

export const getBookings = async (params: { from?: string; to?: string; status?: string; staffId?: number | null }) =>
  (await api.get<Booking[]>(`${b}/bookings`, { params: { ...params, staffId: params.staffId ?? undefined, status: params.status || undefined } })).data;
export const createBooking = async (body: {
  serviceId: number;
  staffId: number | null;
  start: string;
  customerName?: string;
  customerPhone?: string;
  contactId?: number | null;
  notes?: string;
  overrideHours?: boolean;
}) => (await api.post<Booking>(`${b}/bookings`, body)).data;
export const setBookingStatus = async (id: number, status: "CONFIRMED" | "COMPLETED" | "NO_SHOW") =>
  (await api.post<Booking>(`${b}/bookings/${id}/status`, { status })).data;
export const cancelBooking = async (id: number, reason?: string) =>
  (await api.post<Booking>(`${b}/bookings/${id}/cancel`, { reason })).data;
export const rescheduleBooking = async (id: number, start: string, staffId: number | null, overrideHours = false) =>
  (await api.post<Booking>(`${b}/bookings/${id}/reschedule`, { start, staffId, overrideHours })).data;

/* ---------------- helpers ---------------- */

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const bookingBadge = (s: string) =>
  s === "CONFIRMED"
    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : s === "PENDING"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : s === "COMPLETED"
        ? "bg-sky-50 text-sky-700 border-sky-200"
        : s === "NO_SHOW"
          ? "bg-orange-50 text-orange-700 border-orange-200"
          : "bg-red-50 text-red-700 border-red-200";

/** Formats an ISO time in the business's time zone. */
export const fmtTime = (iso: string, timeZone?: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone });
export const fmtDate = (iso: string, timeZone?: string) =>
  new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone });

/** YYYY-MM-DD of an instant in the business's time zone. */
export const dayKey = (iso: string | Date, timeZone?: string) => {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  return parts; // en-CA gives YYYY-MM-DD
};

export const addDays = (ymd: string, n: number) => {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
};
