"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Art } from "@/components/art";
import { shuffle } from "@/lib/brain";
import type { GameProps } from "./game";

type Side = "left" | "right";
const flip = (s: Side): Side => (s === "left" ? "right" : "left");
export function Flanker({ level, onFinish }: GameProps) {
  const [rounds] = useState(() => {
    const n = [12, 16, 20][level - 1];
    return shuffle(Array.from({ length: n }, (_, i) => {
      const mid: Side = i % 2 ? "left" : "right";
      const clash = i % 4 < 2;
      const opposite = level === 3 && i % 8 >= 4;
      const flock = Array.from({ length: level === 1 ? 4 : 6 }, () => (level > 1 && Math.random() < 0.25 ? flip(mid) : clash ? flip(mid) : mid));
      return { mid, flock, opposite };
    }));
  });
  const [i, setI] = useState(-1);
  const [last, setLast] = useState<boolean | null>(null);
  const [res, setRes] = useState<{ ok: boolean; ms: number }[]>([]);
  const t0 = useRef(0);
  const r = rounds[i];
  const answer = useCallback((side: Side) => {
    const q = rounds[i];
    if (!q || last !== null) return;
    const ok = side === (q.opposite ? flip(q.mid) : q.mid);
    setRes((x) => [...x, { ok, ms: performance.now() - t0.current }]);
    setLast(ok);
  }, [i, last, rounds]);
  useEffect(() => {
    if (last === null) return;
    const t = setTimeout(() => {
      setLast(null);
      if (i < rounds.length - 1) { setI(i + 1); t0.current = performance.now(); return; }
      const ok = res.filter((x) => x.ok).length;
      const med = res.map((x) => x.ms).sort((a, b) => a - b)[Math.floor(res.length / 2)];
      onFinish(Math.round((ok / res.length) * 100), `${ok} of ${res.length} right. Your typical answer took ${(med / 1000).toFixed(1)} seconds.`);
    }, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "ArrowLeft") { e.preventDefault(); answer("left"); } if (e.key === "ArrowRight") { e.preventDefault(); answer("right"); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [answer]);
  if (i < 0) return (
    <div className="card max-w-xl">
      <p className="text-lg">Look only at the bird in the middle. Which way does it face?</p>
      {level === 3 && <p className="mt-2">Read the rule above the flock each time. When it says <strong>Opposite</strong>, answer the other way.</p>}
      <p className="mt-2 text-muted">Use the buttons, or the left and right arrow keys. There's no time limit. This game relies on sight, and the other four don't.</p>
      <button className="btn btn-main mt-5" onClick={() => { setI(0); t0.current = performance.now(); }}>Begin</button>
    </div>
  );
  const half = r.flock.length / 2;
  const birds = [...r.flock.slice(0, half), r.mid, ...r.flock.slice(half)];
  return (
    <div className="max-w-3xl">
      <p className="text-muted tabular-nums">Round {i + 1} of {rounds.length}</p>
      <div className={`mt-2 rounded-card px-3 py-8 text-center ${last === null ? "bg-info" : last ? "bg-tint-mid" : "bg-note"}`}>
        {level === 3 && <p className="mb-5 font-display text-2xl">{r.opposite ? "Opposite" : "Same direction"}</p>}
        <div className="flex items-center justify-center gap-1 sm:gap-3">{birds.map((b, k) => <span key={k} className="max-w-20 flex-1 [&>svg]:h-auto [&>svg]:w-full" style={{ transform: b === "left" ? "scaleX(-1)" : undefined }}><Art name="bird" size={64} /></span>)}</div>
        <p role="status" className="mt-5 min-h-7 font-semibold">{last === null ? "" : last ? "Right" : "Other way"}</p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3"><button className="btn btn-solid min-h-16 text-lg" onClick={() => answer("left")}><ArrowLeft />Left</button><button className="btn btn-solid min-h-16 text-lg" onClick={() => answer("right")}>Right<ArrowRight /></button></div>
    </div>
  );
}
