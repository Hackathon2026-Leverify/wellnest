"use client";
import { useEffect, useRef, useState } from "react";
import { FLOOR, MOVES, poseAt, solve, stills, dir, type Limb, type Move, type MoveStep, type Pose, type Skeleton, type XY } from "@/lib/moves";
import { useApp } from "@/lib/store";

const PEOPLE = [
  { skin: "#9c5f3c", shade: "#824b2d", hair: "#2b1c17", top: "#e58a4e", topD: "#c96f36", leg: "#2f5f8c", legD: "#234a6f", shoe: "#fff6e3", style: "bun" },
  { skin: "#e6b088", shade: "#cc9169", hair: "#6b3a1f", top: "#2f7d4f", topD: "#23633d", leg: "#463a35", legD: "#342a26", shoe: "#e3b04b", style: "short" },
  { skin: "#6e4129", shade: "#57311e", hair: "#1c1412", top: "#f2c14e", topD: "#d7a331", leg: "#17402f", legD: "#0f2f22", shoe: "#fff6e3", style: "curls" },
  { skin: "#f0c4a0", shade: "#d9a57d", hair: "#3b2a24", top: "#c8553d", topD: "#a94330", leg: "#33577a", legD: "#26445f", shoe: "#fff6e3", style: "bob" },
];
type Person = (typeof PEOPLE)[number];
const SCENES = {
  sun: { bg: "#f9dc9a", disc: "#fbeac1", floor: "#e5b869" }, mist: { bg: "#bcd8ea", disc: "#d9eaf4", floor: "#8fb9d4" }, leaf: { bg: "#b9d9a8", disc: "#d6e9ca", floor: "#8dbb7b" },
  clay: { bg: "#f0b993", disc: "#f7d6bd", floor: "#d9946a" }, night: { bg: "#2b4a69", disc: "#3a6085", floor: "#1f3850" }, park: { bg: "#bfe0ee", disc: "#fbe3a2", floor: "#7fb56d" },
};
const f1 = (n: number) => n.toFixed(1);
const P = (p: XY) => `${f1(p[0])} ${f1(p[1])}`;
const along = (a: XY, b: XY, k: number): XY => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

function Leg({ l, color, shoe, front, side }: { l: Limb; color: string; shoe: string; front: boolean; side: number }) {
  const d = dir(l.end, 15);
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      {front ? <path d={`M${P(l.c)}l${side * 4} 3`} stroke={shoe} strokeWidth="13" /> : <><path d={`M${P(l.c)}l${P(d)}`} stroke={shoe} strokeWidth="11" /></>}
      <path d={`M${P(l.a)}L${P(l.b)}`} stroke={color} strokeWidth="22" />
      <path d={`M${P(l.b)}L${P(along(l.b, l.c, 0.9))}`} stroke={color} strokeWidth="16.500" />
    </g>
  );
}
function Arm({ l, who, far = false }: { l: Limb; who: Person; far?: boolean }) {
  const skin = far ? who.shade : who.skin, cloth = far ? who.topD : who.top;
  const h = dir(l.end, 11);
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={`M${P(l.a)}L${P(l.b)}L${P(l.c)}`} stroke={skin} strokeWidth="11" />
      <path d={`M${P(l.c)}l${P(h)}`} stroke={skin} strokeWidth="10.500" />
      <path d={`M${P(l.a)}L${P(along(l.a, l.b, 0.62))}`} stroke={cloth} strokeWidth="15.500" />
    </g>
  );
}

