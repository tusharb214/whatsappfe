import { useState } from "react";
import { apiMessage } from "../../api/superAdminApi";
import {
  consentBadge,
  consentLabel,
  setContactConsent,
  sourceLabel,
  type ContactConsent,
  type MarketingStatus,
} from "../../api/consentApi";

interface Props {
  contactId: number;
  consent: ContactConsent | undefined;
  canEdit: boolean;
  onChanged: (c: ContactConsent) => void;
}

/** Marketing consent badge on the Contacts page, with opt-in / opt-out for admins. */
export default function MarketingConsentCell({ contactId, consent, canEdit, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  const status: MarketingStatus = consent?.status ?? "UNKNOWN";

  const change = async (next: "OPTED_IN" | "OPTED_OUT") => {
    const note = window.prompt(
      next === "OPTED_IN"
        ? "Mark as opted in. How did the customer agree? (e.g. signed form, said yes on call)"
        : "Mark as opted out. Reason (optional):",
      ""
    );
    if (note === null) return;
    setBusy(true);
    try {
      const r = await setContactConsent(contactId, next, note);
      onChanged({ contactId, status: r.status, source: r.source, optInAt: r.optInAt, optOutAt: r.optOutAt });
    } catch (e) {
      window.alert(apiMessage(e, "Could not change consent."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-1">
      <span title={sourceLabel(consent?.source)} className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${consentBadge(status)}`}>
        {consentLabel[status]}
      </span>
      {canEdit && (
        <div className="flex gap-2 text-[11px]">
          {status !== "OPTED_IN" && (
            <button type="button" disabled={busy} onClick={() => void change("OPTED_IN")} className="text-emerald-700 hover:underline disabled:opacity-50">
              Opt in
            </button>
          )}
          {status !== "OPTED_OUT" && (
            <button type="button" disabled={busy} onClick={() => void change("OPTED_OUT")} className="text-red-600 hover:underline disabled:opacity-50">
              Opt out
            </button>
          )}
        </div>
      )}
    </div>
  );
}
