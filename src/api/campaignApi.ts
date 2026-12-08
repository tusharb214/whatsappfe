import api from "./axios";

export type AudienceType = "ALL_ELIGIBLE" | "ORDER_FILTER" | "MANUAL" | "CSV";
export type ConsentRule = "OPTED_IN_ONLY" | "OPTED_IN_AND_UNKNOWN";
export type CampaignStatus = "DRAFT" | "SCHEDULED" | "RUNNING" | "PAUSED" | "COMPLETED" | "CANCELLED" | string;

export interface ParamValue {
  source: "FIELD" | "TEXT";
  field?: string;
  value?: string;
  fallback?: string;
  index?: number;
}

export interface CampaignParameters {
  body: ParamValue[];
  header?: ParamValue | null;
  buttons?: ParamValue[];
}

export interface CampaignAudience {
  consent: ConsentRule;
  orderedWithinDays?: number | null;
  neverOrdered?: boolean | null;
  minTotalSpent?: number | null;
  contactIds?: number[] | null;
}

export interface SaveCampaignRequest {
  name: string;
  description?: string;
  templateId: number;
  parameters: CampaignParameters;
  headerMediaUrl?: string;
  audienceType: AudienceType;
  audience: CampaignAudience;
}

export interface Campaign {
  id: number;
  name: string;
  description: string | null;
  templateId: number;
  templateName: string;
  templateCategory: string;
  parameters: CampaignParameters | null;
  headerMediaUrl: string | null;
  audienceType: AudienceType;
  audience: CampaignAudience | null;
  status: CampaignStatus;
  scheduledAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  pausedReason: string | null;
  totalTargeted: number;
  createdAt: string | null;
  // list only
  sent?: number;
  delivered?: number;
  read?: number;
  failed?: number;
}

export interface CampaignDetail extends Campaign {
  counts: Record<string, number>;
  sentTotal: number;
  deliveredTotal: number;
  charged: number;
  retryableFailed: number;
  errors: { code: string; message: string | null; count: number }[];
}

export interface Recipient {
  id: number;
  contactId: number;
  contactName: string | null;
  phoneNumber: string;
  status: string;
  attempts: number;
  errorCode: string | null;
  errorMessage: string | null;
  sentAt: string | null;
  deliveredAt: string | null;
  readAt: string | null;
  failedAt: string | null;
}

export interface AudiencePreview {
  matched: number;
  optedIn: number;
  unknown: number;
  optedOut: number;
  eligible: number;
  excludedUnknown: number;
  estimatedCost: number;
  walletBalance: number;
  walletCurrency: string;
  walletEnough: boolean;
}

export interface PickerContact {
  id: number;
  name: string | null;
  phoneNumber: string;
  marketingStatus: string;
}

export interface CsvImportResult {
  contactIds: number[];
  valid: number;
  created: number;
  invalid: number;
  duplicates: number;
  optedIn: number;
}

export const getCampaigns = async () => (await api.get<Campaign[]>("/campaigns")).data;
export const getCampaign = async (id: number) => (await api.get<CampaignDetail>(`/campaigns/${id}`)).data;
export const getRecipients = async (id: number, status: string, page: number, size = 50) =>
  (await api.get<{ items: Recipient[]; total: number; page: number; size: number }>(`/campaigns/${id}/recipients`, {
    params: { status: status || undefined, page, size },
  })).data;
export const createCampaign = async (body: SaveCampaignRequest) => (await api.post<CampaignDetail>("/campaigns", body)).data;
export const updateCampaign = async (id: number, body: SaveCampaignRequest) =>
  (await api.put<CampaignDetail>(`/campaigns/${id}`, body)).data;
export const deleteCampaign = async (id: number) => {
  await api.delete(`/campaigns/${id}`);
};
export const previewAudience = async (templateId: number | null, audienceType: AudienceType, audience: CampaignAudience) =>
  (await api.post<AudiencePreview>("/campaigns/preview-audience", { templateId, audienceType, audience })).data;
export const launchCampaign = async (id: number, scheduledAt?: string) =>
  (await api.post<CampaignDetail>(`/campaigns/${id}/launch`, { scheduledAt: scheduledAt || null })).data;
export const pauseCampaign = async (id: number) => (await api.post<CampaignDetail>(`/campaigns/${id}/pause`)).data;
export const resumeCampaign = async (id: number) => (await api.post<CampaignDetail>(`/campaigns/${id}/resume`)).data;
export const retryFailedCampaign = async (id: number) => (await api.post<CampaignDetail>(`/campaigns/${id}/retry-failed`)).data;
export const cancelCampaign = async (id: number) => (await api.post<CampaignDetail>(`/campaigns/${id}/cancel`)).data;
export const pickerContacts = async (search: string) =>
  (await api.get<PickerContact[]>("/campaigns/contacts", { params: { search } })).data;
export const importCsv = async (file: File, defaultCountryCode: string, consentNote: string) => {
  const form = new FormData();
  form.append("file", file, file.name);
  form.append("defaultCountryCode", defaultCountryCode);
  form.append("consentNote", consentNote);
  return (await api.post<CsvImportResult>("/campaigns/import-csv", form, {
    headers: { "Content-Type": "multipart/form-data" },
  })).data;
};

/* ---------------- helpers ---------------- */

export const CONTACT_FIELDS: { key: string; label: string; example: string }[] = [
  { key: "name", label: "Contact name", example: "Rahul" },
  { key: "phone", label: "Phone number", example: "919876543210" },
  { key: "email", label: "Email", example: "rahul@mail.com" },
  { key: "totalOrders", label: "Total orders", example: "3" },
  { key: "totalSpent", label: "Total spent", example: "1499.00" },
  { key: "lastOrderDate", label: "Last order date", example: "2026-12-01" },
];

export const campaignStatusBadge = (s: string) =>
  s === "RUNNING"
    ? "bg-sky-50 text-sky-700 border-sky-200"
    : s === "COMPLETED"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : s === "SCHEDULED"
        ? "bg-violet-50 text-violet-700 border-violet-200"
        : s === "PAUSED"
          ? "bg-amber-50 text-amber-700 border-amber-200"
          : s === "CANCELLED"
            ? "bg-red-50 text-red-700 border-red-200"
            : "bg-slate-50 text-slate-600 border-slate-200";

export const recipientStatusLabel: Record<string, string> = {
  QUEUED: "Queued",
  SENDING: "Sending",
  SENT: "Sent",
  DELIVERED: "Delivered",
  READ: "Read",
  FAILED: "Failed",
  SKIPPED_OPTED_OUT: "Skipped",
  CANCELLED: "Cancelled",
};

export const AUDIENCE_LABELS: Record<AudienceType, string> = {
  ALL_ELIGIBLE: "All eligible contacts",
  ORDER_FILTER: "Order-based filter",
  MANUAL: "Pick contacts",
  CSV: "Upload CSV",
};