function Head({ s, p, who, front }: { s: Skeleton; p: Pose; who: Person; front: boolean }) {
  const eye = Math.max(0.08, p.eyes);
  const x = p.turn * 7;
  return (
    <g transform={`translate(${P(s.head)}) rotate(${f1(s.headAngle)})`}>
      {front ? <>
        {who.style === "bob" && <path d="M-19-4C-21-26 21-26 19-4l1 20c0 5-7 5-8 0h-24c-1 5-8 5-8 0Z" fill={who.hair} />}
        {who.style === "bun" && <circle cy="-23" r="8" fill={who.hair} />}
        {who.style === "curls" && [[-14, -10], [-8, -18], [0, -21], [8, -18], [14, -10], [-17, -2], [17, -2]].map(([a, b]) => <circle key={a} cx={a} cy={b} r="8" fill={who.hair} />)}
        <circle cx={-16 + x * 0.3} cy="2" r="4" fill={who.shade} opacity={p.turn < -0.4 ? 0 : 1} /><circle cx={16 + x * 0.3} cy="2" r="4" fill={who.shade} opacity={p.turn > 0.4 ? 0 : 1} />
        <path d="M-16-3C-16-20 16-20 16-3v5c0 10-8 17-16 17S-16 12-16 2Z" fill={who.skin} />
        <path d={who.style === "short" ? "M-17-1C-20-24 20-26 17-1c-3-6-5-9-9-10-7 3-14 3-19 1-3 2-5 5-6 9Z" : "M-17 0C-18-22 18-22 17 0c-3-8-9-11-17-11S-14-8-17 0Z"} fill={who.hair} />
        {[-6, 6].map((e) => <g key={e} transform={`translate(${e + x} 2)`}>{eye > 0.3 ? <ellipse rx="1.900" ry={2.4 * eye} fill="#2a1b14" /> : <path d="M-3 0q3 2.600 6 0" stroke="#2a1b14" strokeWidth="1.600" fill="none" strokeLinecap="round" />}<path d="M-3.200-5.500q3.200-1.800 6.400 0" stroke={who.hair} strokeWidth="1.500" fill="none" strokeLinecap="round" /></g>)}
        <ellipse cx={-9 + x} cy="8" rx="3" ry="2" fill="#d8604a" opacity=".28" /><ellipse cx={9 + x} cy="8" rx="3" ry="2" fill="#d8604a" opacity=".28" />
        <path d={`M${x} 4v3`} stroke={who.shade} strokeWidth="1.800" strokeLinecap="round" /><path d={`M${-4.5 + x} 11q4.500 4 9 0`} stroke="#5a2418" strokeWidth="1.800" fill="none" strokeLinecap="round" />
      </> : <>
        {who.style === "bun" && <circle cx="-17" cy="-10" r="8" fill={who.hair} />}
        {who.style === "bob" && <path d="M10-14C-2-25-20-18-19 0l0 14c1 5 10 5 12 1Z" fill={who.hair} />}
        <path d="M-13-4C-13-20 14-20 14-4l0 3 4.500 6-4 1.500c0 7-3 11-9 11-11 0-18.500-9-18.500-21.500Z" fill={who.skin} />
        <path d={who.style === "bob" ? "M14-7C12-24-20-24-18 2l1 6c7-1 11-8 12-14 7 1 13 2 19-1Z" : "M14-8C12-24-19-24-17 1c0 5 2 8 5 10 3-3 3-6 3-9 2-5 4-8 6-9 6 1 11 1 17-1Z"} fill={who.hair} />
        {who.style === "curls" && [[-13, -8], [-8, -16], [1, -19], [9, -15], [-15, 1]].map(([a, b]) => <circle key={a} cx={a} cy={b} r="7" fill={who.hair} />)}
        <circle cx="-4" cy="2" r="3.600" fill={who.shade} />
        <ellipse cx="9" cy="-1" rx="1.700" ry={2.4 * eye} fill="#2a1b14" /><path d="M6.500-6.500q3-1.500 5.500 0" stroke={who.hair} strokeWidth="1.500" fill="none" strokeLinecap="round" />
        <path d="M8 10q3 1.500 5.500-.5" stroke="#5a2418" strokeWidth="1.700" fill="none" strokeLinecap="round" /><ellipse cx="5" cy="6" rx="3" ry="2" fill="#d8604a" opacity=".28" />
      </>}
    </g>
  );
}

