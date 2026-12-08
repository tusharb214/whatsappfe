import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, Search, Upload } from "lucide-react";
import ImageUpload from "../../components/ImageUpload";
import TemplatePreview from "../../components/templates/TemplatePreview";
import { apiMessage } from "../../api/superAdminApi";
import { MAX_VIDEO_BYTES, uploadMediaVideo } from "../../api/productMediaApi";
import { component, getTemplates, variablesIn, type WhatsAppTemplate } from "../../api/templateApi";
import { money } from "../../api/walletApi";
import {
  AUDIENCE_LABELS,
  CONTACT_FIELDS,
  createCampaign,
  getCampaign,
  importCsv,
  launchCampaign,
  pickerContacts,
  previewAudience,
  updateCampaign,
  type AudiencePreview,
  type AudienceType,
  type ConsentRule,
  type CsvImportResult,
  type ParamValue,
  type PickerContact,
  type SaveCampaignRequest,
} from "../../api/campaignApi";

const box = "rounded-xl border border-slate-200 bg-white p-5";
const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";
const STEPS = ["Template", "Message", "Audience", "Review & send"];

const emptyParam = (): ParamValue => ({ source: "TEXT", value: "" });

/** Positions (Meta index) of website buttons whose URL ends with {{1}}. */
const urlButtonIndexes = (t: WhatsAppTemplate | undefined) =>
  (component(t ?? ({} as WhatsAppTemplate), "BUTTONS")?.buttons ?? [])
    .map((b, i) => (b.type === "URL" && (b.url ?? "").includes("{{") ? i : -1))
    .filter((i) => i >= 0);

