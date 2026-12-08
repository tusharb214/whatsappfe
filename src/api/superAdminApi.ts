import api from "./axios";

export type PaymentState = "PAID" | "DUE_SOON" | "OVERDUE" | "NOT_SET";

export interface OrgOverview {
  id: number;
  name: string;
  email: string;
  status: "APPROVED" | "PENDING" | "SUSPENDED" | "REJECTED" | string;
  createdAt: string | null;
  usersTotal: number;
  usersEnabled: number;
  usersActive30d: number;
  whatsappConnected: boolean;
  lastActivityAt: string | null;
  lastPaidOn: string | null;
  planName: string | null;
  amount: number | null;
  currency: string | null;
  billingCycle: string | null;
  nextDueDate: string | null;
  paymentState: PaymentState;
}

export interface Summary {
  organizations: { total: number; approved: number; pending: number; suspended: number; rejected: number };
  users: { total: number; enabled: number; activeLast30Days: number };
  revenueThisMonth: number;
  payments: Record<PaymentState, number>;
  needsAttention: OrgOverview[];
}

export interface PlatformFeature {
  id: number;
  code: string;
  name: string;
  description: string | null;
  apiPatterns: string | null;
  uiPaths: string | null;
  defaultEnabled: boolean;
  active: boolean;
  organizationsEnabled: number;
  createdAt: string | null;
}

export interface FeatureRequest {
  code: string;
  name: string;
  description?: string;
  apiPatterns?: string;
  uiPaths?: string;
  defaultEnabled: boolean;
  active: boolean;
}

export interface OrgFeature {
  featureId: number;
  code: string;
  name: string;
  description: string | null;
  active: boolean;
  enabled: boolean;
  source: "ORGANIZATION" | "DEFAULT";
  updatedAt: string | null;
}

export interface OrgUser {
  id: number;
  name: string;
  email: string;
  role: string;
  status: "ACTIVE" | "INACTIVE" | string;
  lastLoginAt: string | null;
  createdAt: string | null;
}

export interface OrgSubscription {
  planName?: string | null;
  amount?: number | null;
  currency?: string | null;
  billingCycle?: string | null;
  startDate?: string | null;
  nextDueDate?: string | null;
  notes?: string | null;
  updatedAt?: string | null;
  paymentState: PaymentState;
}

export interface OrgPayment {
  id: number;
  amount: number;
  currency: string;
  paidOn: string;
  method: string | null;
  reference: string | null;
  periodFrom: string | null;
  periodTo: string | null;
  notes: string | null;
  createdAt: string | null;
}

export interface OrgDetail {
  id: number;
  name: string;
  email: string;
  status: string;
  createdAt: string | null;
  users: OrgUser[];
  whatsappNumbers: { id: number; phoneNumber: string; status: string }[];
  usage: { contacts: number; conversations: number; messagesLast30Days: number; ordersLast30Days: number; ordersTotal: number };
  subscription: OrgSubscription;
  payments: OrgPayment[];
  features: OrgFeature[];
}

export interface SubscriptionRequest {
  planName?: string;
  amount?: number | null;
  currency?: string;
  billingCycle?: string;
  startDate?: string;
  nextDueDate?: string;
  notes?: string;
}

export interface PaymentRequest {
  amount: number;
  currency?: string;
  paidOn?: string;
  method?: string;
  reference?: string;
  periodFrom?: string;
  periodTo?: string;
  notes?: string;
  moveNextDueDate?: boolean;
}

const base = "/super-admin";

export const getSummary = async () => (await api.get<Summary>(`${base}/summary`)).data;
export const getOrganizations = async () => (await api.get<OrgOverview[]>(`${base}/organizations`)).data;
export const getOrganization = async (id: number) => (await api.get<OrgDetail>(`${base}/organizations/${id}`)).data;
export const setOrganizationStatus = async (id: number, status: string) =>
  (await api.put<OrgDetail>(`${base}/organizations/${id}/status`, { status })).data;

export const getFeatures = async () => (await api.get<PlatformFeature[]>(`${base}/features`)).data;
export const createFeature = async (r: FeatureRequest) => (await api.post<PlatformFeature>(`${base}/features`, r)).data;
export const updateFeature = async (id: number, r: FeatureRequest) =>
  (await api.put<PlatformFeature>(`${base}/features/${id}`, r)).data;
export const deleteFeature = async (id: number) => {
  await api.delete(`${base}/features/${id}`);
};
export const setFeatureForAll = async (id: number, enabled: boolean) =>
  (await api.put(`${base}/features/${id}/all-organizations`, { enabled })).data;
export const setOrganizationFeature = async (orgId: number, featureId: number, enabled: boolean) =>
  (await api.put<OrgFeature[]>(`${base}/organizations/${orgId}/features/${featureId}`, { enabled })).data;

export const setUserStatus = async (userId: number, status: string) =>
  (await api.put(`${base}/users/${userId}/status`, { status })).data;

export const saveSubscription = async (orgId: number, r: SubscriptionRequest) =>
  (await api.put<OrgSubscription>(`${base}/organizations/${orgId}/subscription`, r)).data;
export const addPayment = async (orgId: number, r: PaymentRequest) =>
  (await api.post<OrgDetail>(`${base}/organizations/${orgId}/payments`, r)).data;
export const deletePayment = async (orgId: number, paymentId: number) =>
  (await api.delete<OrgDetail>(`${base}/organizations/${orgId}/payments/${paymentId}`)).data;

export const apiMessage = (err: unknown, fallback: string): string =>
  (err as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;

export const paymentLabel: Record<PaymentState, string> = {
  PAID: "Paid",
  DUE_SOON: "Due soon",
  OVERDUE: "Overdue",
  NOT_SET: "Not set",
};

export const paymentBadge = (s: PaymentState | string) =>
  s === "PAID"
    ? "bg-emerald-50 text-emerald-700"
    : s === "DUE_SOON"
    ? "bg-amber-50 text-amber-700"
    : s === "OVERDUE"
    ? "bg-red-50 text-red-700"
    : "bg-slate-100 text-slate-600";

export const statusBadge = (s: string) =>
  s === "APPROVED" || s === "ACTIVE"
    ? "bg-emerald-50 text-emerald-700"
    : s === "SUSPENDED" || s === "REJECTED" || s === "INACTIVE"
    ? "bg-red-50 text-red-700"
    : "bg-amber-50 text-amber-700";
