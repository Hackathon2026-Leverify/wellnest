"use client";
import { useState } from "react";
import { CLAIMS, shuffle } from "@/lib/brain";
import type { GameProps } from "./game";

export function Claims({ level, onFinish }: GameProps) {
  const [qs] = useState(() => shuffle(CLAIMS[level]).map((q) => ({ ...q, order: shuffle([0, 1, 2]) })));
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const q = qs[i];
  const next = () => {
    if (i < qs.length - 1) { setI(i + 1); setPick(null); }
    else onFinish(Math.round((right / qs.length) * 100), `You chose the strongest objection for ${right} of ${qs.length} claims.`);
  };
  return (
    <div className="max-w-3xl">
      <p className="text-muted">Claim {i + 1} of {qs.length}</p>
      <blockquote className="mt-2 rounded-card dusk bg-primary p-6 font-display text-2xl leading-snug text-white sm:p-8">{q.claim}</blockquote>
      <h2 className="mb-3 mt-6">Which is the strongest objection?</h2>
      <div className="space-y-2.5">
        {q.order.map((k) => {
          const shown = pick !== null, best = k === q.best;
          return <button key={k} aria-disabled={shown} onClick={() => { if (shown) return; setPick(k); if (best) setRight(right + 1); }} className={`min-h-14 w-full rounded-ctl border border-line px-5 py-3 text-left text-lg ${shown ? (best ? "bg-tint-mid font-semibold" : k === pick ? "bg-note" : "bg-white opacity-60") : "bg-white hover:bg-tint-soft"}`}>{q.options[k]}{shown && best && <span className="block font-normal">Strongest objection</span>}{shown && !best && k === pick && <span className="block">Your choice</span>}</button>;
        })}
      </div>
      <div role="status">{pick !== null && <div className="pop mt-5 rounded-card border border-line bg-white p-5"><p><strong>{pick === q.best ? "Yes." : "There's a stronger one."}</strong> {q.why}</p><button className="btn btn-main mt-4" onClick={next}>{i < qs.length - 1 ? "Next claim" : "See result"}</button></div>}</div>
    </div>
  );
}
