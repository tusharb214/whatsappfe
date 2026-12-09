import { Plus, Trash2 } from "lucide-react";
import { DAYS, type HoursRow } from "../../api/appointmentApi";

const input = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm outline-none focus:border-emerald-500";

interface Props {
  rows: HoursRow[];
  onChange: (rows: HoursRow[]) => void;
}

/** Weekly working hours; several time ranges per day = breaks in between. */
export default function HoursEditor({ rows, onChange }: Props) {
  const update = (i: number, patch: Partial<HoursRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const copyToAll = (day: number) => {
    const source = rows.filter((r) => r.dayOfWeek === day);
    const next: HoursRow[] = [];
    for (let d = 1; d <= 7; d++) source.forEach((r) => next.push({ ...r, dayOfWeek: d }));
    onChange(next);
  };

  return (
    <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
      {DAYS.map((label, idx) => {
        const day = idx + 1;
        const dayRows = rows.map((r, i) => ({ r, i })).filter((x) => x.r.dayOfWeek === day);
        return (
          <div key={day} className="flex flex-wrap items-center gap-2 px-3 py-2">
            <div className="w-12 text-sm font-medium text-slate-700">{label}</div>
            {dayRows.length === 0 && <span className="text-xs text-slate-400">Closed</span>}
            {dayRows.map(({ r, i }) => (
              <span key={i} className="inline-flex items-center gap-1">
                <input type="time" className={input} value={r.startTime} onChange={(e) => update(i, { startTime: e.target.value })} />
                <span className="text-xs text-slate-400">to</span>
                <input type="time" className={input} value={r.endTime} onChange={(e) => update(i, { endTime: e.target.value })} />
                <button type="button" title="Remove" onClick={() => onChange(rows.filter((_, j) => j !== i))} className="rounded p-1 text-red-500 hover:bg-red-50">
                  <Trash2 size={13} />
                </button>
              </span>
            ))}
            <button type="button" onClick={() => onChange([...rows, { dayOfWeek: day, startTime: "", endTime: "" }])}
              className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50">
              <Plus size={11} /> Add time
            </button>
            {dayRows.length > 0 && (
              <button type="button" onClick={() => copyToAll(day)} className="text-xs text-emerald-700 hover:underline">Copy to all days</button>
            )}
          </div>
        );
      })}
    </div>
  );
}