function Feel({ step, s, p, t }: { step: MoveStep; s: Skeleton; p: Pose; t: number }) {
  if (!step.feel) return null;
  const { at } = step.feel;
  const tilt = s.headAngle;
  const spot: Record<string, [XY, number, number]> = {
    neckL: [[s.neck[0] + (tilt > 0 ? -9 : 9), s.neck[1] - 6], 9, 13], neckR: [[s.neck[0] + 9, s.neck[1] - 6], 9, 13],
    shoulders: [along(s.armN.a, s.armF.a, 0.5), step.view === "front" ? 27 : 14, 11], back: [step.view === "front" ? s.mid : [s.mid[0] - 12, s.mid[1] - 14], 13, 20],
    chest: [[s.neck[0] + 6, s.neck[1] + 20], 13, 14], thighN: [along(s.legN.a, s.legN.b, 0.55), 15, 15], thighF: [along(s.legF.a, s.legF.b, 0.55), 15, 15], backThighN: [along(s.legN.a, s.legN.b, 0.7), 15, 15],
    calfN: [along(s.legN.b, s.legN.c, 0.4), 12, 16], calfF: [along(s.legF.b, s.legF.c, 0.4), 12, 16], forearmN: [along(s.armN.b, s.armN.c, 0.45), 17, 9],
    sideL: [[s.mid[0] + (s.up >= 0 ? -17 : 17), s.mid[1] - 4], 10, 25], sideR: [[s.mid[0] + 17, s.mid[1] - 4], 10, 25],
  };
  const [c, rx, ry] = spot[at];
  // The leg holding still isn't the one working, so follow whichever leg is raised.
  const where = at === "thighN" && step.frames && s.legF.b[1] < s.legN.b[1] - 1 && s.legF.c[1] < s.legN.c[1] - 10 ? along(s.legF.a, s.legF.b, 0.55) : c;
  const k = 1 + 0.12 * Math.sin(t * 3.2);
  // Fades out as the body returns to the middle, when nothing is being stretched.
  const work = at === "neckL" ? Math.abs(tilt) / 20 : at.startsWith("side") ? Math.abs(s.up) / 12  : at === "back" && p.twist !== undefined && step.view === "front" ? Math.abs(p.twist) : 1;
  return <g opacity={f1(Math.min(1, work))} transform={`translate(${P(where)}) scale(${f1(k * 10)}) scale(.1)`}><ellipse rx={rx * 1.35} ry={ry * 1.35} fill="#ff4d2e" opacity=".18" /><ellipse rx={rx * 0.8} ry={ry * 0.8} fill="#ff4d2e" opacity=".34" /></g>;
}

function Behind({ step, s, view }: { step: MoveStep; s: Skeleton; view: string }) {
  const has = (p: string) => step.props?.includes(p as never);
  const wood = "#7d4425", pale = "#fff6e3";
  const seat = s.legN.a;
  const cx = step.base?.foot ? step.base.foot - 48 : seat[0];
  const cy = FLOOR - 53 + 11;
  return (
    <>
      {has("stool") && <g stroke="#17402f" strokeLinecap="round"><path d={`M${cx - 24} ${cy + 3}H${cx + 24}`} strokeWidth="9" /><path d={`M${cx - 18} ${cy + 6}l-5 ${FLOOR - cy - 8}M${cx + 18} ${cy + 6}l5 ${FLOOR - cy - 8}`} strokeWidth="6" /></g>}
      {has("chair") && (view === "front"
        ? <g><rect x={seat[0] - 10 - 31} y={cy - 78} width="62" height="58" rx="12" fill="#17402f" /><path d={`M${seat[0] - 10} ${cy - 24}V${cy}`} stroke="#0f2f22" strokeWidth="9" /><rect x={seat[0] - 10 - 36} y={cy - 4} width="72" height="13" rx="6.500" fill="#0f2f22" /><path d={`M${seat[0] - 42} ${cy + 6}l-4 44M${seat[0] + 22} ${cy + 6}l4 44`} stroke="#0f2f22" strokeWidth="6" strokeLinecap="round" /></g>
        : <g stroke="#17402f" strokeLinecap="round" fill="none"><path d={`M${cx - 21} ${cy - 62}L${cx - 19} ${cy + 3}H${cx + 24}`} strokeWidth="9" strokeLinejoin="round" /><path d={`M${cx - 18} ${cy + 6}l-5 ${FLOOR - cy - 8}M${cx + 20} ${cy + 6}l4 ${FLOOR - cy - 8}`} strokeWidth="6" /></g>)}
      {has("wall") && <g><rect x="249" y="-40" width="140" height={FLOOR + 40} fill={pale} /><path d={`M249-40V${FLOOR}`} stroke="#e0c9a0" strokeWidth="4" /><rect x="249" y={FLOOR - 12} width="140" height="12" fill="#e0c9a0" /></g>}
      {(has("desk") || has("farDesk")) && <g><rect x={has("desk") ? 194 : 178} y="176" width="130" height="9" rx="4" fill={wood} /><path d={`M${has("desk") ? 208 : 206} 184V${FLOOR}M304 184V${FLOOR}`} stroke="#5f3219" strokeWidth="7" /></g>}
      {has("desk") && <g><path d="M262 176v-13h20v13" fill={pale} /><path d="M272 163c-1-14-12-17-17-16 0 9 7 16 17 16Zm0-2c0-16 10-22 18-21 1 11-6 20-18 21Z" fill="#2f7d4f" /></g>}
      {has("tap") && <g><rect x="196" y="176" width="150" height="14" rx="3" fill={pale} /><rect x="202" y="190" width="140" height={FLOOR - 190} fill="#5b93c9" /><path d="M246 176v-52q0-16-15-16h-6q-9 0-9 10v4" fill="none" stroke="#66737c" strokeWidth="8" strokeLinecap="round" /><path d="M236 176h20" stroke="#66737c" strokeWidth="7" strokeLinecap="round" /></g>}
      {has("shelf") && <g><rect x="206" y="146" width="100" height="9" rx="4" fill={wood} /><path d="M222 155v18M290 155v18" stroke="#5f3219" strokeWidth="5" /><rect x="262" y="112" width="9" height="34" fill="#c8553d" /><rect x="272" y="106" width="8" height="40" fill="#f2c14e" /><rect x="281" y="116" width="10" height="30" fill="#5b93c9" /></g>}
      {has("lamp") && <g><path d="M296 176v-46" stroke={pale} strokeWidth="4" /><path d="M280 132l8-22h16l8 22Z" fill="#f2c14e" /><path d="M280 132l-30 44h92l-30-44Z" fill="#f2c14e" opacity=".18" />{!has("farDesk") && <path d={`M296 176V${FLOOR}M284 ${FLOOR - 2}h24`} stroke={pale} strokeWidth="4" />}</g>}
      {(has("window") || has("windowbird")) && <g><rect x="196" y="40" width="120" height="136" rx="10" fill={pale} /><rect x="204" y="48" width="104" height="120" rx="5" fill="#bfe0ee" /><path d="M204 134q28-22 52-6t52-10v45a5 5 0 0 1-5 5h-94a5 5 0 0 1-5-5Z" fill="#8dbb7b" /><path d="m284 104-9 14h5l-7 11h22l-7-11h5Z" fill="#2f7d4f" /><path d="M284 129v6" stroke={wood} strokeWidth="3" /><path d="M256 48v120" stroke={pale} strokeWidth="5" /></g>}
    </>
  );
}

