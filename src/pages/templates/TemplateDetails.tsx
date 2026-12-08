import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, RefreshCw, Trash2 } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import TemplatePreview from "../../components/templates/TemplatePreview";
import { apiMessage } from "../../api/superAdminApi";
import {
  component,
  deleteTemplate,
  getTemplate,
  statusBadgeClass,
  syncTemplates,
  type WhatsAppTemplate,
} from "../../api/templateApi";

const box = "rounded-xl border border-slate-200 bg-white p-5";
const when = (v: string | null) => (v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "-");

/** Sample values Meta stored with the template, used to fill the preview. */
const bodyExamples = (t: WhatsAppTemplate): string[] => {
  const ex = component(t, "BODY")?.example as { body_text?: string[][] } | undefined;
  return ex?.body_text?.[0] ?? [];
};
/** Sample image/video Meta stored (a Meta-hosted URL after sync; may expire after some time). */
const headerSampleUrl = (t: WhatsAppTemplate): string | undefined => {
  const ex = component(t, "HEADER")?.example as { header_handle?: string[] } | undefined;
  const v = ex?.header_handle?.[0];
  return v && /^https?:\/\//.test(v) ? v : undefined;
};
const headerExample = (t: WhatsAppTemplate): string => {
  const ex = component(t, "HEADER")?.example as { header_text?: string[] } | undefined;
  return ex?.header_text?.[0] ?? "";
};

export default function TemplateDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const [t, setT] = useState<WhatsAppTemplate | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(
    (location.state as { justCreated?: boolean } | null)?.justCreated ? "Submitted to Meta. The status updates automatically when Meta decides." : ""
  );
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setT(await getTemplate(Number(id)));
      setError("");
    } catch (e) {
      setError(apiMessage(e, "Could not load the template."));
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const refresh = async () => {
    setBusy(true);
    setError("");
    try {
      await syncTemplates();
      await load();
      setNotice("Status refreshed from Meta.");
    } catch (e) {
      setError(apiMessage(e, "Refresh failed."));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!t || !window.confirm(`Delete "${t.name}" at Meta? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await deleteTemplate(t.id);
      navigate("/templates");
    } catch (e) {
      setError(apiMessage(e, "Delete failed."));
      setBusy(false);
    }
  };

  if (!t) {
    return <div className="p-6 text-sm text-slate-500">{error || "Loading..."}</div>;
  }

  const header = component(t, "HEADER");
  const body = component(t, "BODY");
  const footer = component(t, "FOOTER");
  const buttons = component(t, "BUTTONS")?.buttons ?? [];
  const samples = bodyExamples(t);
  const fill = (text: string | undefined, values: string[]) =>
    (text ?? "").replace(/\{\{\s*(\d+)\s*\}\}/g, (all, n) => values[Number(n) - 1] || all);

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/templates" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
            <ArrowLeft size={14} /> Templates
          </Link>
          <h1 className="mt-1 text-xl font-semibold text-slate-900">{t.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className={`rounded border px-2 py-0.5 ${statusBadgeClass(t.status)}`}>{t.status}</span>
            <span>{t.category}</span>
            <span>{t.language}</span>
            {t.qualityRating && <span>Quality: {t.qualityRating}</span>}
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" disabled={busy} onClick={() => void refresh()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-60">
            <RefreshCw size={14} /> Refresh status
          </button>
          {isAdmin && t.status !== "DELETED" && (
            <button type="button" disabled={busy} onClick={() => void remove()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-60">
              <Trash2 size={14} /> Delete
            </button>
          )}
        </div>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}
      {t.status === "REJECTED" && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Meta rejected this template{t.rejectedReason ? `: ${t.rejectedReason}` : ""}. Create a new one with changed wording (names cannot be reused right away).
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className={`${box} space-y-4 text-sm`}>
          {header && (
            <div>
              <div className="text-xs uppercase text-slate-500">Header ({header.format})</div>
              <div className="mt-1 text-slate-800">
                {header.format === "TEXT"
                  ? header.text
                  : `Sample ${header.format?.toLowerCase()} below was sent to Meta for review. The actual ${header.format?.toLowerCase()} is chosen per campaign.`}
              </div>
            </div>
          )}
          <div>
            <div className="text-xs uppercase text-slate-500">Body ({t.bodyParamCount} variable{t.bodyParamCount === 1 ? "" : "s"})</div>
            <div className="mt-1 whitespace-pre-wrap text-slate-800">{body?.text}</div>
          </div>
          {footer && (
            <div>
              <div className="text-xs uppercase text-slate-500">Footer</div>
              <div className="mt-1 text-slate-800">{footer.text}</div>
            </div>
          )}
          {buttons.length > 0 && (
            <div>
              <div className="text-xs uppercase text-slate-500">Buttons</div>
              <ul className="mt-1 space-y-1">
                {buttons.map((b, i) => (
                  <li key={i} className="text-slate-800">
                    <span className="text-xs text-slate-500">{b.type}</span> {b.text}
                    {b.url && <span className="ml-1 text-xs text-slate-500">{b.url}</span>}
                    {b.phone_number && <span className="ml-1 text-xs text-slate-500">{b.phone_number}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="border-t border-slate-100 pt-3 text-xs text-slate-500">
            Meta ID {t.metaTemplateId ?? "-"} · Last synced {when(t.lastSyncedAt)}
          </div>
        </div>

        <div>
          <div className="mb-2 text-xs font-medium uppercase text-slate-500">Preview</div>
          <TemplatePreview headerFormat={header?.format ?? null} headerText={fill(header?.text, [headerExample(t)])}
            headerMediaUrl={headerSampleUrl(t)}
            body={fill(body?.text, samples)} footer={footer?.text} buttons={buttons} />
        </div>
      </div>
    </div>
  );
}
