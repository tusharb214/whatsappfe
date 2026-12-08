import api from "./axios";

export interface PlatformSettings {
  razorpayKeyId: string | null;
  razorpayMode: "TEST" | "LIVE" | "UNKNOWN" | null;
  razorpayKeySecretSet: boolean;
  razorpayWebhookSecretSet: boolean;
  walletMinRecharge: string | null;
  walletMaxRecharge: string | null;
  walletCurrency: string | null;
  walletCurrencyInUse: string;
  webhookUrl: string | null;
  metaCostWindowDays: string | null;
  metaCostWindowDaysInUse: number;
  metaCostLastSyncAt: string | null;
  metaCostLastSyncResult: string | null;
  consentStopKeywords: string | null;
  consentStartKeywords: string | null;
  consentStopKeywordsInUse: string;
  consentStartKeywordsInUse: string;
  consentStopReply: string | null;
  consentStartReply: string | null;
  campaignSendRatePerSecond: string | null;
  campaignSendRateInUse: number;
  encryptionReady: boolean;
  rechargeReady: boolean;
  updatedAt: Record<string, string | null>;
}

/**
 * Fields left undefined are not changed. Secrets: empty = keep; use the clear flags
 * to remove. Numbers / currency: "" removes the value.
 */
export interface PlatformSettingsSave {
  razorpayKeyId?: string;
  razorpayKeySecret?: string;
  clearRazorpayKeySecret?: boolean;
  razorpayWebhookSecret?: string;
  clearRazorpayWebhookSecret?: boolean;
  walletMinRecharge?: string;
  walletMaxRecharge?: string;
  walletCurrency?: string;
  metaCostWindowDays?: string;
  consentStopKeywords?: string;
  consentStartKeywords?: string;
  consentStopReply?: string;
  consentStartReply?: string;
  campaignSendRatePerSecond?: string;
}

const base = "/super-admin/platform-settings";

export const getPlatformSettings = async () => (await api.get<PlatformSettings>(base)).data;
export const savePlatformSettings = async (body: PlatformSettingsSave) =>
  (await api.put<PlatformSettings>(base, body)).data;
export const testRazorpay = async () =>
  (await api.post<{ ok: boolean; message: string }>(`${base}/test-razorpay`)).data;
