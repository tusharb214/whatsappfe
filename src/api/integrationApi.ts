import api from "./axios";

export interface StoreIntegration {
  id: number;
  platform: "SHOPIFY" | string;
  name: string;
  storeDomain: string;
  status: "ACTIVE" | "DISABLED" | string;
  defaultCountryCode: string;
  hasAccessToken: boolean;
  hasApiSecret: boolean;
  webhooksRegisteredAt: string | null;
  lastWebhookAt: string | null;
  lastError: string | null;
  createdAt: string;
}

export interface WebhookEventRow {
  id: number;
  topic: string | null;
  status: "RECEIVED" | "PROCESSED" | "FAILED" | "IGNORED" | string;
  error: string | null;
  receivedAt: string;
  processedAt: string | null;
}

export interface ShopifyConnectRequest {
  storeDomain: string;
  accessToken: string;
  apiSecret: string;
  defaultCountryCode: string;
}

export const getIntegrations = async (): Promise<StoreIntegration[]> =>
  (await api.get<StoreIntegration[]>("/integrations")).data;

export const connectShopify = async (
  request: ShopifyConnectRequest
): Promise<StoreIntegration> =>
  (await api.post<StoreIntegration>("/integrations/shopify", request)).data;

export const testIntegration = async (
  id: number
): Promise<{ ok: boolean; shopName?: string; currency?: string; error?: string }> =>
  (await api.post(`/integrations/${id}/test`)).data;

export const reRegisterWebhooks = async (id: number): Promise<StoreIntegration> =>
  (await api.post<StoreIntegration>(`/integrations/${id}/webhooks`)).data;

export const getIntegrationEvents = async (id: number): Promise<WebhookEventRow[]> =>
  (await api.get<WebhookEventRow[]>(`/integrations/${id}/events`)).data;

export const disconnectIntegration = async (id: number): Promise<StoreIntegration> =>
  (await api.delete<StoreIntegration>(`/integrations/${id}`)).data;

/** Backend error message (ResponseStatusException reason), if any. */
export const apiMessage = (err: unknown, fallback: string): string =>
  (err as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;
