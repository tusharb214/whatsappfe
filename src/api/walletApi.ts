import api from "./axios";

/* =========================================
   ORGANIZATION SIDE
   ========================================= */

export interface WalletSummary {
  organizationId: number;
  balance: number;
  currency: string;
  lowBalanceThreshold: number | null;
  creditLimit: number;
  low: boolean;
  blocked: boolean;
  monthSpent: number;
  monthMessages: number;
  rechargeEnabled: boolean;
  minRecharge: number | null;
  maxRecharge: number | null;
  updatedAt: string | null;
}

export interface WalletTransaction {
  id: number;
  type: "RECHARGE" | "DEBIT" | "ADJUSTMENT" | string;
  amount: number;
  balanceAfter: number;
  metaCost?: number | null;
  category: string | null;
  countryPrefix: string | null;
  recipient: string | null;
  whatsappMessageId: string | null;
  razorpayPaymentId: string | null;
  note: string | null;
  createdAt: string | null;
}

export interface TransactionPage {
  items: WalletTransaction[];
  page: number;
  size: number;
  total: number;
}

export interface OrgRate {
  countryPrefix: string;
  category: string;
  price: number;
  currency: string;
  special: boolean;
}

export interface RechargeOrder {
  razorpayOrderId: string;
  amount: number;
  amountPaise: number;
  currency: string;
  keyId: string;
  organizationName: string | null;
}

export const getWallet = async () => (await api.get<WalletSummary>("/wallet")).data;
export const getWalletTransactions = async (page = 0, size = 50) =>
  (await api.get<TransactionPage>("/wallet/transactions", { params: { page, size } })).data;
export const getWalletRates = async () => (await api.get<OrgRate[]>("/wallet/rates")).data;
export const createRechargeOrder = async (amount: number) =>
  (await api.post<RechargeOrder>("/wallet/recharge-orders", { amount })).data;
export const verifyRecharge = async (body: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}) => (await api.post<WalletSummary>("/wallet/recharge-orders/verify", body)).data;

/* =========================================
   SUPER ADMIN
   ========================================= */

const sa = "/super-admin";

export type PriceMode = "FIXED" | "MARKUP_PERCENT" | "FIXED_MARGIN";

export interface RateCard {
  id: number;
  countryPrefix: string;
  category: string;
  metaCost: number;
  metaCostAuto: boolean;
  metaCostSyncedAt: string | null;
  metaCostSampleVolume: number | null;
  priceMode: PriceMode;
  markupValue: number | null;
  fixedPrice: number;
  /** Effective price charged now (computed from the mode). */
  sellPrice: number;
  margin: number;
  currency: string;
  active: boolean;
  notes: string | null;
  updatedAt: string | null;
}

export interface RateCardRequest {
  countryPrefix: string;
  category: string;
  metaCost: number;
  sellPrice?: number;
  currency?: string;
  active: boolean;
  notes?: string;
  priceMode: PriceMode;
  markupValue?: number;
  metaCostAuto: boolean;
}

export interface RateOverride {
  id: number;
  countryPrefix: string;
  category: string;
  priceMode: PriceMode;
  markupValue: number | null;
  metaCost: number | null;
  sellPrice: number;
}

export interface RechargeOrderRow {
  id: number;
  amount: number;
  currency: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  status: string;
  createdAt: string | null;
  paidAt: string | null;
}

export interface WalletDetail extends WalletSummary {
  organizationName: string | null;
  transactions: WalletTransaction[];
  overrides: RateOverride[];
  rechargeOrders: RechargeOrderRow[];
}

export interface ReportRow {
  organizationId: number;
  organizationName: string;
  balance: number;
  recharged: number;
  adjusted: number;
  charged: number;
  metaCost: number;
  profit: number;
  messages: number;
  unpricedMessages: number;
  actualMetaCost: number;
  actualProfit: number;
}

export interface CategoryRow {
  category: string;
  messages: number;
  charged: number;
  metaCost: number;
  profit: number;
  actualMetaCost: number;
  actualProfit: number;
}

export interface WalletReport {
  from: string;
  to: string;
  currency: string;
  totals: {
    recharged: number;
    charged: number;
    metaCost: number;
    profit: number;
    messages: number;
    unpricedMessages: number;
    walletBalances: number;
    actualMetaCost: number;
    actualProfit: number;
  };
  organizations: ReportRow[];
  categories: CategoryRow[];
  metaCostLastSyncAt: string | null;
  metaCostLastSyncResult: string | null;
}

export interface UnpricedUsage {
  countryPrefix: string;
  category: string;
  currency: string | null;
  volume: number;
  cost: number;
  metaCostPerMessage: number | null;
}

export interface MetaCostStatus {
  lastSyncAt: string | null;
  lastSyncResult: string | null;
  windowDays: number;
  unpriced: UnpricedUsage[];
}

export interface MetaCostSyncResult {
  ok: boolean;
  message: string;
  accounts?: number;
  accountsOk?: number;
  rateCardRowsUpdated?: number;
}

export const getRateCards = async () => (await api.get<RateCard[]>(`${sa}/rate-cards`)).data;
export const createRateCard = async (r: RateCardRequest) => (await api.post<RateCard[]>(`${sa}/rate-cards`, r)).data;
export const updateRateCard = async (id: number, r: RateCardRequest) =>
  (await api.put<RateCard[]>(`${sa}/rate-cards/${id}`, r)).data;