function Scenery({ m, step, t }: { m: Move; step: MoveStep; t: number }) {
  const scene = step.scene ?? m.scene;
  const c = SCENES[scene];
  const go = (step.scroll ?? 0) * t;
  const wrap = (x: number, w: number) => ((x % w) + w) % w;
  if (scene === "park") return (
    <>
      <rect x="-200" y="-100" width="800" height="600" fill={c.bg} /><circle cx="275" cy="62" r="24" fill="#f7c95c" />
      {[0, 1].map((i) => <path key={i} d="M0 215q55-62 118-26t102-20 120 4 60 42v60H0Z" transform={`translate(${f1(-wrap(go * 0.12, 400) + i * 399 - 40)} 0)`} fill="#a5cf97" />)}
      <rect x="-200" y={FLOOR - 26} width="800" height="300" fill={c.floor} />
      {[0, 1, 2, 3].map((i) => { const x = wrap(i * 135 - go * 0.55, 540) - 90; return <g key={i} transform={`translate(${f1(x)} ${FLOOR - 26}) scale(${i % 2 ? 1.05 : 0.8})`}><path d="M0 0v-42" stroke="#7d4425" strokeWidth="8" /><circle cy="-66" r="32" fill={i % 2 ? "#2f7d4f" : "#4a9560"} /><circle cx="-14" cy="-50" r="20" fill={i % 2 ? "#2f7d4f" : "#4a9560"} /></g>; })}
      <rect x="-200" y={FLOOR - 6} width="800" height="300" fill="#ecd6a8" />
      {[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cx={f1(wrap(i * 80 - go, 480) - 60)} cy={FLOOR + 9 + (i % 3) * 3} rx={5 + (i % 2) * 3} ry="2.200" fill="#cbae77" />)}
    </>
  );
  return (
    <>
      <rect x="-200" y="-100" width="800" height="600" fill={c.bg} />
      <circle cx="175" cy="140" r="122" fill={c.disc} />
      <rect x="-200" y={FLOOR - 2} width="800" height="300" fill={c.floor} />
      {step.scroll ? [0, 1, 2].map((i) => { const x = wrap(i * 180 - go, 540) - 100; return i === 1
        ? <g key={i} transform={`translate(${f1(x)} 0)`}><rect y="62" width="76" height="84" rx="8" fill="#fff6e3" /><rect x="7" y="69" width="62" height="70" rx="4" fill="#bfe0ee" /><path d="M7 120q18-14 32-4t30-6v25a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4Z" fill="#8dbb7b" /></g>
        : <g key={i} transform={`translate(${f1(x)} ${FLOOR - 2})`}><path d="M-15-34h30l-5 34h-20Z" fill="#c8553d" /><path d="M0-34C-4-66-26-72-34-68c2 20 14 32 34 34Zm0 0c0-34 14-52 30-54 6 26-6 48-30 54Z" fill="#2f7d4f" /></g>; }) : null}
      {m.scene === "night" && [[60, 40], [110, 22], [250, 34], [300, 70], [40, 92]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.6 + (i % 2)} fill="#fbeac1" opacity={0.5 + 0.4 * Math.sin(t * 1.5 + i)} />)}
    </>
  );
}

