"use client";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { DISCOVERIES, PLANTS, SPOTS, STAGES, type GardenView } from "@/lib/garden";
import type { GardenState, PlantId } from "@/lib/types";
import { AwarenessPlant, BalancePond, ConnectionVines, DECOR_ART, Defs, FIND_ART, FocusTree, RecoveryFlowers, seeded } from "./plants";

const W = 1600, H = 900;
/** The landscape carries on past the frame, so plants on the right can be centred beside an open panel. */
const MORE = 640;
/** Where each plant stands, how large it is, and where its label and click area sit. */
const PLACE: Record<PlantId, { x: number; y: number; k: number; top: number[]; hit: [number, number, number]; zoom: number; lookY: number }> = {
  connection: { x: 815, y: 560, k: 0.98, top: [120, 300, 305, 305, 305], hit: [175, 290, 10], zoom: 1.55, lookY: -120 },
  focus: { x: 455, y: 640, k: 1, top: [80, 150, 340, 440, 500], hit: [150, 400, 20], zoom: 1.35, lookY: -190 },
  awareness: { x: 1245, y: 610, k: 1.05, top: [80, 140, 180, 245, 280], hit: [105, 250, 20], zoom: 1.7, lookY: -110 },
  balance: { x: 815, y: 718, k: 1, top: [80, 100, 100, 100, 100], hit: [230, 78, 78], zoom: 1.55, lookY: 0 },
  recovery: { x: 1165, y: 772, k: 1, top: [80, 130, 170, 175, 180], hit: [180, 130, 60], zoom: 1.6, lookY: -60 },
};
const press = (fn: () => void) => ({
  role: "button", tabIndex: 0, onClick: fn,
  onKeyDown: (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } },
});

