"use client";
import { useEffect, useState } from "react";
import { complete, useApp } from "@/lib/store";
import { Choice } from "./ui";

type Phase = [label: string, secs: number, scale: number];
const PATTERNS: { id: string; label: string; note: string; phases: Phase[] }[] = [
  { id: "long", label: "Long exhale", note: "In for 4, out for 6. A gentle place to start.", phases: [["Breathe in", 4, 1], ["Breathe out", 6, 0.55]] },
  { id: "box", label: "Box", note: "In, hold, out, hold, for 4 each.", phases: [["Breathe in", 4, 1], ["Hold", 4, 1], ["Breathe out", 4, 0.55], ["Hold", 4, 0.55]] },
  { id: "sigh", label: "Double inhale", note: "In, a second sip of air, then a long breath out.", phases: [["Breathe in", 3, 0.88], ["A little more", 1, 1], ["Breathe out slowly", 7, 0.55]] },
];

export function Breathing() {
  const calm = useApp().settings.reduceMotion;
  const [pid, setPid] = useState("long");
  const [mins, setMins] = useState(3);
  const [t, setT] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const pat = PATTERNS.find((p) => p.id === pid)!;
  const total = mins * 60;

  useEffect(() => {
    if (t === null) return;
    if (t >= total) { setT(null); setFinished(true); complete("breathing"); return; }
    const h = setTimeout(() => setT(t + 1), 1000);
    return () => clearTimeout(h);
  }, [t, total]);

  const len = pat.phases.reduce((n, p) => n + p[1], 0);
  let phase: Phase = ["Ready?", 1, 0.7], count = 0;
  if (t !== null) {
    let k = t % len;
    for (const p of pat.phases) { if (k < p[1]) { phase = p; count = p[1] - k; break; } k -= p[1]; }
  }
  const on = t !== null;
  return (
    <section className="grid gap-7 rounded-card border border-line bg-info p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]" aria-labelledby="br">
      <div className="relative mx-auto grid aspect-square w-full max-w-72 place-items-center">
        {[1, 0.86, 0.72].map((k, i) => (
          <i key={k} className="breath absolute inset-0 rounded-full" style={{ background: ["var(--color-violet)", "var(--color-violet-tint)", "#fff"][i], transform: `scale(${phase[2] * k})`, transitionDuration: on ? `${phase[1]}s` : ".6s" }} />
        ))}
        <div className="relative text-center text-primary-deep"><p className="font-display text-xl leading-tight">{finished && !on ? "Well done" : phase[0]}</p>{on && <p className="font-display text-3xl tabular-nums" aria-hidden="true">{count}</p>}</div>
        <span className="sr-only" aria-live="polite">{on ? phase[0] : ""}</span>
      </div>
      <div>
        <h2 id="br">Breathe with the circle</h2>
        <div className="mt-4"><Choice label="Breathing pattern" options={PATTERNS.map((p) => ({ value: p.id, label: p.label }))} value={pid} onChange={(v) => { setPid(v); setT(null); }} /></div>
        <p className="mt-2.5">{pat.note}</p>
        <div className="mt-4"><Choice label="Length" options={[1, 3, 5].map((v) => ({ value: v, label: `${v} min` }))} value={mins} onChange={(v) => { setMins(v); setT(null); }} /></div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button className="btn btn-main" onClick={() => { setFinished(false); setT(on ? null : 0); }}>{on ? "Stop" : finished ? "Go again" : "Begin"}</button>
          {on && <span className="tabular-nums" aria-hidden="true">{Math.floor((total - t) / 60)}:{String((total - t) % 60).padStart(2, "0")} left</span>}
        </div>
        <p className="mt-4 text-muted">Keep it comfortable. If you feel light-headed, go back to breathing normally{calm ? ". Animation is off, so follow the words and count." : "."}</p>
      </div>
    </section>
  );
}
