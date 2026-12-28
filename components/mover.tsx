"use client";
import { useEffect, useRef, useState } from "react";
import { FLOOR, MOVES, poseAt, solve, stills, dir, type Limb, type Move, type MoveStep, type Pose, type Skeleton, type XY } from "@/lib/moves";
import { useApp } from "@/lib/store";

/* A plain line figure: round head, one line per limb. All colours come from the app's theme in globals.css. */
const BODY = "var(--color-primary)", WOOD = "var(--color-wood)", WATER = "var(--color-violet)";
const PANEL = "var(--color-tint-mid)";
const GROUND = "color-mix(in srgb, var(--color-secondary) 45%, var(--color-tint-mid))";
/** Limbs on the far side are paler, so left and right stay easy to tell apart. */
const FAR = "color-mix(in srgb, var(--color-primary) 52%, var(--color-tint-mid))";
const LINE = 10.5, HEAD = 16.5;

const f1 = (n: number) => n.toFixed(1);
const P = (p: XY) => `${f1(p[0])} ${f1(p[1])}`;
const along = (a: XY, b: XY, k: number): XY => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

const Leg = ({ l, from, color, foot }: { l: Limb; from: XY; color: string; foot: boolean }) => (
  <path d={`M${P(from)}L${P(l.b)}L${P(l.c)}${foot ? `l${P(dir(l.end, 13))}` : ""}`} stroke={color} />
);
/** Ends in a short hand, which matters when the wrist is what moves. */
const Arm = ({ l, from, color }: { l: Limb; from?: XY; color: string }) => (
  <path d={`M${P(from ?? l.a)}${from ? `L${P(l.a)}` : ""}L${P(l.b)}L${P(l.c)}l${P(dir(l.end, 10))}`} stroke={color} />
);

/** Eyes appear only when the head or eyes are what the step is about. */
function Head({ s, p, face }: { s: Skeleton; p: Pose; face: boolean }) {
  const x = p.turn * 8;
  return (
    <g transform={`translate(${P(s.head)}) rotate(${f1(s.headAngle)})`}>
      <circle r={HEAD} fill={BODY} />
      {face && [-5.5, 5.5].map((e) => p.eyes > 0.3
        ? <ellipse key={e} cx={f1(e + x)} cy="-1" rx="2" ry={f1(2.6 * p.eyes)} fill={PANEL} />
        : <path key={e} d={`M${f1(e + x - 3)}-1q3 2.600 6 0`} stroke={PANEL} strokeWidth="1.800" fill="none" strokeLinecap="round" />)}
    </g>
  );
}

function Feel({ step, s, p, t }: { step: MoveStep; s: Skeleton; p: Pose; t: number }) {
  if (!step.feel) return null;
  const { at } = step.feel;
  const front = step.view === "front", tilt = s.headAngle;
  const spot: Record<string, [XY, number, number]> = {
    neckL: [[s.neck[0] + (tilt > 0 ? -7 : 7), s.neck[1] - 5], 14, 14], neckR: [[s.neck[0] + 7, s.neck[1] - 5], 14, 14],
    shoulders: [along(s.armN.a, s.armF.a, 0.5), front ? 36 : 19, 16], back: [front ? s.mid : along(s.mid, s.neck, 0.45), 18, 24],
    chest: [along(s.neck, s.mid, 0.5), 18, 20], thighN: [along(s.legN.a, s.legN.b, 0.55), 21, 21], thighF: [along(s.legF.a, s.legF.b, 0.55), 21, 21], backThighN: [along(s.legN.a, s.legN.b, 0.7), 21, 21],
    calfN: [along(s.legN.b, s.legN.c, 0.45), 18, 21], calfF: [along(s.legF.b, s.legF.c, 0.45), 18, 21], forearmN: [along(s.armN.b, s.armN.c, 0.45), 21, 15],
    sideL: [[s.mid[0] + (s.up >= 0 ? -7 : 7), s.mid[1] - 4], 16, 28], sideR: [[s.mid[0] + 7, s.mid[1] - 4], 16, 28],
  };
  const [c, rx, ry] = spot[at];
  // The leg holding still isn't the one working, so follow whichever leg is raised.
  const where = at === "thighN" && step.frames && s.legF.b[1] < s.legN.b[1] - 1 && s.legF.c[1] < s.legN.c[1] - 10 ? along(s.legF.a, s.legF.b, 0.55) : c;
  const k = 1 + 0.12 * Math.sin(t * 3.2);
  // Fades out as the body returns to the middle, when nothing is being stretched.
  const work = at === "neckL" ? Math.abs(tilt) / 20 : at.startsWith("side") ? Math.abs(s.up) / 12 : at === "back" && front ? Math.abs(p.twist) : 1;
  return <g opacity={f1(Math.min(1, work))} transform={`translate(${P(where)}) scale(${f1(k * 10)}) scale(.1)`}><ellipse rx={rx} ry={ry} fill="var(--color-glow)" opacity=".3" /><ellipse rx={rx * 0.62} ry={ry * 0.62} fill="var(--color-glow)" opacity=".5" /></g>;
}

