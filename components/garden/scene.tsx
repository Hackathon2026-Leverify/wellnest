"use client";
import { memo, useMemo, type ReactNode } from "react";
import { lightNow, type PlantId, type PlantView } from "@/lib/garden";
import { AwarenessPlant, BalancePond, ConnectionVines, Defs, FocusTree, RecoveryFlowers, seeded } from "./plants";
import "./garden.css";

const W = 1600, H = 900;

/** Firs and round trees in the distance. Each row is one path, so the background stays cheap to draw. */
function forest(seed: number, base: number, min: number, max: number, step: number) {
  const rnd = seeded(seed), n0 = (v: number) => v.toFixed(0);
  let d = `M-60 ${H}V${base - 6}Q400 ${base - 26} 800 ${base}T1660 ${base - 10}T${W + 60} ${base}V${H}Z`;
  for (let x = -80; x < W + 60; x += step * (0.45 + rnd() * 0.75)) {
    const h = min + rnd() * (max - min), y = base + 14;
    if (rnd() > 0.3) {
      // A fir: drooping tiers, narrow at the top.
      const w = h * (0.2 + rnd() * 0.05), tiers = 6;
      for (let i = 0; i < tiers; i++) {
        const top = y - h + (h * 0.84 * i) / tiers, low = top + h * 0.27, r = w * (0.24 + (0.76 * (i + 1)) / tiers);
        d += `M${n0(x)} ${n0(top)}Q${n0(x + r * 0.35)} ${n0(low - h * 0.06)} ${n0(x + r)} ${n0(low)}Q${n0(x)} ${n0(low - h * 0.045)} ${n0(x - r)} ${n0(low)}Q${n0(x - r * 0.35)} ${n0(low - h * 0.06)} ${n0(x)} ${n0(top)}Z`;
      }
      d += `M${n0(x - 3)} ${n0(y)}v-${n0(h * 0.2)}h6v${n0(h * 0.2)}Z`;
    } else {
      // A broad tree: a few overlapping crowns on a trunk.
      const k = h * 0.62, r = k * 0.32;
      for (const [dx, dy, q] of [[0, 0.98, 1], [-0.3, 0.78, 0.85], [0.32, 0.74, 0.9], [-0.05, 0.62, 1.05], [0.16, 1.08, 0.7]]) {
        const cx = x + dx * k, cy = y - dy * k, s = r * q;
        d += `M${n0(cx - s)} ${n0(cy)}a${n0(s)} ${n0(s * 0.86)} 0 1 1 ${n0(s * 2)} 0a${n0(s)} ${n0(s * 0.86)} 0 1 1 ${n0(-s * 2)} 0Z`;
      }
      d += `M${n0(x - 5)} ${n0(y)}v-${n0(k * 0.5)}h10v${n0(k * 0.5)}Z`;
    }
  }
  return d;
}

const Layer = ({ children }: { children: ReactNode }) => (
  <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="g-layer">{children}</svg>
);