export default function CampaignWizard() {
  const { id } = useParams();
  const editingId = id ? Number(id) : null;
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  // form
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [templateId, setTemplateId] = useState<number | null>(null);
  const [body, setBody] = useState<ParamValue[]>([]);
  const [header, setHeader] = useState<ParamValue>(emptyParam());
  const [buttons, setButtons] = useState<Record<number, ParamValue>>({});
  const [mediaUrl, setMediaUrl] = useState("");
  const [audienceType, setAudienceType] = useState<AudienceType>("ALL_ELIGIBLE");
  const [consent, setConsent] = useState<ConsentRule>("OPTED_IN_ONLY");
  const [orderedWithinDays, setOrderedWithinDays] = useState("");
  const [neverOrdered, setNeverOrdered] = useState(false);
  const [minTotalSpent, setMinTotalSpent] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [csvIds, setCsvIds] = useState<number[]>([]);
  const [csvResult, setCsvResult] = useState<CsvImportResult | null>(null);
  const [countryCode, setCountryCode] = useState("91");
  const [consentNote, setConsentNote] = useState("");
  const [sendMode, setSendMode] = useState<"NOW" | "LATER">("NOW");
  const [scheduleLocal, setScheduleLocal] = useState("");

  // helpers
  const [search, setSearch] = useState("");
  const [picker, setPicker] = useState<PickerContact[]>([]);
  const [preview, setPreview] = useState<AudiencePreview | null>(null);

  const template = useMemo(() => templates.find((t) => t.id === templateId), [templates, templateId]);
  const headerFormat = (component(template ?? ({} as WhatsAppTemplate), "HEADER")?.format ?? "NONE").toUpperCase();
  const bodyText = component(template ?? ({} as WhatsAppTemplate), "BODY")?.text ?? "";
  const bodyVarCount = new Set(variablesIn(bodyText)).size;
  const headerText = component(template ?? ({} as WhatsAppTemplate), "HEADER")?.text ?? "";
  const headerHasVar = headerFormat === "TEXT" && variablesIn(headerText).length > 0;
  const urlIdx = urlButtonIndexes(template);

  useEffect(() => {
    getTemplates({ status: "APPROVED" }).then(setTemplates).catch((e) => setError(apiMessage(e, "Could not load templates.")));
  }, []);

  // Load a draft for editing
  useEffect(() => {
    if (!editingId) return;
    getCampaign(editingId)
      .then((c) => {
        setName(c.name);
        setDescription(c.description ?? "");
        setTemplateId(c.templateId);
        setBody(c.parameters?.body ?? []);
        setHeader(c.parameters?.header ?? emptyParam());
        const b: Record<number, ParamValue> = {};
        (c.parameters?.buttons ?? []).forEach((p) => {
          if (p.index != null) b[p.index] = p;
        });
        setButtons(b);
        setMediaUrl(c.headerMediaUrl ?? "");
        setAudienceType(c.audienceType);
        setConsent(c.audience?.consent ?? "OPTED_IN_ONLY");
        setOrderedWithinDays(c.audience?.orderedWithinDays ? String(c.audience.orderedWithinDays) : "");
        setNeverOrdered(!!c.audience?.neverOrdered);
        setMinTotalSpent(c.audience?.minTotalSpent ? String(c.audience.minTotalSpent) : "");
        if (c.audienceType === "MANUAL") setSelected(c.audience?.contactIds ?? []);
        if (c.audienceType === "CSV") setCsvIds(c.audience?.contactIds ?? []);
      })
      .catch((e) => setError(apiMessage(e, "Could not load the campaign.")));
  }, [editingId]);

  // Keep one input per body variable
  useEffect(() => {
    if (!template) return;
    setBody((prev) => Array.from({ length: bodyVarCount }, (_, i) => prev[i] ?? { source: i === 0 ? "FIELD" : "TEXT", field: "name", fallback: "Customer", value: "" }));
  }, [template, bodyVarCount]);

  const audience = useMemo(
    () => ({
      consent,
      orderedWithinDays: audienceType === "ORDER_FILTER" && orderedWithinDays ? Number(orderedWithinDays) : null,
      neverOrdered: audienceType === "ORDER_FILTER" ? neverOrdered : null,
      minTotalSpent: audienceType === "ORDER_FILTER" && minTotalSpent ? Number(minTotalSpent) : null,
      contactIds: audienceType === "MANUAL" ? selected : audienceType === "CSV" ? csvIds : null,
    }),
    [consent, audienceType, orderedWithinDays, neverOrdered, minTotalSpent, selected, csvIds]
  );

  // Live audience count + cost
  const refreshPreview = useCallback(async () => {
    if (audienceType === "ORDER_FILTER" && !orderedWithinDays && !neverOrdered && !minTotalSpent) {
      setPreview(null);
      return;
    }
    try {
      setPreview(await previewAudience(templateId, audienceType, audience));
    } catch {
      setPreview(null);
    }
  }, [templateId, audienceType, audience, orderedWithinDays, neverOrdered, minTotalSpent]);

  useEffect(() => {
    if (step < 2) return;
    const t = window.setTimeout(() => void refreshPreview(), 400);
    return () => window.clearTimeout(t);
  }, [step, refreshPreview]);

  useEffect(() => {
    if (audienceType !== "MANUAL" || step !== 2) return;
    const t = window.setTimeout(() => {
      pickerContacts(search).then(setPicker).catch(() => setPicker([]));
    }, 300);
    return () => window.clearTimeout(t);
  }, [audienceType, search, step]);

  const buildRequest = (): SaveCampaignRequest => ({
    name: name.trim(),
    description: description.trim() || undefined,
    templateId: templateId as number,
    parameters: {
      body: body.slice(0, bodyVarCount),
      header: headerHasVar ? header : null,
      buttons: urlIdx.map((i) => ({ ...(buttons[i] ?? emptyParam()), index: i })),
    },
    headerMediaUrl: ["IMAGE", "VIDEO", "DOCUMENT"].includes(headerFormat) ? mediaUrl : undefined,
    audienceType,
    audience,
  });

  const stepError = (s: number): string | null => {
    if (s === 0) {
      if (!name.trim()) return "Give the campaign a name.";
      if (!templateId) return "Choose an approved template.";
    }
    if (s === 1) {
      for (let i = 0; i < bodyVarCount; i++) {
        const p = body[i];
        if (!p) return `Fill in variable {{${i + 1}}}.`;
        if (p.source === "TEXT" && !p.value?.trim()) return `Variable {{${i + 1}}}: type the text.`;
        if (p.source === "FIELD" && !p.fallback?.trim()) return `Variable {{${i + 1}}}: add a fallback.`;
      }
      if (headerHasVar && header.source === "TEXT" && !header.value?.trim()) return "Fill in the header variable.";
      if (["IMAGE", "VIDEO"].includes(headerFormat) && !mediaUrl) return `Upload the ${headerFormat.toLowerCase()} to send.`;
      for (const i of urlIdx) {
        const b = buttons[i];
        if (!b || (b.source === "TEXT" && !b.value?.trim())) return "Fill in the website button value.";
      }
    }
    if (s === 2) {
      if (audienceType === "ORDER_FILTER" && !orderedWithinDays && !neverOrdered && !minTotalSpent) return "Choose at least one order filter.";
      if (audienceType === "MANUAL" && selected.length === 0) return "Select at least one contact.";
      if (audienceType === "CSV" && csvIds.length === 0) return "Upload a CSV file.";
      if (preview && preview.eligible === 0) return "No eligible contacts in this audience.";
    }
    return null;
  };

  const next = () => {
    const e = stepError(step);
    if (e) {
      setError(e);
      return;
    }
    setError("");
    setStep(step + 1);
  };

  const save = async (launch: boolean) => {
    for (let s = 0; s < 3; s++) {
      const e = stepError(s);
      if (e) {
        setError(e);
        setStep(s);
        return;
      }
    }
    if (launch && sendMode === "LATER" && !scheduleLocal) {
      setError("Choose the date and time to send.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const saved = editingId ? await updateCampaign(editingId, buildRequest()) : await createCampaign(buildRequest());
      if (launch) {
        const when = sendMode === "LATER" ? new Date(scheduleLocal).toISOString() : undefined;
        await launchCampaign(saved.id, when);
      }
      navigate(`/campaigns/${saved.id}`);
    } catch (e) {
      setError(apiMessage(e, launch ? "Could not launch the campaign." : "Could not save the draft."));
      setBusy(false);
    }
  };

  const onVideo = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_VIDEO_BYTES) {
      setError("Video must be 16 MB or less.");
      return;
    }
    setUploading(true);
    try {
      setMediaUrl(await uploadMediaVideo(file));
    } catch (e) {
      setError(apiMessage(e, "Video upload failed."));
    } finally {
      setUploading(false);
    }
  };

  const onCsv = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const r = await importCsv(file, countryCode, consentNote);
      setCsvResult(r);
      setCsvIds(r.contactIds);
    } catch (e) {
      setError(apiMessage(e, "CSV import failed."));
    } finally {
      setUploading(false);
    }
  };

  // Preview with sample values
  const sampleFor = (p: ParamValue | undefined) =>
    !p ? "" : p.source === "TEXT" ? p.value ?? "" : CONTACT_FIELDS.find((f) => f.key === p.field)?.example ?? p.fallback ?? "";
  const previewBody = bodyText.replace(/\{\{\s*(\d+)\s*\}\}/g, (all, n) => sampleFor(body[Number(n) - 1]) || all);
  const previewHeader = headerText.replace(/\{\{\s*1\s*\}\}/g, sampleFor(header) || "{{1}}");
  const previewButtons = component(template ?? ({} as WhatsAppTemplate), "BUTTONS")?.buttons ?? [];

  const paramEditor = (p: ParamValue | undefined, onChange: (v: ParamValue) => void, label: string, allowFields = true) => {
    const v = p ?? emptyParam();
    return (
      <div className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-[110px_1fr_1fr]">
        <div className="text-xs font-medium text-slate-700">{label}</div>
        <select className={input} value={v.source === "FIELD" ? `FIELD:${v.field}` : "TEXT"}
          onChange={(e) => {
            const val = e.target.value;
            if (val === "TEXT") onChange({ ...v, source: "TEXT" });
            else onChange({ ...v, source: "FIELD", field: val.slice(6), fallback: v.fallback || (val === "FIELD:name" ? "Customer" : "") });
          }}>
          <option value="TEXT">Same text for everyone</option>
          {allowFields && CONTACT_FIELDS.map((f) => <option key={f.key} value={`FIELD:${f.key}`}>{f.label}</option>)}
        </select>
        {v.source === "TEXT" ? (
          <input className={input} placeholder="Text" value={v.value ?? ""} onChange={(e) => onChange({ ...v, value: e.target.value })} />
        ) : (
          <input className={input} placeholder="Fallback if empty" value={v.fallback ?? ""} onChange={(e) => onChange({ ...v, fallback: e.target.value })} />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div>
        <Link to="/campaigns" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
          <ArrowLeft size={14} /> Campaigns
        </Link>
        <h1 className="mt-1 text-xl font-semibold text-slate-900">{editingId ? "Edit campaign" : "New campaign"}</h1>
      </div>

      <ol className="flex flex-wrap gap-2 text-xs">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button type="button" onClick={() => (i < step ? setStep(i) : undefined)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 ${i === step ? "border-emerald-500 bg-emerald-50 text-emerald-700" : i < step ? "border-slate-300 text-slate-700" : "border-slate-200 text-slate-400"}`}>
              {i < step ? <Check size={12} /> : <span>{i + 1}</span>} {s}
            </button>
          </li>
        ))}
      </ol>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          {/* STEP 1 */}
          {step === 0 && (
            <div className={`${box} space-y-4`}>
              <label className="block text-xs text-slate-600">Campaign name
                <input className={input} placeholder="Diwali offer 2026" value={name} onChange={(e) => setName(e.target.value)} maxLength={150} />
              </label>
              <label className="block text-xs text-slate-600">Description (optional)
                <input className={input} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} />
              </label>
              <div>
                <div className="mb-1 text-xs text-slate-600">Approved template</div>
                {templates.length === 0 ? (
                  <p className="text-sm text-slate-500">No approved templates yet. <Link to="/templates" className="underline">Create or sync templates</Link>.</p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {templates.map((t) => (
                      <button key={t.id} type="button" onClick={() => { setTemplateId(t.id); setMediaUrl(""); setButtons({}); }}
                        className={`rounded-lg border p-3 text-left ${templateId === t.id ? "border-emerald-500 ring-2 ring-emerald-200" : "border-slate-200 hover:bg-slate-50"}`}>
                        <div className="text-sm font-medium text-slate-900">{t.name}</div>
                        <div className="text-[11px] text-slate-500">{t.category} · {t.language}{t.headerFormat ? ` · ${t.headerFormat} header` : ""}</div>
                        <div className="mt-1 line-clamp-2 text-xs text-slate-600">{component(t, "BODY")?.text}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 1 && template && (
            <div className={`${box} space-y-4`}>
              {["IMAGE", "VIDEO"].includes(headerFormat) && (
                <div className="text-xs text-slate-600">
                  {headerFormat === "IMAGE" ? "Image to send" : "Video to send (MP4, max 16 MB)"}
                  <div className="mt-1">
                    {headerFormat === "IMAGE" ? (
                      <ImageUpload value={mediaUrl} onChange={setMediaUrl} />
                    ) : (
                      <>
                        <input type="file" accept="video/mp4,video/3gpp" disabled={uploading} onChange={(e) => void onVideo(e.target.files?.[0])} />
                        {uploading ? <span className="ml-2">Uploading...</span> : mediaUrl ? <span className="ml-2 text-emerald-700">Uploaded</span> : null}
                      </>
                    )}
                  </div>
                </div>
              )}
              {headerFormat === "DOCUMENT" && (
                <label className="block text-xs text-slate-600">Document link (https)
                  <input className={input} value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} />
                </label>
              )}
              {headerHasVar && paramEditor(header, setHeader, "Header {{1}}")}
              {bodyVarCount === 0 ? (
                <p className="text-sm text-slate-500">This template has no variables. The same message goes to everyone.</p>
              ) : (
                <div className="space-y-2">
                  <div className="text-xs text-slate-600">Variables: personalise with a contact field, or use the same text for everyone.</div>
                  {body.slice(0, bodyVarCount).map((p, i) =>
                    <div key={i}>{paramEditor(p, (v) => setBody(body.map((b, j) => (j === i ? v : b))), `{{${i + 1}}}`)}</div>
                  )}
                </div>
              )}
              {urlIdx.map((i) => (
                <div key={i}>
                  {paramEditor(buttons[i], (v) => setButtons({ ...buttons, [i]: v }),
                    `Button "${previewButtons[i]?.text ?? ""}" URL end`)}
                </div>
              ))}
            </div>
          )}

          {/* STEP 3 */}
          {step === 2 && (
            <div className={`${box} space-y-4`}>
              <div className="grid gap-2 sm:grid-cols-4">
                {(Object.keys(AUDIENCE_LABELS) as AudienceType[]).map((a) => (
                  <button key={a} type="button" onClick={() => setAudienceType(a)}
                    className={`rounded-lg border px-3 py-2 text-sm ${audienceType === a ? "border-emerald-500 bg-emerald-50 text-emerald-800" : "border-slate-200 text-slate-700 hover:bg-slate-50"}`}>
                    {AUDIENCE_LABELS[a]}
                  </button>
                ))}
              </div>

              {audienceType === "ORDER_FILTER" && (
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="text-xs text-slate-600">Ordered in the last (days)
                    <input className={input} type="number" min={1} value={orderedWithinDays} onChange={(e) => setOrderedWithinDays(e.target.value)} />
                  </label>
                  <label className="text-xs text-slate-600">Spent at least
                    <input className={input} type="number" min={0} value={minTotalSpent} onChange={(e) => setMinTotalSpent(e.target.value)} />
                  </label>
                  <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
                    <input type="checkbox" checked={neverOrdered} onChange={(e) => setNeverOrdered(e.target.checked)} /> Never ordered
                  </label>
                  <p className="text-[11px] text-slate-400 sm:col-span-3">All chosen filters must match. Cancelled orders are not counted.</p>
                </div>
              )}

              {audienceType === "MANUAL" && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input className={`${input} pl-8`} placeholder="Search name or number" value={search} onChange={(e) => setSearch(e.target.value)} />
                    </div>
                    <button type="button" onClick={() => setSelected(Array.from(new Set([...selected, ...picker.filter((p) => p.marketingStatus !== "OPTED_OUT").map((p) => p.id)])))}
                      className="rounded border border-slate-300 px-2 py-2 text-xs">Select shown</button>
                    <button type="button" onClick={() => setSelected([])} className="rounded border border-slate-300 px-2 py-2 text-xs">Clear</button>
                  </div>
                  <div className="text-xs text-slate-500">{selected.length} selected</div>
                  <div className="max-h-72 divide-y divide-slate-100 overflow-auto rounded-lg border border-slate-200">
                    {picker.map((p) => (
                      <label key={p.id} className={`flex items-center justify-between gap-2 px-3 py-2 text-sm ${p.marketingStatus === "OPTED_OUT" ? "opacity-50" : ""}`}>
                        <span className="flex items-center gap-2">
                          <input type="checkbox" disabled={p.marketingStatus === "OPTED_OUT"} checked={selected.includes(p.id)}
                            onChange={(e) => setSelected(e.target.checked ? [...selected, p.id] : selected.filter((x) => x !== p.id))} />
                          {p.name || p.phoneNumber} <span className="text-xs text-slate-400">{p.phoneNumber}</span>
                        </span>
                        <span className="text-[11px] text-slate-500">{p.marketingStatus.replace("_", " ").toLowerCase()}</span>
                      </label>
                    ))}
                    {picker.length === 0 && <p className="p-3 text-xs text-slate-500">No contacts found.</p>}
                  </div>
                </div>
              )}

              {audienceType === "CSV" && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600">
                    CSV with a header row: <b>phone</b> (required), <b>name</b> and <b>opt_in</b> (yes / no) are optional.
                    New numbers are added to Contacts. Rows with opt_in = yes are marked opted in.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs text-slate-600">Country code for numbers without one
                      <input className={input} value={countryCode} onChange={(e) => setCountryCode(e.target.value.replace(/\D/g, ""))} />
                    </label>
                    <label className="text-xs text-slate-600">How did they agree? (stored with opt-ins)
                      <input className={input} placeholder="e.g. Signed up at store counter" value={consentNote} onChange={(e) => setConsentNote(e.target.value)} />
                    </label>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-4 py-3 text-sm text-slate-700 hover:bg-slate-50">
                    <Upload size={16} /> {uploading ? "Importing..." : "Choose CSV file"}
                    <input type="file" accept=".csv,text/csv" className="hidden" disabled={uploading} onChange={(e) => void onCsv(e.target.files?.[0])} />
                  </label>
                  {csvResult && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                      {csvResult.valid} numbers ready ({csvResult.created} new contacts, {csvResult.optedIn} marked opted in)
                      {csvResult.invalid > 0 && `, ${csvResult.invalid} invalid skipped`}
                      {csvResult.duplicates > 0 && `, ${csvResult.duplicates} duplicates skipped`}.
                    </div>
                  )}
                  {!csvResult && csvIds.length > 0 && <div className="text-xs text-slate-600">{csvIds.length} contacts from the earlier upload.</div>}
                </div>
              )}

              <div className="rounded-lg border border-slate-200 p-3">
                <div className="mb-2 text-sm font-medium text-slate-800">Who can receive it</div>
                <label className="flex items-start gap-2 text-sm text-slate-700">
                  <input type="radio" className="mt-1" checked={consent === "OPTED_IN_ONLY"} onChange={() => setConsent("OPTED_IN_ONLY")} />
                  <span>Only contacts who opted in <span className="block text-[11px] text-slate-500">Safest. Best for your WhatsApp quality rating.</span></span>
                </label>
                <label className="mt-2 flex items-start gap-2 text-sm text-slate-700">
                  <input type="radio" className="mt-1" checked={consent === "OPTED_IN_AND_UNKNOWN"} onChange={() => setConsent("OPTED_IN_AND_UNKNOWN")} />
                  <span>Opted in + not asked yet <span className="block text-[11px] text-slate-500">Use only for customers who expect your messages. Many blocks lower your quality rating and sending limit.</span></span>
                </label>
                <p className="mt-2 text-[11px] text-slate-500">Contacts who opted out are never sent to.</p>
              </div>
            </div>
          )}

          {/* STEP 4 */}
          {step === 3 && (
            <div className={`${box} space-y-4`}>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-xs text-slate-500">Campaign</dt><dd className="font-medium">{name}</dd></div>
                <div><dt className="text-xs text-slate-500">Template</dt><dd className="font-medium">{template?.name}</dd></div>
                <div><dt className="text-xs text-slate-500">Audience</dt><dd>{AUDIENCE_LABELS[audienceType]}</dd></div>
                <div><dt className="text-xs text-slate-500">Consent</dt><dd>{consent === "OPTED_IN_ONLY" ? "Opted in only" : "Opted in + not asked yet"}</dd></div>
              </dl>
              {preview && (
                <div className={`rounded-lg border px-4 py-3 text-sm ${preview.walletEnough ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`}>
                  <b>{preview.eligible}</b> contacts will receive it. Estimated cost <b>{money(preview.estimatedCost, preview.walletCurrency)}</b>,
                  wallet balance {money(preview.walletBalance, preview.walletCurrency)}.
                  {!preview.walletEnough && (<> Not enough balance. <Link to="/wallet" className="underline">Recharge the wallet</Link> first.</>)}
                </div>
              )}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm"><input type="radio" checked={sendMode === "NOW"} onChange={() => setSendMode("NOW")} /> Send now</label>
                <label className="flex items-center gap-2 text-sm"><input type="radio" checked={sendMode === "LATER"} onChange={() => setSendMode("LATER")} /> Schedule</label>
                {sendMode === "LATER" && (
                  <input type="datetime-local" className={`${input} max-w-xs`} value={scheduleLocal} onChange={(e) => setScheduleLocal(e.target.value)} />
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busy || (preview !== null && !preview.walletEnough)} onClick={() => void save(true)}
                  className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
                  {busy ? "Working..." : sendMode === "NOW" ? "Send campaign" : "Schedule campaign"}
                </button>
                <button type="button" disabled={busy} onClick={() => void save(false)}
                  className="rounded-lg border border-slate-300 px-5 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-60">
                  Save as draft
                </button>
              </div>
            </div>
          )}

          {step < 3 && (
            <div className="flex gap-2">
              {step > 0 && (
                <button type="button" onClick={() => setStep(step - 1)} className="rounded-lg border border-slate-300 px-5 py-2 text-sm text-slate-700 hover:bg-slate-50">Back</button>
              )}
              <button type="button" onClick={next} className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700">Next</button>
            </div>
          )}
        </div>

        <div className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          {template && (
            <div>
              <div className="mb-2 text-xs font-medium uppercase text-slate-500">Preview (sample values)</div>
              <TemplatePreview headerFormat={headerFormat} headerText={previewHeader} headerMediaUrl={mediaUrl}
                body={previewBody} footer={component(template, "FOOTER")?.text} buttons={previewButtons} />
            </div>
          )}
          {step >= 2 && preview && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <div className="text-xs uppercase text-slate-500">Audience</div>
              <div className="mt-1 text-2xl font-semibold text-slate-900">{preview.eligible}</div>
              <div className="text-xs text-slate-500">will receive it</div>
              <ul className="mt-2 space-y-0.5 text-xs text-slate-600">
                <li>{preview.matched} matched</li>
                <li>{preview.optedIn} opted in · {preview.unknown} not asked · {preview.optedOut} opted out</li>
                {preview.excludedUnknown > 0 && <li>{preview.excludedUnknown} not asked are left out</li>}
                <li>Estimated cost {money(preview.estimatedCost, preview.walletCurrency)}</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
