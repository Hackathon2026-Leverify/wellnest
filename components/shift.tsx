"use client";
import type { Profile } from "@/lib/types";
import { FieldError } from "./ui";

type Shift = Pick<Profile, "workStart" | "workEnd" | "workDays">;
const DAYS = [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [0, "Sun"]] as const;

/** What's wrong with a shift, or an empty string. */
export const shiftProblem = ({ workStart, workEnd, workDays }: Shift) =>
  !workStart || !workEnd ? "Enter when your shift starts and ends." : workStart === workEnd ? "Start and end can't be the same time." : !workDays.length ? "Choose at least one work day." : "";

/** Work hours and days. The Windows app only sends reminders during these. */
export function ShiftFields({ value, onChange, error, dark = false }: { value: Shift; onChange: (shift: Partial<Shift>) => void; error?: string; dark?: boolean }) {
  const field = `mt-1.5 ${dark ? "eclipse-field !px-4 [color-scheme:dark]" : "field"}`;
  const toggle = (d: number) => onChange({ workDays: value.workDays.includes(d) ? value.workDays.filter((x) => x !== d) : [...value.workDays, d].sort() });
  return (
    <div role="group" aria-labelledby="shl" aria-describedby="shh she">
      <p id="shl" className="font-semibold">Your shift</p>
      <p id="shh" className="text-muted">The Windows app sends reminders only in these hours. Night shifts work too.</p>
      <div className="mt-2 grid grid-cols-2 gap-3">
        <label className="font-semibold">Starts<input type="time" className={field} required value={value.workStart} aria-invalid={!!error && !value.workStart} onChange={(e) => onChange({ workStart: e.target.value })} /></label>
        <label className="font-semibold">Ends<input type="time" className={field} required value={value.workEnd} aria-invalid={!!error && !value.workEnd} onChange={(e) => onChange({ workEnd: e.target.value })} /></label>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Work days">
        {DAYS.map(([d, label]) => <button key={d} type="button" className="chip" aria-pressed={value.workDays.includes(d)} onClick={() => toggle(d)}>{label}</button>)}
      </div>
      <FieldError id="she">{error}</FieldError>
    </div>
  );
}