function Held({ step, s, t }: { step: MoveStep; s: Skeleton; t: number }) {
  const has = (p: string) => step.props?.includes(p as never);
  const hand = (l: Limb): XY => { const d = dir(l.end, 8); return [l.c[0] + d[0], l.c[1] + d[1]]; };
  const n = hand(s.armN);
  if (has("phoneEar")) return <g transform={`translate(${P(n)}) rotate(${step.view === "front" ? -14 : 12})`}><rect x="-5" y="-12" width="9" height="20" rx="2.500" fill="#1d2b36" /></g>;
  if (has("phoneN")) return <rect x={n[0] - 9} y={n[1] - 5} width="20" height="6" rx="2" fill="#1d2b36" />;
  if (has("pen")) return <><rect x="196" y="172" width="44" height="4" rx="1" fill="#fff" /><path d={`M${P(n)}l-4 -13`} stroke="#c8553d" strokeWidth="3.500" strokeLinecap="round" /></>;
  if (has("book")) return <g transform={`translate(${P(n)}) rotate(-20)`}><path d="M-3-17Q8-22 20-17V7Q8 2-3 7Z" fill="#c8553d" /><path d="M0-15Q8-18 17-15" stroke="#fff6e3" strokeWidth="2" fill="none" /></g>;
  if (has("laptop")) { const a = Math.max(4, Math.min(104, (172 - s.armN.c[1]) * 4.2)); const e: XY = [252 - Math.cos((a * Math.PI) / 180) * 42, 174 - Math.sin((a * Math.PI) / 180) * 42]; return <g strokeLinecap="round"><path d="M210 175h42" stroke="#cfd6da" strokeWidth="5" /><path d={`M252 174L${P(e)}`} stroke="#66737c" strokeWidth="5" /></g>; }
  if (has("glass")) {
    const drink = Math.max(0, (118 - n[1]) / 30);
    const fill = step.pour ? Math.min(1, (t % 6) / 4.5) : 0.75;
    return <g transform={`translate(${P(n)}) rotate(${f1(-52 * Math.min(1, drink))})`}><path d="M-7-15H9L7 9H-5Z" fill="#fff" opacity=".6" /><path d={`M${f1(-5 - 1.6 * fill)} ${f1(9 - 21 * fill)}H${f1(7 + 1.6 * fill)}L7 9H-5Z`} fill="#3f86c4" />{step.pour && fill < 1 && <path d="M1-20V5" stroke="#3f86c4" strokeWidth="3.500" strokeLinecap="round" />}</g>;
  }
  return null;
}