function Behind({ step, s }: { step: MoveStep; s: Skeleton }) {
  const has = (p: string) => step.props?.includes(p as never);
  const x = step.base?.foot ? step.base.foot - 48 : s.legN.a[0]; // The chair stays put when the person stands.
  const seat = FLOOR - 53 + 10, low = FLOOR - 5;
  const desk = has("desk") ? 198 : 182;
  return (
    <g stroke={WOOD} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none">
      {has("stool") && <path d={`M${x - 24} ${seat}H${x + 22}M${x - 20} ${seat}V${low}M${x + 18} ${seat}V${low}`} />}
      {has("chair") && (step.view === "front"
        ? <path d={`M${s.hip[0] - 34} ${low}V${seat - 66}H${s.hip[0] + 34}V${low}M${s.hip[0] - 34} ${seat}H${s.hip[0] + 34}`} />
        : <path d={`M${x - 27} ${seat - 62}V${low}M${x - 27} ${seat}H${x + 20}V${low}`} />)}
      {has("wall") && <path d={`M253-40V${low}`} />}
      {(has("desk") || has("farDesk")) && <path d={`M${desk} 180H330M${desk + 12} 180V${low}M306 180V${low}`} />}
      {has("desk") && <><path d="M264 164h16l-2 11h-12Z" fill={WOOD} strokeWidth="3" /><path d="M272 160c-1-14-12-17-17-16 0 9 7 16 17 16Zm0-2c0-16 10-22 18-21 1 11-6 20-18 21Z" fill={BODY} stroke="none" /></>}
      {has("tap") && <><path d={`M200 180H330M212 180V${low}`} /><path d="M246 174v-48q0-16-15-16h-6q-9 0-9 10v4" stroke={BODY} /></>}
      {has("shelf") && <><path d="M210 150H306M224 152v18M292 152v18" /><path d="M266 116v26M278 108v34M290 120v22" stroke={BODY} /></>}
      {has("lamp") && <><path d="M282 134l8-24h14l8 24Z" fill="var(--color-highlight)" stroke="var(--color-highlight)" strokeWidth="4" /><path d={`M297 140V${has("farDesk") ? 176 : low}`} strokeWidth="6" /></>}
      {(has("window") || has("windowbird")) && <><rect x="200" y="44" width="112" height="128" rx="8" fill="#fff" /><path d="M286 98l-15 24h9l-10 16h32l-10-16h9Z" fill={GROUND} stroke="none" /><path d="M286 138v28" strokeWidth="5" /><path d="M256 44v128" strokeWidth="5" /></>}
    </g>
  );
}

function Scenery({ m, step, t }: { m: Move; step: MoveStep; t: number }) {
  const go = (step.scroll ?? 0) * t;
  const wrap = (x: number, w: number) => ((x % w) + w) % w;
  // Trees or windows sliding past show that the person is getting somewhere.
  return (
    <>
      <rect x="-200" y="-100" width="800" height="600" fill={PANEL} />
      {step.scroll && [0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${f1(wrap(i * 150 - go * 0.55, 600) - 110)} ${FLOOR}) scale(${i % 2 ? 1 : 0.8})`} opacity=".55">
          {m.outdoors ? <><path d="M0 0v-60" stroke={WOOD} strokeWidth="8" /><circle cy="-88" r="36" fill={GROUND} /></> : <rect x="-32" y="-200" width="64" height="84" rx="8" fill="#fff" stroke={GROUND} strokeWidth="6" />}
        </g>
      ))}
      <path d={`M-200 ${FLOOR + 1}H600`} stroke={GROUND} strokeWidth="7" />
      {step.scroll && [0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${f1(wrap(i * 90 - go, 540) - 80)} ${FLOOR + 14}h${i % 2 ? 16 : 28}`} stroke={GROUND} strokeWidth="5" strokeLinecap="round" />)}
    </>
  );
}