const Backdrop = memo(function Backdrop() {
  const rows = useMemo(() => [forest(11, 440, 130, 250, 62), forest(29, 490, 130, 270, 80), forest(53, 535, 90, 215, 104)], []);
  const stars = useMemo(() => { const r = seeded(99); return Array.from({ length: 90 }, () => [r() * W, r() * 330, 0.5 + r() * 1.500, r() * 6]); }, []);
  return (
    <>
      <Layer>
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--sky1)" /><stop offset=".34" stopColor="var(--sky2)" /><stop offset=".6" stopColor="var(--sky3)" /></linearGradient>
          <radialGradient id="halo"><stop offset="0" stopColor="var(--orb)" stopOpacity=".55" /><stop offset=".35" stopColor="var(--orb)" stopOpacity=".18" /><stop offset="1" stopColor="var(--orb)" stopOpacity="0" /></radialGradient>
          <radialGradient id="orbG" cx=".38" cy=".34" r=".75"><stop offset="0" stopColor="#fffdf4" /><stop offset="1" stopColor="var(--orb)" /></radialGradient>
        </defs>
        <rect x="-60" y="-60" width={W + 120} height={H + 120} fill="url(#sky)" />
        <g style={{ opacity: "var(--stars)" }}>{stars.map(([x, y, r, d], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fdf8ea" className={i % 4 ? "" : "g-twinkle"} style={i % 4 ? undefined : { animationDelay: `-${d}s` }} />)}</g>
        <circle cx="1010" cy="165" r="390" fill="url(#halo)" /><circle cx="1010" cy="165" r="54" fill="url(#orbG)" />
        <g style={{ opacity: "var(--moon)" }} fill="#c9c3b2"><circle cx="996" cy="150" r="9" opacity=".3" /><circle cx="1027" cy="176" r="13" opacity=".25" /><circle cx="1004" cy="191" r="6" opacity=".3" /></g>
      </Layer>
      <Layer><path d={rows[0]} fill="var(--far1)" /></Layer>
      <div className="g-mist g-drift" style={{ top: "35%" }} />
      <Layer>
        <path d={rows[1]} fill="var(--far2)" />
      </Layer>
      <div className="g-mist g-drift" style={{ top: "43%", animationDelay: "-12s" }} />
      <Layer>
        <path d={rows[2]} fill="var(--far3)" />
      </Layer>
    </>
  );
});

const Ground = memo(function Ground() {
  const tufts = useMemo(() => {
    const r = seeded(7);
    return Array.from({ length: 150 }, () => { const y = 560 + Math.pow(r(), 0.8) * 330; return { x: r() * W, y, k: 0.35 + ((y - 540) / 340) * 1.05, t: r() }; }).sort((a, b) => a.y - b.y)
      .filter((t) => Math.hypot((t.x - 815) / 270, (t.y - 718) / 105) > 1);
  }, []);
  return (
    <g>
      <defs>
        <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ground1)" /><stop offset="1" stopColor="var(--ground2)" /></linearGradient>
        <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ground2)" /><stop offset="1" stopColor="var(--ground3)" /></linearGradient>
        <radialGradient id="pool"><stop offset="0" stopColor="var(--orb)" stopOpacity=".32" /><stop offset="1" stopColor="var(--orb)" stopOpacity="0" /></radialGradient>
        <linearGradient id="pathG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--path1)" /><stop offset="1" stopColor="var(--path2)" /></linearGradient>
      </defs>
      <path d="M-60 545C180 500 420 528 660 512S1180 506 1340 526 1560 520 1660 540S2000 520 2240 534V960H-60Z" fill="url(#g1)" />
      <ellipse cx="960" cy="640" rx="620" ry="170" fill="url(#pool)" />
      <path d="M760 960C700 890 520 880 505 812 492 750 612 700 700 640 760 600 785 575 792 548H838C846 580 812 610 742 660 660 716 600 762 640 806 690 850 900 880 960 960Z" fill="url(#pathG)" opacity=".85" />
      {[[815, 566, 17, 4], [778, 592, 22, 5], [728, 628, 27, 7], [660, 676, 31, 8], [598, 722, 35, 10], [566, 778, 39, 12], [606, 830, 45, 14], [722, 872, 54, 16]].map(([x, y, a, b]) => <g key={y}><ellipse cx={x + 3} cy={y + b * 0.5} rx={a} ry={b} fill="#04201d" opacity=".35" /><ellipse cx={x} cy={y} rx={a} ry={b} fill="url(#stoneG)" opacity=".85" /></g>)}
      <path d="M-60 742C120 700 280 770 420 850S560 960 560 960H-60ZM2240 720C2000 760 1820 670 1660 700 1520 690 1430 790 1290 838S1120 960 1120 960H2240Z" fill="url(#g2)" opacity=".75" />
      {tufts.map((t, i) => (
        <g key={i} transform={`translate(${t.x.toFixed(0)} ${t.y.toFixed(0)}) scale(${t.k.toFixed(2)})`}>
          <path d="M-9 0C-9-10-14-17-19-22-10-19-5-10-4 0ZM-3 0C-4-14-2-25 1-34 4-22 4-12 3 0ZM4 0C5-10 10-18 17-23 12-13 10-7 9 0Z" fill={t.t > 0.5 ? "var(--grass1)" : "var(--grass2)"} />
          {t.t > 0.86 && <circle cy="-35" cx="1" r="4" fill="var(--petal1)" />}
        </g>
      ))}
    </g>
  );
});

