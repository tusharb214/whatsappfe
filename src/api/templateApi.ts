import api from "./axios";

export type TemplateStatus = "APPROVED" | "PENDING" | "REJECTED" | "PAUSED" | "DISABLED" | "DELETED" | string;

export interface TemplateComponent {
  type: "HEADER" | "BODY" | "FOOTER" | "BUTTONS" | string;
  format?: string;
  text?: string;
  example?: Record<string, unknown>;
  buttons?: { type: string; text: string; url?: string; phone_number?: string }[];
}

export interface WhatsAppTemplate {
  id: number;
  metaTemplateId: string | null;
  name: string;
  language: string;
  category: string;
  status: TemplateStatus;
  rejectedReason: string | null;
  qualityRating: string | null;
  headerFormat: string | null;
  bodyParamCount: number;
  hasMarketingOptOut: boolean;
  components: TemplateComponent[];
  lastSyncedAt: string | null;
  updatedAt: string | null;
}

export type HeaderFormat = "NONE" | "TEXT" | "IMAGE" | "VIDEO";
export type ButtonType = "QUICK_REPLY" | "URL" | "PHONE_NUMBER";

export interface TemplateButtonInput {
  type: ButtonType;
  text: string;
  url?: string;
  urlExample?: string;
  phoneNumber?: string;
}

export interface CreateTemplateRequest {
  name: string;
  language: string;
  category: "MARKETING" | "UTILITY";
  headerFormat: HeaderFormat;
  headerText?: string;
  headerExample?: string;
  headerMediaUrl?: string;
  body: string;
  bodyExamples: string[];
  footer?: string;
  buttons: TemplateButtonInput[];
}

export const getTemplates = async (params?: { status?: string; category?: string }) =>
  (await api.get<WhatsAppTemplate[]>("/templates", { params })).data;
export const getTemplate = async (id: number) => (await api.get<WhatsAppTemplate>(`/templates/${id}`)).data;
export const syncTemplates = async () =>
  (await api.post<{ synced: number; markedDeleted: number; message: string }>("/templates/sync")).data;
export const createTemplate = async (body: CreateTemplateRequest) =>
  (await api.post<WhatsAppTemplate>("/templates", body)).data;
export const deleteTemplate = async (id: number) => {
  await api.delete(`/templates/${id}`);
};

/* ---------------- helpers ---------------- */

export const statusBadgeClass = (s: string) =>
  s === "APPROVED"
    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : s === "PENDING" || s === "IN_APPEAL"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : s === "REJECTED" || s === "DISABLED"
        ? "bg-red-50 text-red-700 border-red-200"
        : s === "PAUSED"
          ? "bg-orange-50 text-orange-700 border-orange-200"
          : "bg-slate-50 text-slate-600 border-slate-200";

/** Variable names in order of appearance, e.g. "Hi {{1}} {{2}}" -> ["1", "2"]. */
export const variablesIn = (text: string | undefined) => {
  const out: string[] = [];
  const re = /\{\{\s*([^{}\s]+)\s*\}\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text ?? "")) !== null) out.push(m[1]);
  return out;
};

/** Replaces {{n}} with sample values for the preview. */
export const fillVariables = (text: string | undefined, values: string[]) =>
  (text ?? "").replace(/\{\{\s*(\d+)\s*\}\}/g, (all, n) => values[Number(n) - 1]?.trim() || all);

export const component = (t: WhatsAppTemplate, type: string) =>
  Array.isArray(t.components) ? t.components.find((c) => c.type === type) : undefined;

/** Common Meta language codes (any valid code can be typed). */
export const LANGUAGE_SUGGESTIONS = [
  { code: "en", label: "English" },
  { code: "en_US", label: "English (US)" },
  { code: "en_GB", label: "English (UK)" },
  { code: "hi", label: "Hindi" },
  { code: "mr", label: "Marathi" },
  { code: "gu", label: "Gujarati" },
  { code: "ta", label: "Tamil" },
  { code: "te", label: "Telugu" },
  { code: "kn", label: "Kannada" },
  { code: "bn", label: "Bengali" },
  { code: "ml", label: "Malayalam" },
  { code: "pa", label: "Punjabi" },
  { code: "ur", label: "Urdu" },
  { code: "ar", label: "Arabic" },
];
