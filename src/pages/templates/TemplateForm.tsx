import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import ImageUpload from "../../components/ImageUpload";
import TemplatePreview from "../../components/templates/TemplatePreview";
import { apiMessage } from "../../api/superAdminApi";
import { MAX_VIDEO_BYTES, uploadMediaVideo } from "../../api/productMediaApi";
import {
  LANGUAGE_SUGGESTIONS,
  createTemplate,
  fillVariables,
  variablesIn,
  type ButtonType,
  type HeaderFormat,
  type TemplateButtonInput,
} from "../../api/templateApi";

const box = "rounded-xl border border-slate-200 bg-white p-5";
const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";

const BUTTON_LABELS: Record<ButtonType, string> = {
  QUICK_REPLY: "Quick reply",
  URL: "Visit website",
  PHONE_NUMBER: "Call phone number",
};

export default function TemplateForm() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [language, setLanguage] = useState("en");
  const [category, setCategory] = useState<"MARKETING" | "UTILITY">("MARKETING");
  const [headerFormat, setHeaderFormat] = useState<HeaderFormat>("NONE");
  const [headerText, setHeaderText] = useState("");
  const [headerExample, setHeaderExample] = useState("");
  const [headerMediaUrl, setHeaderMediaUrl] = useState("");
  const [body, setBody] = useState("");
  const [examples, setExamples] = useState<string[]>([]);
  const [footer, setFooter] = useState("");
  const [buttons, setButtons] = useState<TemplateButtonInput[]>([]);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const bodyVars = useMemo(() => variablesIn(body), [body]);
  const headerVars = useMemo(() => variablesIn(headerText), [headerText]);

  // Client-side checks (the server checks again)
  const problems = useMemo(() => {
    const p: string[] = [];
    if (name && !/^[a-z0-9_]+$/.test(name)) p.push("Name: lowercase letters, numbers and _ only.");
    bodyVars.forEach((v, i) => {
      if (v !== String(i + 1)) p.push("Body variables must be {{1}}, {{2}}, ... in order.");
    });
    const t = body.trim();
    if (t.startsWith("{{") || t.endsWith("}}")) p.push("Body cannot start or end with a variable.");
    if (body.length > 1024) p.push("Body is longer than 1024 characters.");
    if (headerFormat === "TEXT" && headerText.length > 60) p.push("Header text is longer than 60 characters.");
    if (headerVars.length > 1 || (headerVars.length === 1 && headerVars[0] !== "1")) p.push("Header can have only {{1}}.");
    if (footer.length > 60) p.push("Footer is longer than 60 characters.");
    if (variablesIn(footer).length) p.push("Footer cannot have variables.");
    buttons.forEach((b) => {
      if (b.text.length > 25) p.push(`Button "${b.text}" is longer than 25 characters.`);
    });
    return Array.from(new Set(p));
  }, [name, body, bodyVars, headerFormat, headerText, headerVars, footer, buttons]);

  const setExample = (i: number, v: string) => {
    const next = [...examples];
    next[i] = v;
    setExamples(next);
  };

  const addButton = (type: ButtonType, text = "") => {
    if (buttons.length >= 10) return;
    setButtons([...buttons, { type, text }]);
  };
  const updateButton = (i: number, patch: Partial<TemplateButtonInput>) =>
    setButtons(buttons.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  const hasOptOut = buttons.some((b) => b.type === "QUICK_REPLY" && /stop|unsubscribe/i.test(b.text));

  const onVideo = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_VIDEO_BYTES) {
      setError("Video must be 16 MB or less.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      setHeaderMediaUrl(await uploadMediaVideo(file));
    } catch (e) {
      setError(apiMessage(e, "Video upload failed."));
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    setError("");
    if (problems.length) {
      setError(problems[0]);
      return;
    }
    setBusy(true);
    try {
      const t = await createTemplate({
        name: name.trim(),
        language: language.trim(),
        category,
        headerFormat,
        headerText: headerFormat === "TEXT" ? headerText : undefined,
        headerExample: headerFormat === "TEXT" && headerVars.length ? headerExample : undefined,
        headerMediaUrl: headerFormat === "IMAGE" || headerFormat === "VIDEO" ? headerMediaUrl : undefined,
        body,
        bodyExamples: bodyVars.map((_, i) => examples[i] ?? ""),
        footer: footer.trim() || undefined,
        buttons: buttons.map((b) => ({ ...b, text: b.text.trim() })),
      });
      navigate(`/templates/${t.id}`, { state: { justCreated: true } });
    } catch (e) {
      setError(apiMessage(e, "Could not submit the template."));
    } finally {
      setBusy(false);
    }
  };

  const previewHeader = headerFormat === "TEXT" ? fillVariables(headerText, [headerExample]) : undefined;
  const previewBody = fillVariables(body, examples);

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div>
        <Link to="/templates" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
          <ArrowLeft size={14} /> Templates
        </Link>
        <h1 className="mt-1 text-xl font-semibold text-slate-900">New template</h1>
        <p className="text-sm text-slate-500">Submitted to Meta for approval. Approval usually takes a few minutes, sometimes up to 24 hours.</p>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <div className={`${box} grid gap-3 sm:grid-cols-3`}>
            <label className="text-xs text-slate-600 sm:col-span-3">Template name
              <input className={input} placeholder="diwali_offer_2026" value={name}
                onChange={(e) => setName(e.target.value.toLowerCase().replace(/\s+/g, "_"))} />
              <span className="mt-1 block text-[11px] text-slate-400">Lowercase letters, numbers and _ only. Customers do not see it.</span>
            </label>
            <label className="text-xs text-slate-600">Category
              <select className={input} value={category} onChange={(e) => setCategory(e.target.value as "MARKETING" | "UTILITY")}>
                <option value="MARKETING">Marketing (offers, campaigns)</option>
                <option value="UTILITY">Utility (order updates, reminders)</option>
              </select>
            </label>
            <label className="text-xs text-slate-600">Language
              <input className={input} list="tpl-langs" value={language} onChange={(e) => setLanguage(e.target.value)} />
              <datalist id="tpl-langs">
                {LANGUAGE_SUGGESTIONS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
              </datalist>
            </label>
          </div>

          {/* Header */}
          <div className={`${box} space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold text-slate-900">Header <span className="text-xs font-normal text-slate-400">(optional)</span></h2>
              <div className="flex gap-1 text-xs">
                {(["NONE", "TEXT", "IMAGE", "VIDEO"] as HeaderFormat[]).map((f) => (
                  <button key={f} type="button" onClick={() => { setHeaderFormat(f); setHeaderMediaUrl(""); }}
                    className={`rounded border px-2.5 py-1 ${headerFormat === f ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-300 text-slate-600"}`}>
                    {f === "NONE" ? "None" : f.charAt(0) + f.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>
            {headerFormat === "TEXT" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs text-slate-600">Header text (max 60, may use {"{{1}}"})
                  <input className={input} maxLength={60} value={headerText} onChange={(e) => setHeaderText(e.target.value)} />
                </label>
                {headerVars.length > 0 && (
                  <label className="text-xs text-slate-600">Sample for {"{{1}}"}
                    <input className={input} value={headerExample} onChange={(e) => setHeaderExample(e.target.value)} />
                  </label>
                )}
              </div>
            )}
            {headerFormat === "IMAGE" && (
              <div className="text-xs text-slate-600">
                Sample image (Meta reviews it; you can send a different image per campaign)
                <div className="mt-1"><ImageUpload value={headerMediaUrl} onChange={setHeaderMediaUrl} /></div>
              </div>
            )}
            {headerFormat === "VIDEO" && (
              <label className="block text-xs text-slate-600">Sample video (MP4, max 16 MB)
                <input type="file" accept="video/mp4,video/3gpp" className="mt-1 block text-sm" disabled={uploading}
                  onChange={(e) => void onVideo(e.target.files?.[0])} />
                {uploading && <span className="text-slate-500">Uploading...</span>}
                {headerMediaUrl && !uploading && <span className="text-emerald-700">Uploaded</span>}
              </label>
            )}
          </div>

          {/* Body */}
          <div className={`${box} space-y-3`}>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">Body</h2>
              <button type="button" onClick={() => setBody(`${body}{{${bodyVars.length + 1}}}`)}
                className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50">
                + Add variable {`{{${bodyVars.length + 1}}}`}
              </button>
            </div>
            <textarea className={input} rows={6} maxLength={1024} placeholder="Hi {{1}}, enjoy {{2}} off on all products this Diwali!"
              value={body} onChange={(e) => setBody(e.target.value)} />
            <div className="text-right text-[11px] text-slate-400">{body.length}/1024</div>
            {bodyVars.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2">
                {bodyVars.map((v, i) => (
                  <label key={i} className="text-xs text-slate-600">Sample for {`{{${v}}}`}
                    <input className={input} placeholder={i === 0 ? "e.g. Rahul" : "e.g. 20%"} value={examples[i] ?? ""}
                      onChange={(e) => setExample(i, e.target.value)} />
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className={box}>
            <label className="text-xs text-slate-600">Footer (optional, max 60)
              <input className={input} maxLength={60} placeholder="Reply STOP to unsubscribe" value={footer} onChange={(e) => setFooter(e.target.value)} />
            </label>
          </div>

          {/* Buttons */}
          <div className={`${box} space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold text-slate-900">Buttons <span className="text-xs font-normal text-slate-400">(optional, max 10)</span></h2>
              <div className="flex flex-wrap gap-1 text-xs">
                {category === "MARKETING" && !hasOptOut && (
                  <button type="button" onClick={() => addButton("QUICK_REPLY", "Stop promotions")}
                    className="rounded border border-emerald-300 bg-emerald-50 px-2 py-1 text-emerald-700">+ Opt-out button</button>
                )}
                {(Object.keys(BUTTON_LABELS) as ButtonType[]).map((t) => (
                  <button key={t} type="button" onClick={() => addButton(t)}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-slate-700 hover:bg-slate-50">
                    <Plus size={11} /> {BUTTON_LABELS[t]}
                  </button>
                ))}
              </div>
            </div>
            {category === "MARKETING" && !hasOptOut && (
              <p className="text-[11px] text-amber-700">Recommended: add an opt-out button so customers can stop promotions. Tapping it marks them opted out.</p>
            )}
            {buttons.map((b, i) => (
              <div key={i} className="grid items-end gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-[140px_1fr_1fr_auto]">
                <div className="text-xs font-medium text-slate-700">{BUTTON_LABELS[b.type]}</div>
                <label className="text-xs text-slate-600">Button text (max 25)
                  <input className={input} maxLength={25} value={b.text} onChange={(e) => updateButton(i, { text: e.target.value })} />
                </label>
                {b.type === "URL" && (
                  <div className="grid gap-2">
                    <label className="text-xs text-slate-600">Website URL (may end with {"{{1}}"})
                      <input className={input} placeholder="https://yourshop.in/offer" value={b.url ?? ""} onChange={(e) => updateButton(i, { url: e.target.value })} />
                    </label>
                    {variablesIn(b.url).length > 0 && (
                      <label className="text-xs text-slate-600">Sample full URL
                        <input className={input} placeholder="https://yourshop.in/offer/diwali" value={b.urlExample ?? ""}
                          onChange={(e) => updateButton(i, { urlExample: e.target.value })} />
                      </label>
                    )}
                  </div>
                )}
                {b.type === "PHONE_NUMBER" && (
                  <label className="text-xs text-slate-600">Phone (with country code)
                    <input className={input} placeholder="+919876543210" value={b.phoneNumber ?? ""} onChange={(e) => updateButton(i, { phoneNumber: e.target.value })} />
                  </label>
                )}
                {b.type === "QUICK_REPLY" && <div />}
                <button type="button" title="Remove" onClick={() => setButtons(buttons.filter((_, j) => j !== i))}
                  className="rounded p-2 text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>

          {problems.length > 0 && (
            <ul className="list-disc rounded-lg border border-amber-200 bg-amber-50 px-8 py-3 text-xs text-amber-800">
              {problems.map((p) => <li key={p}>{p}</li>)}
            </ul>
          )}

          <div className="flex gap-2">
            <button type="button" disabled={busy || uploading || !name || !body} onClick={() => void submit()}
              className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
              {busy ? "Submitting..." : "Submit to Meta"}
            </button>
            <Link to="/templates" className="rounded-lg border border-slate-300 px-5 py-2 text-sm text-slate-700 hover:bg-slate-50">Cancel</Link>
          </div>
        </div>

        <div className="lg:sticky lg:top-4 lg:self-start">
          <div className="mb-2 text-xs font-medium uppercase text-slate-500">Preview</div>
          <TemplatePreview headerFormat={headerFormat} headerText={previewHeader} headerMediaUrl={headerMediaUrl}
            body={previewBody} footer={footer} buttons={[...buttons].sort((a, b) => (a.type === "QUICK_REPLY" ? 0 : 1) - (b.type === "QUICK_REPLY" ? 0 : 1))} />
        </div>
      </div>
    </div>
  );
}
