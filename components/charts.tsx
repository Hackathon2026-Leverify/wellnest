"use client";
import { useId, useState } from "react";

export const SERIES = { wellbeing: { label: "Wellbeing", color: "var(--color-secondary)" }, development: { label: "Development", color: "var(--color-violet)" } };
export interface Row { key: string; label: string; tip: string; wellbeing: number; development: number }

const niceMax = (v: number) => {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 4, 5, 8, 10].map((m) => m * p).find((m) => m >= v)!;
};

function ViewSwitch({ table, set }: { table: boolean; set: (v: boolean) => void }) {
  return <button className="btn btn-text -my-2 underline underline-offset-4" onClick={() => set(!table)}>{table ? "Show as chart" : "Show as table"}</button>;
}

/** Stacked columns. Every column is focusable and carries its own readout. */
export function Columns({ rows, unit, height = 180 }: { rows: Row[]; unit: string; height?: number }) {
  const [on, setOn] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const max = niceMax(Math.max(...rows.map((r) => r.wellbeing + r.development)));
  const every = rows.every((r) => r.label.length <= 3) ? 1 : Math.ceil(rows.length / 5);
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1">
        {Object.values(SERIES).map((k) => (
          <span key={k.label} className="flex items-center gap-2"><i className="h-3 w-3 rounded-[4px]" style={{ background: k.color }} />{k.label}</span>
        ))}
        <span className="ml-auto"><ViewSwitch table={table} set={setTable} /></span>
      </div>
      {table ? (
        <div className="max-h-72 overflow-y-auto">
          <table className="w-full text-left tabular-nums">
            <thead><tr className="border-b border-line"><th className="py-1.5">Period</th><th>Wellbeing</th><th>Development</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.key} className="border-b border-line"><td className="py-1.5">{r.tip}</td><td>{r.wellbeing}</td><td>{r.development}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
          <div className="relative w-7 text-right text-sm text-muted" style={{ height }} aria-hidden="true">
            {[max, max / 2, 0].map((v) => <span key={v} className="absolute right-0 -translate-y-1/2 tabular-nums" style={{ top: height - (v / max) * height }}>{v}</span>)}
          </div>
          <div className="relative" style={{ height }} onMouseLeave={() => setOn(null)}>
            {[0, 0.5, 1].map((p) => <i key={p} className="absolute inset-x-0 h-px bg-line" style={{ top: p * height }} />)}
            <div className="absolute inset-0 flex">
              {rows.map((r, i) => {
                const h = (v: number) => (v / max) * height;
                return (
                  <button key={r.key} type="button" className="group relative flex h-full flex-1 cursor-default items-end justify-center" onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} onClick={() => setOn(i)}
                    aria-label={`${r.tip}: ${r.wellbeing} wellbeing and ${r.development} development ${unit}`}>
                    <span className={`flex w-[62%] max-w-6 flex-col gap-[2px] ${on !== null && on !== i ? "opacity-45" : ""}`}>
                      {r.development > 0 && <i className="block rounded-t-[4px]" style={{ height: h(r.development), background: SERIES.development.color }} />}
                      {r.wellbeing > 0 && <i className={`block ${r.development ? "" : "rounded-t-[4px]"}`} style={{ height: h(r.wellbeing), background: SERIES.wellbeing.color }} />}
                    </span>
                  </button>
                );
              })}
            </div>
            {on !== null && (
              <div className="pointer-events-none absolute -top-2 z-10 w-max max-w-52 -translate-x-1/2 -translate-y-full rounded-xl bg-primary px-3 py-2 text-white" style={{ left: `clamp(5.5rem, ${((on + 0.5) / rows.length) * 100}%, calc(100% - 5.5rem))` }}>
                <strong className="block">{rows[on].tip}</strong>
                {rows[on].wellbeing + rows[on].development === 0 ? "A quiet one" : <>{rows[on].wellbeing} wellbeing, {rows[on].development} development {unit}</>}
              </div>
            )}
          </div>
          <span />
          <div className="mt-1.5 flex text-sm text-muted" aria-hidden="true">
            {rows.map((r, i) => <span key={r.key} className="flex-1 overflow-visible whitespace-nowrap text-center">{(rows.length - 1 - i) % every === 0 ? <span className="inline-block -mx-4">{r.label}</span> : ""}</span>)}
          </div>
        </div>
      )}
    </div>
  );
}

/** One measure across categories: one hue, value written at the end of each bar. */
export function HBars({ rows, unit, color = "var(--color-secondary)" }: { rows: { label: string; value: number }[]; unit: string; color?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[8.75rem_minmax(0,1fr)] items-center gap-3">
          <span>{r.label}</span>
          <span className="flex items-center gap-2">
            <i className="h-4 rounded-r-[4px]" style={{ minWidth: r.value ? 3 : 0, width: `${(r.value / max) * 64}%`, background: color }} />
            <span className="whitespace-nowrap tabular-nums text-muted">{r.value} {unit}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function LineChart({ points, max, min = 0, unit, ticks, height = 170 }: { points: { label: string; value: number; sample?: boolean }[]; max: number; min?: number; unit: string; ticks: { v: number; label: string }[]; height?: number }) {
  const [on, setOn] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const id = useId();
  const W = 600;
  const x = (i: number) => (points.length === 1 ? W / 2 : 10 + (i / (points.length - 1)) * (W - 20));
  const y = (v: number) => height - 8 - ((v - min) / (max - min)) * (height - 16);
  const p = on === null ? null : points[on];
  return (
    <div>
      <div className="flex min-h-8 items-center justify-between gap-3">
        <span aria-live="polite">{p ? <><strong>{p.label}</strong>, {p.value}{unit}</> : <span className="text-muted">{points[0].label} to {points.at(-1)!.label}</span>}</span>
        <ViewSwitch table={table} set={setTable} />
      </div>
      {table ? (
        <table className="w-full text-left tabular-nums"><tbody>{points.map((q, i) => <tr key={i} className="border-b border-line"><td className="py-1">{q.label}</td><td>{q.value}{unit}</td></tr>)}</tbody></table>
      ) : (
        <div className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
          <div className="relative w-14 text-right text-sm text-muted" style={{ height }} aria-hidden="true">{ticks.map((t) => <span key={t.v} className="absolute right-0 -translate-y-1/2" style={{ top: y(t.v) }}>{t.label}</span>)}</div>
          <div className="relative" style={{ height }} onMouseLeave={() => setOn(null)}>
            <svg viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
              {ticks.map((t) => <line key={t.v} x1="0" x2={W} y1={y(t.v)} y2={y(t.v)} stroke="var(--color-line)" vectorEffect="non-scaling-stroke" />)}
              <polyline points={points.map((q, i) => `${x(i)},${y(q.value)}`).join(" ")} fill="none" stroke="var(--color-primary)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            </svg>
            {points.map((q, i) => (
              <button key={`${id}${i}`} type="button" aria-label={`${q.label}: ${q.value}${unit}`} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} onClick={() => setOn(i)}
                className="absolute flex h-8 w-6 -translate-x-1/2 -translate-y-1/2 cursor-default items-center justify-center" style={{ left: `${(x(i) / W) * 100}%`, top: y(q.value) }}>
                <i className={`rounded-full bg-violet ring-2 ring-white ${on === i ? "h-3.5 w-3.5" : "h-2.5 w-2.5"}`} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