function Held({ step, s, t }: { step: MoveStep; s: Skeleton; t: number }) {
  const has = (p: string) => step.props?.includes(p as never);
  const d = dir(s.armN.end, 8), n: XY = [s.armN.c[0] + d[0], s.armN.c[1] + d[1]];
  if (has("phoneEar")) return <rect x="-6" y="-14" width="12" height="25" rx="3.500" fill={WOOD} transform={`translate(${P(n)}) rotate(${step.view === "front" ? -14 : 12})`} />;
  if (has("phoneN")) return <rect x={n[0] - 8} y={n[1] - 9} width="26" height="8" rx="3" fill={WOOD} />;
  if (has("pen")) return <><rect x="196" y="171" width="46" height="5" rx="1.500" fill="#fff" /><path d={`M${P(n)}l-5-17`} stroke={WOOD} strokeWidth="5" strokeLinecap="round" /></>;
  if (has("book")) return <g transform={`translate(${P(n)}) rotate(-20)`}><path d="M-3-19Q9-25 23-19V8Q9 2-3 8Z" fill={WOOD} /><path d="M1-14Q10-18 19-14" stroke="#fff" strokeWidth="2.500" fill="none" strokeLinecap="round" /></g>;
  if (has("laptop")) { const a = Math.max(4, Math.min(104, (172 - s.armN.c[1]) * 4.2)); const e: XY = [252 - Math.cos((a * Math.PI) / 180) * 42, 172 - Math.sin((a * Math.PI) / 180) * 42]; return <path d={`M210 173h42L${P(e)}`} stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />; }
  if (has("glass")) {
    const drink = Math.max(0, (118 - n[1]) / 30);
    const fill = step.pour ? Math.min(1, (t % 6) / 4.5) : 0.75;
    return <g transform={`translate(${P(n)}) rotate(${f1(-52 * Math.min(1, drink))})`}><path d="M-9-19H11L9 11H-7Z" fill="#fff" /><path d={`M${f1(-7 - 1.6 * fill)} ${f1(11 - 25 * fill)}H${f1(9 + 1.6 * fill)}L9 11H-7Z`} fill={WATER} />{step.pour && fill < 1 && <path d="M1-22V6" stroke={WATER} strokeWidth="4" strokeLinecap="round" />}</g>;
  }
  return null;
}