const Fern = ({ flip = 1 }: { flip?: number }) => (
  <g transform={`scale(${flip} 1)`}>{[-8, 14, 36, 58].map((a) => <g key={a} transform={`rotate(${a})`}><g><path d="M0 0Q14-150 4-300" stroke="var(--front2)" strokeWidth="6" fill="none" />{Array.from({ length: 15 }, (_, i) => { const y = -30 - i * 18, l = 66 - i * 3.600; return <path key={i} d={`M6 ${y}q${-l * 0.6}-${l * 0.5} ${-l}-6q${l * 0.45} 20 ${l} 6M8 ${y}q${l * 0.6}-${l * 0.5} ${l}-6q${-l * 0.45} 20 ${-l} 6`} fill={i % 2 ? "var(--front1)" : "var(--front2)"} />; })}</g></g>)}</g>
);
const Foreground = memo(function Foreground() {
  return <Layer><g transform="translate(-34 930)"><Fern /></g><g transform="translate(1640 930)"><Fern flip={-1} /></g><g transform="translate(1390 985) scale(.8)"><Fern flip={-1} /></g></Layer>;
});

const Butterfly = ({ i }: { i: number }) => (
  <g className={`g-fly g-fly${i}`}><g transform="scale(.9)"><g className="g-flap"><path d="M0 0C-6-18-24-20-23-6-22 2-8 4 0 0Z" fill="var(--petal2)" /><path d="M0 1C-10 2-17 9-11 14-5 17-1 8 0 1Z" fill="var(--petal3)" /></g><g transform="scale(-1 1)"><g className="g-flap"><path d="M0 0C-6-18-24-20-23-6-22 2-8 4 0 0Z" fill="var(--petal1)" /><path d="M0 1C-10 2-17 9-11 14-5 17-1 8 0 1Z" fill="var(--petal2)" /></g></g><path d="M0-7V9" stroke="#2b2430" strokeWidth="2.600" strokeLinecap="round" /></g></g>
);

/** A picture of the garden as it stands. There is nothing to press: it grows from activities elsewhere in the app. */
export function Scene({ plants, label }: { plants: Record<PlantId, PlantView>; label: string }) {
  const light = lightNow();
  const lively = Math.max(...Object.values(plants).map((p) => p.stage));
  const at = (id: PlantId, x: number, y: number, k: number, art: ReactNode) => (
    <g transform={`translate(${x} ${y}) scale(${k})`}><g key={plants[id].stage} className="g-grow">{art}</g></g>
  );
  return (
    <div role="img" aria-label={label} className="g-stage" data-light={light}>
      <Backdrop />
      <Layer>
        <Defs />
        <Ground />
        {at("vines", 815, 560, 0.98, <ConnectionVines stage={plants.vines.stage} />)}
        {at("calm", 1245, 610, 1.05, <AwarenessPlant stage={plants.calm.stage} />)}
        {at("tree", 455, 640, 1, <FocusTree stage={plants.tree.stage} />)}
        {at("pond", 815, 718, 1, <BalancePond stage={plants.pond.stage} />)}
        {at("flowers", 1165, 772, 1, <RecoveryFlowers stage={plants.flowers.stage} />)}
        {light !== "night" && Array.from({ length: Math.min(3, lively) }, (_, i) => <Butterfly key={i} i={i} />)}
        {light !== "day" && Array.from({ length: lively * 6 }, (_, i) => <circle key={i} cx={120 + ((i * 397) % 1360)} cy={470 + ((i * 173) % 340)} r="3" fill="#f3f7a8" className="g-mote" style={{ animationDelay: `${(i * -1.7) % 9}s`, animationDuration: `${7 + (i % 5)}s` }} />)}
      </Layer>
      <Foreground />
    </div>
  );
}