/** Firs and round trees in the distance. Each row is one path, so the background stays cheap to draw. */
function forest(seed: number, base: number, min: number, max: number, step: number) {
  const rnd = seeded(seed), n0 = (v: number) => v.toFixed(0);
  let d = `M-60 ${H}V${base - 6}Q400 ${base - 26} 800 ${base}T1660 ${base - 10}T${W + MORE} ${base}V${H}Z`;
  for (let x = -80; x < W + MORE; x += step * (0.45 + rnd() * 0.75)) {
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

const Layer = ({ depth, children, className = "" }: { depth: number; children: ReactNode; className?: string }) => (
  <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className={`g-layer ${className}`} style={{ "--d": depth } as React.CSSProperties}>{children}</svg>
);

const Backdrop = memo(function Backdrop() {
  const rows = useMemo(() => [forest(11, 440, 130, 250, 62), forest(29, 490, 130, 270, 80), forest(53, 535, 90, 215, 104)], []);
  const stars = useMemo(() => { const r = seeded(99); return Array.from({ length: 90 }, () => [r() * W, r() * 330, 0.5 + r() * 1.500, r() * 6]); }, []);
  return (
    <>
      <Layer depth={4}>
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--sky1)" /><stop offset=".34" stopColor="var(--sky2)" /><stop offset=".6" stopColor="var(--sky3)" /></linearGradient>
          <radialGradient id="halo"><stop offset="0" stopColor="var(--orb)" stopOpacity=".55" /><stop offset=".35" stopColor="var(--orb)" stopOpacity=".18" /><stop offset="1" stopColor="var(--orb)" stopOpacity="0" /></radialGradient>
          <radialGradient id="orbG" cx=".38" cy=".34" r=".75"><stop offset="0" stopColor="#fffdf4" /><stop offset="1" stopColor="var(--orb)" /></radialGradient>
        </defs>
        <rect x="-60" y="-60" width={W + MORE + 60} height={H + 120} fill="url(#sky)" />
        <g style={{ opacity: "var(--stars)" }}>{stars.map(([x, y, r, d], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fdf8ea" className={i % 4 ? "" : "g-twinkle"} style={i % 4 ? undefined : { animationDelay: `-${d}s` }} />)}</g>
        <circle cx="1010" cy="165" r="390" fill="url(#halo)" /><circle cx="1010" cy="165" r="54" fill="url(#orbG)" />
        <g style={{ opacity: "var(--moon)" }} fill="#c9c3b2"><circle cx="996" cy="150" r="9" opacity=".3" /><circle cx="1027" cy="176" r="13" opacity=".25" /><circle cx="1004" cy="191" r="6" opacity=".3" /></g>
      </Layer>
      <Layer depth={9}><path d={rows[0]} fill="var(--far1)" /></Layer>
      <div className="g-mist g-drift" style={{ top: 320 }} />
      <Layer depth={14}>
        <path d={rows[1]} fill="var(--far2)" />
      </Layer>
      <div className="g-mist g-drift" style={{ top: 385, animationDelay: "-12s" }} />
      <Layer depth={20}>
        <path d={rows[2]} fill="var(--far3)" />
      </Layer>
    </>
  );
});

const Ground = memo(function Ground() {
  const tufts = useMemo(() => {
    const r = seeded(7);
    return Array.from({ length: 200 }, () => { const y = 560 + Math.pow(r(), 0.8) * 330; return { x: r() * (W + MORE - 40), y, k: 0.35 + ((y - 540) / 340) * 1.05, t: r() }; }).sort((a, b) => a.y - b.y)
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
  return <Layer depth={46} className="g-front"><g transform="translate(-34 930)"><Fern /></g><g transform="translate(1640 930)"><Fern flip={-1} /></g><g transform="translate(1390 985) scale(.8)"><Fern flip={-1} /></g></Layer>;
});

const Butterfly = ({ i }: { i: number }) => (
  <g className={`g-fly g-fly${i}`}><g transform="scale(.9)"><g className="g-flap"><path d="M0 0C-6-18-24-20-23-6-22 2-8 4 0 0Z" fill="var(--petal2)" /><path d="M0 1C-10 2-17 9-11 14-5 17-1 8 0 1Z" fill="var(--petal3)" /></g><g transform="scale(-1 1)"><g className="g-flap"><path d="M0 0C-6-18-24-20-23-6-22 2-8 4 0 0Z" fill="var(--petal1)" /><path d="M0 1C-10 2-17 9-11 14-5 17-1 8 0 1Z" fill="var(--petal2)" /></g></g><path d="M0-7V9" stroke="#2b2430" strokeWidth="2.600" strokeLinecap="round" /></g></g>
);

export interface SceneProps {
  g: GardenState; view: GardenView; light: string; fish: number; finds: string[]; waiting: string[];
  focus: PlantId | null; pouring: Partial<Record<PlantId, number>>; spot: string | null; decorating: boolean; panel: boolean;
  onPlant: (id: PlantId) => void; onFind: (id: string) => void; onSpot: (id: string) => void;
}

export function Scene({ g, view, light, fish, finds, waiting, focus, pouring, spot, decorating, panel, onPlant, onFind, onSpot }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null);
  const [size, setSize] = useState({ w: 1200, h: 760 });
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [glide, setGlide] = useState(false); // Glide between places, but fit a new window size at once.
  useLayoutEffect(() => {
    const el = box.current!;
    const fit = () => { setGlide(false); setSize({ w: el.clientWidth, h: el.clientHeight }); };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => { setPan({ x: 0, y: 0 }); }, [focus, spot, decorating]);
  useEffect(() => { const t = setTimeout(() => setGlide(true), 60); return () => clearTimeout(t); }, [size]);

  // The camera: cover the frame, then look at the chosen plant, never past the edge of the world.
  const wide = size.w >= 900;
  const base = Math.max(size.w / W, size.h / H) * 1.04;
  const at = decorating ? SPOTS.find((q) => q.id === spot) : undefined;
  const place = focus ? PLACE[focus] : at ? { x: at.x, y: at.y, zoom: 1.2, lookY: -110 } : null;
  const z = base * (place ? (wide ? place.zoom : Math.min(place.zoom, 1.2)) : 1);
  const aimX = place ? place.x : 815, aimY = place ? place.y + place.lookY : 470;
  const midY = size.h * (!wide && panel ? 0.2 : 0.52); // Above the sheet that panels become on a phone.
  const midX = wide && panel ? (size.w - 410) / 2 : size.w / 2;
  const clamp = (v: number, room: number) => Math.min(-0.012 * W * z, Math.max(room - (W + (wide && panel ? MORE - 60 : 0)) * z * 0.988, v));
  const clampY = (v: number, room: number) => Math.min(-0.012 * H * z, Math.max((!wide && panel ? room * 0.42 : room) - H * z * 0.988, v));
  const x = clamp(midX - aimX * z + pan.x, size.w), y = clampY(midY - aimY * z + pan.y, size.h);

  const still = () => document.documentElement.classList.contains("calm") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (d) {
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) < 8) return;
      if (!d.moved) box.current!.setPointerCapture(e.pointerId);
      d.moved = true;
      // Store only movement the camera can use, so dragging back responds at once.
      const nx = clamp(midX - aimX * z + d.px + dx, size.w) - (midX - aimX * z), ny = clampY(midY - aimY * z + d.py + dy, size.h) - (midY - aimY * z);
      setPan({ x: nx, y: ny });
    } else if (e.pointerType === "mouse" && !still()) {
      const r = box.current!.getBoundingClientRect();
      world.current!.style.setProperty("--px", String(((e.clientX - r.left) / r.width - 0.5) * -1));
      world.current!.style.setProperty("--py", String(((e.clientY - r.top) / r.height - 0.5) * -1));
    }
  };
  const stop = () => { const moved = drag.current?.moved; if (moved) setTimeout(() => { drag.current = null; }); else drag.current = null; };
  const guard = (fn: () => void) => press(() => { if (!drag.current?.moved) fn(); });

  const plant = (id: PlantId): ReactNode => {
    const st = view.plants[id].stage;
    return id === "focus" ? <FocusTree stage={st} /> : id === "recovery" ? <RecoveryFlowers stage={st} /> : id === "awareness" ? <AwarenessPlant stage={st} /> : id === "connection" ? <ConnectionVines stage={st} /> : <BalancePond stage={st} fish={fish} />;
  };
  const draw = (id: PlantId) => {
    const p = PLACE[id], v = view.plants[id], info = PLANTS.find((q) => q.id === id)!;
    const [hw, up, down] = p.hit;
    const top = p.top[v.stage];
    return (
      <g key={id} transform={`translate(${p.x} ${p.y})`}>
        <g {...guard(() => onPlant(id))} aria-label={`${info.name}, ${STAGES[v.stage]}${v.waiting ? ", ready to water" : ""}`} className="g-plant" data-on={focus === id || undefined}>
          <rect x={-hw} y={-up} width={hw * 2} height={up + down} rx="40" fill="transparent" className="g-hit" />
          <g transform={`scale(${p.k})`}><g key={v.stage} className="g-grow">{plant(id)}</g></g>
          <g transform={`translate(0 ${-top * p.k - 14})`} className="g-tag" style={{ pointerEvents: "none" }}><rect x="-92" y="-40" width="184" height="36" rx="18" fill="#061f1b" fillOpacity=".82" /><text y="-16" textAnchor="middle" fill="#f6f0df" fontSize="19" fontWeight="600">{info.name}</text></g>
          {v.waiting > 0 && <g transform={`translate(0 ${-top * p.k - 20})`} className="g-ready" style={{ pointerEvents: "none" }}><g className="g-bob"><circle r="42" fill="url(#glow)" /><circle r="21" fill="#0c3a33" stroke="#cdeee4" strokeWidth="2" /><path d="M0-12C7-3 9 2 9 5A9 9 0 0 1-9 5C-9 2-7-3 0-12Z" fill="#9fe3e6" /></g></g>}
        </g>
        {pouring[id] ? (
          <g key={pouring[id]} aria-hidden="true" style={{ pointerEvents: "none" }}>
            {Array.from({ length: 26 }, (_, i) => <path key={i} className="g-drop" d="M0-9C5-2 6 1 6 4A6 6 0 0 1-6 4C-6 1-5-2 0-9Z" fill="#bdeff2" style={{ "--x": `${((i * 61) % (hw * 1.7)) - hw * 0.85}px`, "--y": `${-Math.max(top * p.k, 120) - 50}px`, animationDelay: `${(i % 13) * 0.09}s` } as React.CSSProperties} />)}
            {[0, 1].map((i) => <ellipse key={i} cy="4" rx={hw * 0.8} ry={hw * 0.2} fill="none" stroke="#bdeff2" strokeWidth="2.500" className="g-splash" style={{ animationDelay: `${0.7 + i * 0.35}s` }} />)}
          </g>
        ) : null}
      </g>
    );
  };
  const decor = (id: string) => {
    const s = SPOTS.find((q) => q.id === id)!;
    const has = g.decor[id];
    if (!has && !decorating) return null;
    const body = has ? DECOR_ART[has] : <g><ellipse rx="42" ry="13" fill="#0c3a33" fillOpacity=".7" stroke="#cdeee4" strokeWidth="2.500" strokeDasharray="8 7" /><path d="M-9 0H9M0-9V9" stroke="#f6f0df" strokeWidth="4" strokeLinecap="round" /></g>;
    return (
      <g key={id} transform={`translate(${s.x} ${s.y}) scale(${s.k})`}>
        {decorating ? <g {...guard(() => onSpot(id))} aria-label={`Decorate: ${s.name}`} className="g-spot" data-on={spot === id || undefined}><ellipse rx="64" ry="24" fill="transparent" />{spot === id && <ellipse cy="2" rx="70" ry="20" fill="none" stroke="#f6e7b4" strokeWidth="3" />}{body}</g> : <g key={has} className="g-grow">{body}</g>}
      </g>
    );
  };

  return (
    <div ref={box} className="g-stage" data-light={light} data-bloom={g.bloom} onPointerDown={(e) => { if (e.button === 0) drag.current = { x: e.clientX, y: e.clientY, px: x - (midX - aimX * z), py: y - (midY - aimY * z), moved: false }; }} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={() => { if (!drag.current?.moved) drag.current = null; }}>
      <div ref={world} className="g-world" data-glide={glide || undefined} style={{ width: W, height: H, transform: `translate(${x}px, ${y}px) scale(${z})` }}>
        <Backdrop />
        <svg viewBox={`0 0 ${W} ${H}`} className="g-layer" style={{ "--d": 26 } as React.CSSProperties} role="group" aria-label="Your garden">
          <Defs />
          <Ground />
          {draw("connection")}
          {decor("pond")}{decor("tree")}
          {draw("awareness")}
          {draw("focus")}
          {draw("balance")}
          {decor("meadow")}{decor("path")}
          {draw("recovery")}
          {decor("shore")}
          {DISCOVERIES.filter((d) => finds.includes(d.id)).map((d) => <g key={d.id} transform={`translate(${d.x} ${d.y}) scale(.85)`} style={{ pointerEvents: "none" }}><g className="g-grow">{FIND_ART[d.id]}</g></g>)}
          {DISCOVERIES.filter((d) => waiting.includes(d.id)).map((d) => (
            <g key={d.id} transform={`translate(${d.x} ${d.y})`}><g {...guard(() => onFind(d.id))} aria-label="Something new is glimmering here" className="g-find"><circle r="34" fill="transparent" /><circle r="40" fill="url(#glow)" className="g-pulse" /><path className="g-spark" d="M0-20C2-5 5-2 20 0 5 2 2 5 0 20-2 5-5 2-20 0-5-2-2-5 0-20Z" fill="#fff8dc" /></g></g>
          ))}
          {g.wildlife && <g aria-hidden="true" style={{ pointerEvents: "none" }}>
            {light !== "night" && Array.from({ length: Math.min(3, 1 + view.stage) }, (_, i) => <Butterfly key={i} i={i} />)}
            {light !== "day" && Array.from({ length: 10 + view.stage * 5 }, (_, i) => <circle key={i} cx={120 + ((i * 397) % 1360)} cy={470 + ((i * 173) % 340)} r="3" fill="#f3f7a8" className="g-mote" style={{ animationDelay: `${(i * -1.7) % 9}s`, animationDuration: `${7 + (i % 5)}s` }} />)}
            {light === "day" && Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={(i * 397) % 1500} cy={260 + ((i * 97) % 200)} rx="6" ry="3.500" fill="var(--petal1)" className="g-petal" style={{ animationDelay: `${i * -2.1}s` }} />)}
          </g>}
        </svg>
        <Foreground />
      </div>
      <div className="g-tint" aria-hidden="true" />
    </div>
  );
}
