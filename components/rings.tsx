"use client";
import { useMemo, useState } from "react";
import { fmtDay, lastDays } from "@/lib/dates";
import type { AppState } from "@/lib/types";

/**
 * Growth rings: a tree cross-section with one ring per day.
 * More time given makes a wider ring. A quiet day still adds one, because trees grow in slow years too.
 */
const WOOD = ["var(--color-tint-soft)", "var(--color-tint-mid)"];
function ringPath(r: number, seed: number) {
  const pts = Array.from({ length: 48 }, (_, i) => {
    const t = (i / 48) * Math.PI * 2;
    const k = 1 + 0.028 * Math.sin(2 * t + 0.6) + 0.018 * Math.sin(3 * t + 2.1) + 0.007 * Math.sin(7 * t + seed * 0.5);
    return [Math.cos(t) * r * k, Math.sin(t) * r * k * 0.97];
  });
  return pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("") + "Z";
}

export function GrowthRings({ s, today, days = 21 }: { s: AppState; today: string; days?: number }) {
  const [sel, setSel] = useState<number | null>(null);
  const rings = useMemo(() => {
    const raw = lastDays(days, today).map((day) => {
      const l = s.ledger.filter((x) => x.day === day);
      return { day, n: l.length, mins: l.reduce((t, x) => t + x.mins, 0) };
    });
    const w = raw.map((r) => 2.6 + Math.min(r.mins, 60) * 0.1);
    const scale = 104 / Math.max(104, w.reduce((a, b) => a + b, 0));
    let r = 10;
    return raw.map((x, i) => ({ ...x, r: (r += w[i] * scale) }));
  }, [s.ledger, today, days]);
  const outer = rings.at(-1)!.r;
  const shown = sel === null ? rings.at(-1)! : rings[sel];
  const say = (x: (typeof rings)[number]) =>
    `${x.day === today ? "Today" : fmtDay(x.day)}: ${x.n ? `${x.n} ${x.n === 1 ? "activity" : "activities"}, ${x.mins} minutes` : x.day === today ? "a new ring is starting" : "a quiet day, still a ring"}`;

  return (
    <figure className="flex flex-col items-center">
      <svg viewBox={`${-outer - 12} ${-outer - 12} ${outer * 2 + 24} ${outer * 2 + 24}`} className="w-full max-w-[300px] rounded-full" tabIndex={0} role="slider" aria-label="Growth rings, one per day. Use the arrow keys to read each day." aria-valuemin={1} aria-valuemax={days} aria-valuenow={(sel ?? days - 1) + 1} aria-valuetext={say(shown)}
        onMouseLeave={() => setSel(null)} onBlur={() => setSel(null)}
        onKeyDown={(e) => {
          const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
          if (d) { e.preventDefault(); setSel((v) => Math.max(0, Math.min(days - 1, (v ?? days - 1) + d))); }
        }}>
        <path d={ringPath(outer + 7, 3)} fill="var(--color-primary-deep)" />
        <path d={ringPath(outer + 3, 3)} fill="var(--color-secondary)" />
        {rings.map((x, i) => ({ x, i })).reverse().map(({ x, i }) => (
          <path key={x.day} d={ringPath(x.r, i)} onMouseEnter={() => setSel(i)} onClick={() => setSel(i)}
            fill={sel === i ? "#fff" : i === days - 1 ? "var(--color-highlight)" : WOOD[i % 2]} stroke="var(--color-tint)" strokeWidth={i === days - 1 ? 0 : 0.7} />
        ))}
        <path d={ringPath(9, 1)} fill="var(--color-secondary)" />
        <path d={ringPath(4, 2)} fill="var(--color-primary-deep)" />
      </svg>
      <figcaption className="mt-3 min-h-12 max-w-[17rem] text-center text-tint-soft" aria-hidden="true">{say(shown)}</figcaption>
    </figure>
  );
}
