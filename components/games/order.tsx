"use client";
import { useState } from "react";
import { makeTrail } from "@/lib/brain";
import type { GameProps } from "./game";

export function Order({ level, onFinish }: GameProps) {
  const [t] = useState(() => makeTrail(level));
  const [line, setLine] = useState<(string | null)[]>(() => t.names.map(() => null));
  const [hold, setHold] = useState<string | null>(null);
  const [wrong, setWrong] = useState(0);
  const [msg, setMsg] = useState("");
  const [struck, setStruck] = useState<number[]>([]);
  const bench = t.names.filter((n) => !line.includes(n));
  const place = (i: number) => {
    setMsg("");
    const l = [...line];
    if (hold) { const from = l.indexOf(hold); if (from >= 0) l[from] = l[i]; l[i] = hold; setLine(l); setHold(null); }
    else if (l[i]) setHold(l[i]);
  };
  const check = () => {
    if (line.every((x, i) => x === t.answer[i])) onFinish(Math.max(25, 100 - wrong * 25), `The order was ${t.answer.join(", ")}.${wrong ? ` It took ${wrong + 1} checks.` : " You solved it first time."}`);
    else { setWrong(wrong + 1); setMsg("Not quite. At least one clue doesn't fit yet, so read them again one at a time."); }
  };
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <h2>Clues</h2>
        <p className="mb-2 text-muted">Tap a clue to cross it off once you've used it.</p>
        <ul className="space-y-2">{t.clues.map((c, i) => <li key={c}><button aria-pressed={struck.includes(i)} onClick={() => setStruck(struck.includes(i) ? struck.filter((x) => x !== i) : [...struck, i])} className={`min-h-12 w-full rounded-ctl border border-line px-4 py-2.5 text-left text-lg ${struck.includes(i) ? "bg-line text-muted line-through" : "bg-white"}`}>{c}</button></li>)}</ul>
      </div>
      <div>
        <h2>The line</h2>
        <p className="mb-2 text-muted">{hold ? `Now choose a place for ${hold}.` : "Choose a walker, then a place."}</p>
        <div className="flex min-h-14 flex-wrap gap-2">{bench.map((n) => <button key={n} className="chip" aria-pressed={hold === n} onClick={() => setHold(hold === n ? null : n)}>{n}</button>)}</div>
        <ol className="mt-3 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${t.names.length}, minmax(0,1fr))` }}>
          {line.map((n, i) => <li key={i}><button onClick={() => place(i)} aria-label={`Place ${i + 1}${n ? `, ${n}` : ", empty"}`} className={`flex h-24 w-full flex-col items-center justify-center rounded-card font-display text-lg ${n ? (hold === n ? "bg-primary text-white" : "bg-tint-mid") : "border-2 border-dashed border-edge text-muted"}`}>{n ?? i + 1}</button></li>)}
        </ol>
        <div className="mt-1.5 flex justify-between text-muted"><span>Front</span><span>Back</span></div>
        <p role="status" className="my-3 min-h-12">{msg}</p>
        <button className="btn btn-main" disabled={line.includes(null)} onClick={check}>Check the line</button>
        <button className="btn btn-text ml-2" onClick={() => { setLine(t.names.map(() => null)); setHold(null); setMsg(""); }}>Clear</button>
      </div>
    </div>
  );
}