/** One drawn frame of a step. */
export function Figure({ move, step, t, label }: { move: Move; step: MoveStep; t: number; label?: string }) {
  const { pose: p } = poseAt(step, t);
  const s = solve(p, step.view);
  const front = step.view !== "side";
  const [x, y, w] = step.cam ?? [0, 32, 350];
  const face = step.view === "face" || (front && !!step.frames?.some((f) => f.p.turn || Math.abs(f.p.head ?? 0) > 20));
  // Feet are drawn only where the exercise is about them.
  const foot = !front && /^(calf|backThigh)/.test(step.feel?.at ?? "");
  const gaze = step.props?.some((q) => q.startsWith("window"));
  const chest: XY = [s.neck[0], s.neck[1] + 7];
  // When the body turns, the arms cross it. A panel-coloured edge keeps them from merging.
  const edge = (l: Limb) => front && Math.abs(p.twist) > 0.05 && <path d={`M${P(along(l.a, l.b, 0.6))}L${P(l.b)}L${P(l.c)}l${P(dir(l.end, 10))}`} stroke={PANEL} strokeWidth={LINE + 7} opacity={f1(Math.min(1, Math.abs(p.twist) * 3))} />;
  // A curve that passes through the middle of the back.
  const bend: XY = [s.mid[0] * 2 - (s.neck[0] + s.hip[0]) / 2, s.mid[1] * 2 - (s.neck[1] + s.hip[1]) / 2];
  return (
    <svg viewBox={`${x} ${y} ${w} ${w * 0.8}`} className="block h-full w-full" preserveAspectRatio="xMidYMid slice" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <Scenery m={move} step={step} t={t} />
      <Behind step={step} s={s} />
      {gaze && <path d={`M${f1(s.head[0] + 24)} ${f1(s.head[1] - 1)}L278 112`} stroke={WOOD} strokeWidth="4" strokeDasharray="1 10" strokeLinecap="round" strokeDashoffset={f1(-t * 14)} />}
      {step.props?.includes("windowbird") && <path transform={`translate(${f1(228 + 14 * Math.sin(t * 0.7))} ${f1(80 + 6 * Math.sin(t * 2))})`} d={`M-10 ${f1(-5 * Math.sin(t * 9))}Q-4-4 0 0 4-4 10 ${f1(-5 * Math.sin(t * 9))}`} stroke={BODY} strokeWidth="3.500" fill="none" strokeLinecap="round" />}
      <Feel step={step} s={s} p={p} t={t} />
      <g fill="none" strokeWidth={LINE} strokeLinecap="round" strokeLinejoin="round">
        {front
          ? <><Leg l={s.legF} from={s.hip} color={BODY} foot={false} /><Leg l={s.legN} from={s.hip} color={BODY} foot={false} /></>
          : <><Leg l={s.legF} from={s.hip} color={FAR} foot={foot} /><Arm l={s.armF} color={FAR} /></>}
        <path d={`M${P(front ? chest : s.neck)}Q${P(bend)} ${P(s.hip)}`} stroke={BODY} />
        {!front && <Leg l={s.legN} from={s.hip} color={BODY} foot={foot} />}
        {front && <>{edge(s.armF)}<Arm l={s.armF} from={chest} color={BODY} /></>}
      </g>
      <Head s={s} p={p} face={face} />
      <Held step={step} s={s} t={t} />
      <g fill="none" strokeWidth={LINE} strokeLinecap="round" strokeLinejoin="round">{edge(s.armN)}<Arm l={s.armN} from={front ? chest : undefined} color={BODY} /></g>
    </svg>
  );
}

/** Seconds since the animation began. Stands still when paused, off-screen or when motion is reduced. */
export function useClock(playing: boolean, resetKey: unknown) {
  const [t, setT] = useState(0);
  const at = useRef(0);
  useEffect(() => { at.current = 0; setT(0); }, [resetKey]);
  useEffect(() => {
    if (!playing) return;
    let id = 0, last = performance.now(), drawn = 0;
    const tick = (now: number) => {
      at.current += Math.min(0.1, (now - last) / 1000);
      last = now;
      if (now - drawn > 24) { drawn = now; setT(at.current); }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, resetKey]);
  return t;
}
/** True when either the device or the app asks for less motion. */
export function useCalm() {
  const own = useApp().settings.reduceMotion;
  const [sys, setSys] = useState(false);
  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setSys(q.matches);
    on();
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  return own || sys;
}

/** Small preview for cards. Rests on a clear pose and moves while pointed at, focused or tapped. */
export function MovePreview({ id, playing, className = "" }: { id: string; playing: boolean; className?: string }) {
  const m = MOVES[id];
  const calm = useCalm();
  const step = m.steps[PREVIEW_STEP[id] ?? 0];
  const t = useClock(playing && !calm, id);
  const rest = stills(step)[step.loop ? 0 : Math.min(1, step.frames!.length - 1)];
  return <div className={className}><Figure move={m} step={step} t={playing && !calm ? t + (step.loop ? rest : 0) : PREVIEW_REST[id] ?? rest} /></div>;
}
const PREVIEW_STEP: Record<string, number> = { "desk-stretch": 1, "stand-reset": 0, "seated-twist": 1, "wrist-reset": 0, "chair-strength": 1, "walk-10": 1, "walk-meeting": 1, hydrate: 2, "eye-rest": 0, "evening-routine": 1, "leg-stretch": 0 };
const PREVIEW_REST: Record<string, number> = { "desk-stretch": 3, "seated-twist": 3.5, "wrist-reset": 3 };
