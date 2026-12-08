import { ExternalLink, Image as ImageIcon, Phone, Reply, Video } from "lucide-react";

export interface PreviewButton {
  type: string;
  text: string;
}

interface Props {
  headerFormat?: string | null;
  headerText?: string;
  headerMediaUrl?: string;
  body: string;
  footer?: string;
  buttons?: PreviewButton[];
}

/** WhatsApp-style bubble used by the template builder and details page. */
export default function TemplatePreview({ headerFormat, headerText, headerMediaUrl, body, footer, buttons = [] }: Props) {
  const fmt = (headerFormat ?? "NONE").toUpperCase();
  return (
    <div className="rounded-2xl bg-[#e5ddd5] p-4">
      <div className="max-w-[320px] overflow-hidden rounded-lg bg-white shadow-sm">
        {fmt === "IMAGE" && (
          headerMediaUrl
            ? <img src={headerMediaUrl} alt="" className="h-40 w-full object-cover" />
            : <div className="flex h-32 items-center justify-center bg-slate-100 text-slate-400"><ImageIcon size={28} /></div>
        )}
        {fmt === "VIDEO" && (
          headerMediaUrl
            ? <video src={headerMediaUrl} className="h-40 w-full bg-black object-cover" muted />
            : <div className="flex h-32 items-center justify-center bg-slate-100 text-slate-400"><Video size={28} /></div>
        )}
        <div className="space-y-1 px-3 pb-2 pt-2">
          {fmt === "TEXT" && headerText && <div className="text-sm font-semibold text-slate-900">{headerText}</div>}
          <div className="whitespace-pre-wrap break-words text-[13px] leading-snug text-slate-800">
            {body || <span className="text-slate-400">Message text</span>}
          </div>
          {footer && <div className="text-[11px] text-slate-500">{footer}</div>}
          <div className="text-right text-[10px] text-slate-400">12:00</div>
        </div>
        {buttons.length > 0 && (
          <div className="divide-y divide-slate-100 border-t border-slate-100">
            {buttons.map((b, i) => (
              <div key={i} className="flex items-center justify-center gap-1.5 py-2 text-[13px] font-medium text-sky-600">
                {b.type === "URL" ? <ExternalLink size={13} /> : b.type === "PHONE_NUMBER" ? <Phone size={13} /> : <Reply size={13} />}
                {b.text || "Button"}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
