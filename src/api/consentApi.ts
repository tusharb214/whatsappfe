import api from "./axios";

export type MarketingStatus = "UNKNOWN" | "OPTED_IN" | "OPTED_OUT";

export interface ContactConsent {
  contactId: number;
  status: MarketingStatus;
  source: string | null;
  optInAt: string | null;
  optOutAt: string | null;
}

export interface ConsentHistoryItem {
  previousStatus: string;
  resultingStatus: string;
  source: string;
  result: string;
  text: string | null;
  occurredAt: string | null;
}

export interface ContactConsentDetail extends ContactConsent {
  history: ConsentHistoryItem[];
}

export const getConsentMap = async () => {
  const rows = (await api.get<ContactConsent[]>("/marketing-consent/contacts")).data;
  const map: Record<number, ContactConsent> = {};
  rows.forEach((r) => (map[r.contactId] = r));
  return map;
};

export const getContactConsent = async (contactId: number) =>
  (await api.get<ContactConsentDetail>(`/contacts/${contactId}/marketing-status`)).data;

export const setContactConsent = async (contactId: number, status: "OPTED_IN" | "OPTED_OUT", note?: string) =>
  (await api.put<ContactConsentDetail>(`/contacts/${contactId}/marketing-status`, { status, note })).data;

export const consentLabel: Record<MarketingStatus, string> = {
  OPTED_IN: "Opted in",
  OPTED_OUT: "Opted out",
  UNKNOWN: "Unknown",
};

export const consentBadge = (s: string | undefined) =>
  s === "OPTED_IN"
    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : s === "OPTED_OUT"
      ? "bg-red-50 text-red-700 border-red-200"
      : "bg-slate-50 text-slate-600 border-slate-200";

export const sourceLabel = (s: string | null | undefined) =>
  ({
    ADMIN: "Marked by admin",
    ADMIN_OPT_IN: "Marked by admin",
    CSV_IMPORT: "CSV import",
    WHATSAPP_STOP: "Replied STOP",
    WHATSAPP_START: "Replied START",
    TEMPLATE_OPT_OUT_BUTTON: "Tapped opt-out button",
    META_131050: "Stopped marketing in WhatsApp",
    CHECKOUT: "Store checkout",
    REGISTRATION: "Store registration",
    LOGIN: "Store login",
    ACCOUNT_SETTINGS: "Store account settings",
    PREFERENCE_PAGE: "Preference page",
  })[s ?? ""] ?? (s || "");