export const deleteRateCard = async (id: number) => (await api.delete<RateCard[]>(`${sa}/rate-cards/${id}`)).data;

export const getOrgWallet = async (orgId: number) =>
  (await api.get<WalletDetail>(`${sa}/organizations/${orgId}/wallet`)).data;
export const adjustOrgWallet = async (orgId: number, amount: number, note: string) =>
  (await api.post<WalletDetail>(`${sa}/organizations/${orgId}/wallet/adjust`, { amount, note })).data;
export const updateOrgWalletSettings = async (
  orgId: number,
  lowBalanceThreshold: number | null,
  creditLimit: number
) => (await api.put<WalletDetail>(`${sa}/organizations/${orgId}/wallet/settings`, { lowBalanceThreshold, creditLimit })).data;
export const saveRateOverride = async (
  orgId: number,
  r: { countryPrefix: string; category: string; priceMode: PriceMode; sellPrice?: number; markupValue?: number }
) =>
  (await api.put<RateOverride[]>(`${sa}/organizations/${orgId}/rate-overrides`, r)).data;
export const deleteRateOverride = async (orgId: number, overrideId: number) =>
  (await api.delete<RateOverride[]>(`${sa}/organizations/${orgId}/rate-overrides/${overrideId}`)).data;

export const getMetaCostStatus = async () => (await api.get<MetaCostStatus>(`${sa}/meta-cost/status`)).data;
export const syncMetaCost = async () => (await api.post<MetaCostSyncResult>(`${sa}/meta-cost/sync`)).data;

export const getWalletReport = async (from?: string, to?: string) =>
  (await api.get<WalletReport>(`${sa}/wallet-report`, { params: { from: from || undefined, to: to || undefined } })).data;

/* =========================================
   HELPERS
   ========================================= */

/** Meta's pricing categories, offered as suggestions (any code can be typed). */
export const META_CATEGORY_SUGGESTIONS = ["MARKETING", "UTILITY", "AUTHENTICATION", "AUTHENTICATION_INTERNATIONAL", "SERVICE"];

export const money = (value: number | null | undefined, currency = "INR", digits = 2) => {
  const n = Number(value ?? 0);
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: Math.max(digits, 4),
    }).format(n);
  } catch {
    return `${currency} ${n.toFixed(digits)}`;
  }
};

export const PRICE_MODE_LABELS: Record<PriceMode, string> = {
  MARKUP_PERCENT: "Markup % on Meta cost",
  FIXED_MARGIN: "Fixed margin on Meta cost",
  FIXED: "Fixed price",
};

/** Same formula as the backend (WalletService.price). */
export const computePrice = (mode: PriceMode, markup: number | null | undefined, fixed: number | null | undefined, metaCost: number | null | undefined) => {
  const m = Number(metaCost ?? 0);
  const v = Number(markup ?? 0);
  if (mode === "MARKUP_PERCENT") return Math.round(m * (1 + v / 100) * 10000) / 10000;
  if (mode === "FIXED_MARGIN") return Math.round((m + v) * 10000) / 10000;
  return Number(fixed ?? 0);
};

export const modeSummary = (mode: PriceMode, markup: number | null | undefined, currency = "INR") =>
  mode === "MARKUP_PERCENT" ? `Meta + ${Number(markup ?? 0)}%` : mode === "FIXED_MARGIN" ? `Meta + ${money(markup, currency)}` : "Fixed";

export const countryLabel = (prefix: string) => (prefix === "*" ? "All other countries" : `+${prefix}`);

export const typeBadge = (t: string) =>
  t === "RECHARGE"
    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : t === "DEBIT"
      ? "bg-slate-50 text-slate-700 border-slate-200"
      : "bg-amber-50 text-amber-700 border-amber-200";

/* =========================================
   RAZORPAY CHECKOUT
   ========================================= */

interface RazorpaySuccess {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

type RazorpayCtor = new (options: Record<string, unknown>) => {
  open: () => void;
  on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
};

const loadCheckout = (): Promise<RazorpayCtor> =>
  new Promise((resolve, reject) => {
    const w = window as unknown as { Razorpay?: RazorpayCtor };
    if (w.Razorpay) return resolve(w.Razorpay);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("Razorpay did not load")));
    script.onerror = () => reject(new Error("Could not load Razorpay. Check your internet connection."));
    document.body.appendChild(script);
  });

/** Opens Razorpay Checkout; resolves with the payment details, rejects if closed or failed. */
export const openRazorpayCheckout = async (
  order: RechargeOrder,
  prefill: { name?: string; email?: string }
): Promise<RazorpaySuccess> => {
  const Razorpay = await loadCheckout();
  return new Promise((resolve, reject) => {
    const rzp = new Razorpay({
      key: order.keyId,
      order_id: order.razorpayOrderId,
      amount: order.amountPaise,
      currency: order.currency,
      name: "SiteGenius",
      description: `Wallet recharge${order.organizationName ? " - " + order.organizationName : ""}`,
      prefill,
      theme: { color: "#059669" },
      handler: (resp: RazorpaySuccess) => resolve(resp),
      modal: { ondismiss: () => reject(new Error("Payment window closed")) },
    });
    // A failed attempt stays inside Razorpay's window so the user can retry;
    // closing the window rejects.
    rzp.open();
  });
};