/** One drawn frame of a step. */
export function Figure({ move, step, t, label }: { move: Move; step: MoveStep; t: number; label?: string }) {
  const { pose: p } = poseAt(step, t);
  const s = solve(p, step.view);
  const who = PEOPLE[move.person];
  const front = step.view !== "side";
  const [x, y, w] = step.cam ?? [0, 6, 350];
  const b = 1 + p.breath * 0.04;
  const sides = (hipHalf: number, k = 1) => {
    const c = Math.cos((s.up * Math.PI) / 180), n = Math.sin((s.up * Math.PI) / 180);
    return [[s.hip[0] - c * hipHalf * k, s.hip[1] - n * hipHalf * k], [s.hip[0] + c * hipHalf * k, s.hip[1] + n * hipHalf * k]] as XY[];
  };
  const [hl, hr] = sides(18);
  const twistLine = p.twist ? <path d={`M${f1(s.neck[0] + p.twist * 7)} ${f1(s.neck[1] + 8)}Q${f1(s.mid[0] + p.twist * 13)} ${f1(s.mid[1])} ${f1(s.hip[0])} ${f1(s.hip[1] - 2)}`} stroke={who.topD} strokeWidth="2.500" fill="none" opacity={Math.abs(p.twist)} strokeLinecap="round" /> : null;
  const gaze = step.props?.some((q) => q.startsWith("window"));
  const armsOver = front && (p.an[0] > 100 || p.af[0] < -100);
  const chestOut = !front && p.an[0] < -15 && !p.tn;
  return (
    <svg viewBox={`${x} ${y} ${w} ${w * 0.8}`} className="block h-full w-full" preserveAspectRatio="xMidYMid slice" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <Scenery m={move} step={step} t={t} />
      <ellipse cx={s.hip[0]} cy={FLOOR + 1} rx="48" ry="5" fill="#000" opacity=".12" />
      <Behind step={step} s={s} view={step.view} />
      {gaze && <path d={`M${f1(s.head[0] + 22)} ${f1(s.head[1] - 1)}L278 112`} stroke="#c8553d" strokeWidth="3" strokeDasharray="1 8" strokeLinecap="round" strokeDashoffset={f1(-t * 14)} />}
      {step.props?.includes("windowbird") && <g transform={`translate(${f1(226 + 34 * Math.sin(t * 0.7))} ${f1(84 + 6 * Math.sin(t * 2))})`}><path d={`M-9 ${f1(-5 * Math.sin(t * 9))}Q-4-4 0 0 4-4 9 ${f1(-5 * Math.sin(t * 9))}`} stroke="#17402f" strokeWidth="2.800" fill="none" strokeLinecap="round" /></g>}
      {!front && <><Leg l={s.legF} color={who.legD} shoe="#cdb98f" front={false} side={1} />{!chestOut && <Arm l={s.armF} who={who} far />}</>}
      {chestOut && <><Arm l={s.armF} who={who} far /><Arm l={s.armN} who={who} /></>}
      {front && <><Leg l={s.legF} color={who.leg} shoe={who.shoe} front side={-1} /><Leg l={s.legN} color={who.leg} shoe={who.shoe} front side={1} /></>}
      {armsOver && <><Arm l={s.armF} who={who} /><Arm l={s.armN} who={who} /></>}
      <path d={`M${P(s.neck)}L${P(along(s.neck, s.head, 0.55))}`} stroke={who.shade} strokeWidth="13" strokeLinecap="round" />
      {!front && <Leg l={s.legN} color={who.leg} shoe={who.shoe} front={false} side={1} />}
      {front
        ? <><path d={`M${P(s.armF.a)}Q${f1(s.neck[0])} ${f1(s.neck[1] - 1 + p.sy * 0.4)} ${P(s.armN.a)}Q${f1(s.mid[0] + 17 * b)} ${f1(s.mid[1])} ${P(hr)}L${P(hl)}Q${f1(s.mid[0] - 17 * b)} ${f1(s.mid[1])} ${P(s.armF.a)}Z`} fill={who.top} stroke={who.top} strokeWidth="13" strokeLinejoin="round" />{twistLine}<path d={`M${f1(s.neck[0] - 6)} ${f1(s.neck[1] - 8)}q6 18 12 0`} fill={who.shade} /></>
        : <path d={`M${f1(s.neck[0])} ${f1(s.neck[1] + 13)}Q${P([s.mid[0] * 2 - (s.neck[0] + s.hip[0]) / 2, s.mid[1] * 2 - (s.neck[1] + 13 + s.hip[1]) / 2])} ${f1(s.hip[0])} ${f1(s.hip[1] - 2)}`} stroke={who.top} strokeWidth={31 * b} strokeLinecap="round" fill="none" />}
      <Head s={s} p={p} who={who} front={front} />
      {front && !armsOver && <><Arm l={s.armF} who={who} /><Held step={step} s={s} t={t} /><Arm l={s.armN} who={who} /></>}
      <Feel step={step} s={s} p={p} t={t} />
      {!front && <><Held step={step} s={s} t={t} />{!chestOut && <Arm l={s.armN} who={who} />}</>}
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
