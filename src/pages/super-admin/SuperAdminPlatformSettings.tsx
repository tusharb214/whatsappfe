import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Copy, KeyRound, ShieldAlert } from "lucide-react";
import { apiMessage } from "../../api/superAdminApi";
import {
  getPlatformSettings,
  savePlatformSettings,
  testRazorpay,
  type PlatformSettings,
} from "../../api/platformSettingsApi";

const box = "rounded-xl border border-slate-200 bg-white p-5";
const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";

const when = (v: string | null | undefined) =>
  v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : null;

export default function SuperAdminPlatformSettings() {
  const [s, setS] = useState<PlatformSettings | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [test, setTest] = useState<{ ok: boolean; message: string } | null>(null);

  // form
  const [keyId, setKeyId] = useState("");
  const [keySecret, setKeySecret] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [minRecharge, setMinRecharge] = useState("");
  const [maxRecharge, setMaxRecharge] = useState("");
  const [currency, setCurrency] = useState("");
  const [windowDays, setWindowDays] = useState("");
  const [stopWords, setStopWords] = useState("");
  const [startWords, setStartWords] = useState("");
  const [stopReply, setStopReply] = useState("");
  const [startReply, setStartReply] = useState("");
  const [sendRate, setSendRate] = useState("");

  const apply = (d: PlatformSettings) => {
    setS(d);
    setKeyId(d.razorpayKeyId ?? "");
    setKeySecret("");
    setWebhookSecret("");
    setMinRecharge(d.walletMinRecharge ?? "");
    setMaxRecharge(d.walletMaxRecharge ?? "");
    setCurrency(d.walletCurrency ?? "");
    setWindowDays(d.metaCostWindowDays ?? "");
    setStopWords(d.consentStopKeywords ?? "");
    setStartWords(d.consentStartKeywords ?? "");
    setStopReply(d.consentStopReply ?? "");
    setStartReply(d.consentStartReply ?? "");
    setSendRate(d.campaignSendRatePerSecond ?? "");
  };

  const load = useCallback(async () => {
    try {
      apply(await getPlatformSettings());
      setError("");
    } catch (e) {
      setError(apiMessage(e, "Could not load platform settings."));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (action: () => Promise<void>, ok: string) => {
    setError("");
    setNotice("");
    setTest(null);
    setBusy(true);
    try {
      await action();
      setNotice(ok);
    } catch (e) {
      setError(apiMessage(e, "Could not save."));
    } finally {
      setBusy(false);
    }
  };

  const saveRazorpay = () =>
    run(async () => {
      apply(await savePlatformSettings({
        razorpayKeyId: keyId.trim(),
        razorpayKeySecret: keySecret || undefined,
        razorpayWebhookSecret: webhookSecret || undefined,
      }));
    }, "Razorpay settings saved. They apply within 30 seconds.");

  const saveWallet = () =>
    run(async () => {
      apply(await savePlatformSettings({
        walletMinRecharge: minRecharge.trim(),
        walletMaxRecharge: maxRecharge.trim(),
        walletCurrency: currency.trim(),
      }));
    }, "Recharge settings saved.");

  const saveMetaCost = () =>
    run(async () => {
      apply(await savePlatformSettings({ metaCostWindowDays: windowDays.trim() }));
    }, "Meta cost setting saved. It applies from the next sync.");

  const saveCampaignSpeed = () =>
    run(async () => {
      apply(await savePlatformSettings({ campaignSendRatePerSecond: sendRate.trim() }));
    }, "Campaign speed saved.");

  const saveConsent = () =>
    run(async () => {
      apply(await savePlatformSettings({
        consentStopKeywords: stopWords,
        consentStartKeywords: startWords,
        consentStopReply: stopReply,
        consentStartReply: startReply,
      }));
    }, "Consent settings saved.");

  const clearSecret = (which: "key" | "webhook") => {
    if (!window.confirm(which === "key" ? "Remove the saved Key Secret? Online recharge will stop." : "Remove the saved Webhook Secret?")) return;
    void run(async () => {
      apply(await savePlatformSettings(which === "key" ? { clearRazorpayKeySecret: true } : { clearRazorpayWebhookSecret: true }));
    }, "Secret removed.");
  };

  const runTest = async () => {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      setTest(await testRazorpay());
    } catch (e) {
      setTest({ ok: false, message: apiMessage(e, "Test failed.") });
    } finally {
      setBusy(false);
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Copied.");
    } catch {
      setNotice("Select the URL and copy it manually.");
    }
  };

  if (!s) {
    return <div className="p-6 text-sm text-slate-500">{error || "Loading..."}</div>;
  }

  const savedBadge = (set: boolean, key: string) =>
    set ? (
      <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
        <CheckCircle2 size={13} /> Saved{when(s.updatedAt[key]) ? ` on ${when(s.updatedAt[key])}` : ""}
      </span>
    ) : (
      <span className="text-xs text-slate-500">Not saved</span>
    );

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Platform settings</h1>
        <p className="text-sm text-slate-500">
          SiteGenius' own Razorpay account for wallet recharges, and recharge limits. Secrets are stored encrypted and are never shown again after saving.
        </p>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

      {!s.encryptionReady && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <ShieldAlert size={16} className="mt-0.5 shrink-0" />
          APP_ENCRYPTION_KEY is missing or invalid in the server .env, so secrets cannot be saved. Fix it on the server and restart the backend.
        </div>
      )}

      {/* Razorpay */}
      <div className={`${box} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-semibold text-slate-900"><KeyRound size={16} /> Razorpay (wallet recharges)</h2>
          <div className="flex items-center gap-2 text-xs">
            {s.razorpayMode && (
              <span className={`rounded border px-2 py-0.5 ${s.razorpayMode === "LIVE" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-amber-200 bg-amber-50 text-amber-700"}`}>
                {s.razorpayMode === "LIVE" ? "Live mode" : s.razorpayMode === "TEST" ? "Test mode" : "Unknown mode"}
              </span>
            )}
            <span className={`rounded border px-2 py-0.5 ${s.rechargeReady ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-50 text-slate-600"}`}>
              {s.rechargeReady ? "Online recharge ON" : "Online recharge OFF"}
            </span>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <label className="text-xs text-slate-600">Key ID
            <input className={input} placeholder="rzp_test_..." value={keyId} onChange={(e) => setKeyId(e.target.value)} autoComplete="off" />
            <span className="mt-1 block text-[11px] text-slate-400">Public. Leave empty and save to remove.</span>
          </label>
          <label className="text-xs text-slate-600">Key Secret
            <input className={input} type="password" autoComplete="new-password"
              placeholder={s.razorpayKeySecretSet ? "Saved - type only to replace" : "Paste the key secret"}
              value={keySecret} onChange={(e) => setKeySecret(e.target.value)} />
            <span className="mt-1 flex items-center justify-between">
              {savedBadge(s.razorpayKeySecretSet, "RAZORPAY_KEY_SECRET")}
              {s.razorpayKeySecretSet && (
                <button type="button" disabled={busy} onClick={() => clearSecret("key")} className="text-[11px] text-red-600 hover:underline">Remove</button>
              )}
            </span>
          </label>
          <label className="text-xs text-slate-600">Webhook Secret
            <input className={input} type="password" autoComplete="new-password"
              placeholder={s.razorpayWebhookSecretSet ? "Saved - type only to replace" : "Same secret as in Razorpay webhook"}
              value={webhookSecret} onChange={(e) => setWebhookSecret(e.target.value)} />
            <span className="mt-1 flex items-center justify-between">
              {savedBadge(s.razorpayWebhookSecretSet, "RAZORPAY_WEBHOOK_SECRET")}
              {s.razorpayWebhookSecretSet && (
                <button type="button" disabled={busy} onClick={() => clearSecret("webhook")} className="text-[11px] text-red-600 hover:underline">Remove</button>
              )}
            </span>
          </label>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          <div className="mb-1 font-medium text-slate-800">Webhook URL (Razorpay Dashboard → Settings → Webhooks)</div>
          {s.webhookUrl ? (
            <div className="flex flex-wrap items-center gap-2">
              <code className="break-all rounded bg-white px-2 py-1 text-slate-800">{s.webhookUrl}</code>
              <button type="button" onClick={() => void copy(s.webhookUrl!)}
                className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 hover:bg-slate-100">
                <Copy size={12} /> Copy
              </button>
            </div>
          ) : (
            <span>PUBLIC_BASE_URL is not set on the server.</span>
          )}
          <div className="mt-1">Events: <b>payment.captured</b> and <b>order.paid</b>. Use the same secret as the Webhook Secret above.</div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={busy} onClick={() => void saveRazorpay()}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
            Save Razorpay settings
          </button>
          <button type="button" disabled={busy || !s.rechargeReady} onClick={() => void runTest()}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            Test connection
          </button>
          {test && (
            <span className={`text-sm ${test.ok ? "text-emerald-700" : "text-red-600"}`}>{test.message}</span>
          )}
        </div>
      </div>

      {/* Recharge limits */}
      <div className={`${box} space-y-4`}>
        <h2 className="font-semibold text-slate-900">Recharge limits</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <label className="text-xs text-slate-600">Minimum recharge
            <input className={input} type="number" min={1} step="1" placeholder="Empty = no minimum" value={minRecharge}
              onChange={(e) => setMinRecharge(e.target.value)} />
          </label>
          <label className="text-xs text-slate-600">Maximum recharge
            <input className={input} type="number" min={1} step="1" placeholder="Empty = no maximum" value={maxRecharge}
              onChange={(e) => setMaxRecharge(e.target.value)} />
          </label>
          <label className="text-xs text-slate-600">Wallet currency
            <input className={input} maxLength={3} placeholder={`Empty = ${s.walletCurrencyInUse}`} value={currency}
              onChange={(e) => setCurrency(e.target.value.toUpperCase())} />
            <span className="mt-1 block text-[11px] text-slate-400">In use now: {s.walletCurrencyInUse}</span>
          </label>
        </div>
        <button type="button" disabled={busy} onClick={() => void saveWallet()}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
          Save recharge limits
        </button>
      </div>

      {/* Meta cost sync */}
      <div className={`${box} space-y-4`}>
        <h2 className="font-semibold text-slate-900">Meta cost sync</h2>
        <p className="text-xs text-slate-500">
          Every night the platform reads what Meta actually billed each connected WhatsApp account and updates the rate card's Meta cost.
          {s.metaCostLastSyncAt ? ` Last sync: ${when(s.metaCostLastSyncAt)}. ${s.metaCostLastSyncResult ?? ""}` : " Not synced yet."}
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          <label className="text-xs text-slate-600">Average Meta cost over the last (days)
            <input className={input} type="number" min={1} max={90} step="1" placeholder={`Empty = ${s.metaCostWindowDaysInUse}`}
              value={windowDays} onChange={(e) => setWindowDays(e.target.value)} />
            <span className="mt-1 block text-[11px] text-slate-400">In use now: {s.metaCostWindowDaysInUse} days</span>
          </label>
        </div>
        <button type="button" disabled={busy} onClick={() => void saveMetaCost()}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
          Save
        </button>
      </div>

      {/* Campaign speed */}
      <div className={`${box} space-y-4`}>
        <h2 className="font-semibold text-slate-900">Campaign sending speed</h2>
        <p className="text-xs text-slate-500">
          Messages per second for all running campaigns together. Meta allows up to 80 per second per number; a lower speed is gentler on quality ratings.
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          <label className="text-xs text-slate-600">Messages per second (1-80)
            <input className={input} type="number" min={1} max={80} placeholder={`Empty = ${s.campaignSendRateInUse}`}
              value={sendRate} onChange={(e) => setSendRate(e.target.value)} />
            <span className="mt-1 block text-[11px] text-slate-400">In use now: {s.campaignSendRateInUse}</span>
          </label>
        </div>
        <button type="button" disabled={busy} onClick={() => void saveCampaignSpeed()}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
          Save
        </button>
      </div>

      {/* Marketing consent */}
      <div className={`${box} space-y-4`}>
        <h2 className="font-semibold text-slate-900">Marketing consent (all organizations)</h2>
        <p className="text-xs text-slate-500">
          When a customer sends one of these words on WhatsApp (whole message, any case), they are opted out of or into marketing.
          Tapping a template button with one of the stop words also opts them out. Comma separated.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-xs text-slate-600">Stop words
            <input className={input} placeholder={`Empty = ${s.consentStopKeywordsInUse}`} value={stopWords} onChange={(e) => setStopWords(e.target.value)} />
            <span className="mt-1 block text-[11px] text-slate-400">In use: {s.consentStopKeywordsInUse}</span>
          </label>
          <label className="text-xs text-slate-600">Start words
            <input className={input} placeholder={`Empty = ${s.consentStartKeywordsInUse}`} value={startWords} onChange={(e) => setStartWords(e.target.value)} />
            <span className="mt-1 block text-[11px] text-slate-400">In use: {s.consentStartKeywordsInUse}</span>
          </label>
          <label className="text-xs text-slate-600">Reply after opting out (empty = no reply)
            <textarea className={input} rows={2} maxLength={1000} placeholder="You will no longer receive offers. Reply START to subscribe again."
              value={stopReply} onChange={(e) => setStopReply(e.target.value)} />
          </label>
          <label className="text-xs text-slate-600">Reply after opting in (empty = no reply)
            <textarea className={input} rows={2} maxLength={1000} placeholder="You are subscribed to offers. Reply STOP anytime to unsubscribe."
              value={startReply} onChange={(e) => setStartReply(e.target.value)} />
          </label>
        </div>
        <button type="button" disabled={busy} onClick={() => void saveConsent()}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
          Save consent settings
        </button>
      </div>
    </div>
  );
}
