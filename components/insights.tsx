"use client";
import { useState } from "react";
import Link from "next/link";
import { getActivity } from "@/lib/activities";
import { SIGNAL_DAYS, SIGNALS } from "@/lib/signals";
import { addMission, useApp } from "@/lib/store";
import { Choice, Sample } from "./ui";

/** Digital Behavioural Intelligence, simulated. Observation, possible reasons and suggestion are always kept apart. */
export function DigitalPatterns() {
  const s = useApp();
  const [id, setId] = useState(SIGNALS[0].id);
  if (!s.settings.examples) return null;
  const sig = SIGNALS.find((x) => x.id === id)!;
  const a = getActivity(sig.activityId)!;
  const max = Math.max(...sig.week);
  return (
    <section className="mt-9 rounded-card bg-info p-5 sm:p-7" aria-labelledby="dp">
      <div className="flex flex-wrap items-center gap-3"><h2 id="dp">Digital patterns</h2><Sample>Simulated. Your computer is not being monitored.</Sample></div>
      <p className="mt-2 max-w-2xl">This shows how a future desktop companion could suggest breaks. These are example numbers, not yours.</p>
      <div className="mt-4"><Choice label="Pattern" options={SIGNALS.map((x) => ({ value: x.id, label: x.label }))} value={id} onChange={setId} /></div>
      <div className="mt-6 grid gap-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <div>
          <h3>What was observed</h3>
          <p className="mt-1.5">{sig.observed}</p>
          <ul className="mt-4 flex h-36 items-end gap-3" aria-label={`${sig.label}, ${sig.unit}`}>
            {sig.week.map((v, i) => (
              <li key={i} className="flex flex-1 flex-col items-center justify-end">
                <span className="tabular-nums">{v}</span>
                <i className="mt-1 w-full max-w-8 rounded-t-[4px] bg-violet" style={{ height: max ? Math.max(2, (v / max) * 84) : 2 }} />
                <span className="text-muted">{SIGNAL_DAYS[i]}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid content-start gap-5 sm:grid-cols-2">
          <div>
            <h3>What it might mean</h3>
            <p className="mt-1.5">There are many ordinary reasons, and only you know which fits:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">{sig.readings.map((r) => <li key={r}>{r}</li>)}</ul>
          </div>
          <div className="rounded-card border border-line bg-white p-5">
            <h3>Something to try</h3>
            <p className="mt-1.5"><strong>{a.title}.</strong> {a.desc}</p>
            <button className="btn btn-soft mt-4" onClick={() => addMission(a.id)}>Add to today</button>
          </div>
        </div>
      </div>
      <p className="mt-5 text-muted">Computer activity can't show how someone feels, so this never estimates stress, burnout or performance. <Link href="/settings" className="underline underline-offset-4">Hide example features in Settings</Link></p>
    </section>
  );
}
