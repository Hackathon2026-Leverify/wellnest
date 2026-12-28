import { memo, useMemo } from "react";

/** Every plant is drawn from its base at 0,0 upwards, so growth can scale from the ground. Random numbers are seeded: a plant always looks like itself. */
export const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Flower colours, set in garden.css. */
const HUES = ["coral", "sun", "rose", "violet", "lily"] as const;
export type Hue = (typeof HUES)[number];
const petal = (hue: Hue) => `url(#petal-${hue})`;

/** Shared gradients and leaf clusters, placed once in the main scene. */
export function Defs() {
  const leaves = useMemo(() => {
    const rnd = seeded(77);
    return Array.from({ length: 34 }, (_, i) => {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 30;
      return { i, x: r1(Math.cos(a) * d), y: r1(Math.sin(a) * d * 0.82), r: Math.round((a * 180) / Math.PI + rnd() * 70 - 35), k: r1(0.8 + rnd() * 0.7), t: Math.sin(a) * d + Math.cos(a) * d * 0.6 + rnd() * 16 };
    }).sort((a, b) => b.t - a.t);
  }, []);
  const clump = (id: string, tones: string[]) => (
    <g id={id} key={id}>
      <ellipse rx="27" ry="22" fill={tones[0]} opacity=".9" />
      {leaves.map((l, n) => <path key={l.i} d="M0 0C4-7 13-8 19 0 13 6 4 6 0 0Z" fill={tones[Math.min(tones.length - 1, Math.floor((n / leaves.length) * tones.length))]} transform={`translate(${l.x} ${l.y}) rotate(${l.r}) scale(${l.k})`} />)}
    </g>
  );
  return (
    <defs>
      {clump("clumpBack", ["#23794a", "#2f8a53", "#3a985b"])}
      {clump("clumpMid", ["#349552", "#48aa5d", "#64bd68", "#84cd76"])}
      {clump("clumpLit", ["#55b562", "#7fcc72", "#aade82", "#d8f2a0"])}
      <linearGradient id="bark" x1="0" x2="1"><stop offset="0" stopColor="#c4936d" /><stop offset=".45" stopColor="#96684b" /><stop offset="1" stopColor="#654437" /></linearGradient>
      <linearGradient id="stemG" x1="0" x2="1"><stop offset="0" stopColor="#86d47c" /><stop offset="1" stopColor="#2d8f55" /></linearGradient>
      <linearGradient id="leafG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b5ea98" /><stop offset=".5" stopColor="#4db467" /><stop offset="1" stopColor="#1f7d4d" /></linearGradient>
      {HUES.map((h) => <linearGradient key={h} id={`petal-${h}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={`var(--${h}1)`} /><stop offset=".6" stopColor={`var(--${h}2)`} /><stop offset="1" stopColor={`var(--${h}3)`} /></linearGradient>)}
      <linearGradient id="stoneG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fbf6ea" /><stop offset=".5" stopColor="#d3cbbd" /><stop offset="1" stopColor="#9b958c" /></linearGradient>
      <linearGradient id="woodG" x1="0" x2="1"><stop offset="0" stopColor="#c69c74" /><stop offset="1" stopColor="#6d4a37" /></linearGradient>
      <radialGradient id="waterG" cx=".42" cy=".38" r=".62"><stop offset="0" stopColor="var(--water1)" /><stop offset="1" stopColor="var(--water1)" stopOpacity="0" /></radialGradient>
      <linearGradient id="bankG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f5f93" stopOpacity=".45" /><stop offset="1" stopColor="#0f5f93" stopOpacity="0" /></linearGradient>
      <radialGradient id="soil" cx=".4" cy=".2" r=".8"><stop offset="0" stopColor="#7a5a49" /><stop offset="1" stopColor="#2b2320" /></radialGradient>
      <radialGradient id="glow"><stop offset="0" stopColor="#fff6d6" stopOpacity=".95" /><stop offset=".3" stopColor="#f6e7b4" stopOpacity=".45" /><stop offset="1" stopColor="#f6e7b4" stopOpacity="0" /></radialGradient>
      <radialGradient id="glowP"><stop offset="0" stopColor="var(--violet1)" stopOpacity=".9" /><stop offset=".45" stopColor="var(--violet1)" stopOpacity=".45" /><stop offset="1" stopColor="var(--violet1)" stopOpacity="0" /></radialGradient>
      <radialGradient id="shade"><stop offset="0" stopColor="#135a37" stopOpacity=".5" /><stop offset="1" stopColor="#135a37" stopOpacity="0" /></radialGradient>
    </defs>
  );
}

const Shade = ({ rx, ry = rx / 5, y = 2 }: { rx: number; ry?: number; y?: number }) => <ellipse cx={rx * 0.12} cy={y} rx={rx} ry={ry} fill="url(#shade)" />;
const Seed = () => (
  <g>
    <Shade rx={62} />
    <path d="M-46 4C-34-20-12-28 2-28S36-18 46 4C24 12-24 12-46 4Z" fill="url(#soil)" />
    <circle cy="-26" r="34" fill="url(#glow)" className="g-pulse" />
    <path d="M0-41C8-35 10-26 0-19-10-26-8-35 0-41Z" fill="#f4e6bf" /><path d="M-1-37c-4 5-4 10-1 14" stroke="#cfae72" strokeWidth="1.500" fill="none" />
  </g>
);
const Sprout = ({ k = 1, bud }: { k?: number; bud?: Hue }) => (
  <g transform={`scale(${k})`}>
    <Shade rx={50} />
    <path d="M-34 3C-24-12-8-15 0-15S26-10 34 3C18 9-18 9-34 3Z" fill="url(#soil)" />
    <g className="g-sway">
      <path d="M0-10C-4-36 6-56 1-86" stroke="url(#stemG)" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M1-46C-14-74-44-74-58-62-46-38-18-32 1-46Z" fill="url(#leafG)" /><path d="M2-60C16-92 46-94 62-82 50-54 22-46 2-60Z" fill="url(#leafG)" />
      <path d="M1-46C-16-56-34-62-58-62M2-60C18-72 36-80 62-82" stroke="#b8e6c8" strokeWidth="1.200" fill="none" opacity=".6" />
      <path d="M1-84C-7-98-4-108 2-116 10-106 10-96 1-84Z" fill={bud ? petal(bud) : "url(#leafG)"} />
    </g>
  </g>
);

/* Focus Tree */
interface Limb { d: string }
interface Tip { x: number; y: number; k: number; r: number }
function buildTree(depth: number, len: number, width: number) {
  const rnd = seeded(4242);
  const limbs: Limb[] = [], tips: Tip[] = [];
  const go = (x: number, y: number, a: number, l: number, w: number, n: number) => {
    const bend = (rnd() - 0.5) * 0.35;
    const mx = x + Math.cos(a + bend) * l * 0.5, my = y + Math.sin(a + bend) * l * 0.5;
    const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l, w2 = w * 0.68;
    const nx = -Math.sin(a), ny = Math.cos(a);
    limbs.push({ d: `M${r1(x + nx * w)} ${r1(y + ny * w)}Q${r1(mx + nx * w * 0.8)} ${r1(my + ny * w * 0.8)} ${r1(x2 + nx * w2)} ${r1(y2 + ny * w2)}L${r1(x2 - nx * w2)} ${r1(y2 - ny * w2)}Q${r1(mx - nx * w * 0.8)} ${r1(my - ny * w * 0.8)} ${r1(x - nx * w)} ${r1(y - ny * w)}Z` });
    if (n <= 2) tips.push({ x: x2, y: y2, k: 0.9 + rnd() * 0.55, r: Math.round(rnd() * 360) });
    if (n <= 0) return;
    const kids = n === depth ? 3 : 2;
    for (let i = 0; i < kids; i++) {
      const spread = kids === 3 ? (i - 1) * 0.72 : (i ? 0.46 : -0.46);
      let next = a + spread + (rnd() - 0.5) * 0.3;
      next = Math.max(-Math.PI + 0.12, Math.min(-0.12, next)); // Keep limbs above the horizontal.
      go(x2, y2, next, l * (0.7 + rnd() * 0.14), w2, n - 1);
    }
  };
  go(0, 0, -Math.PI / 2 - 0.05, len, width, depth);
  return { limbs, tips };
}
const TREE = [null, null, [2, 88, 12, 1.05], [3, 104, 19, 1.3], [4, 112, 25, 1.35]] as const;
export const FocusTree = memo(function FocusTree({ stage }: { stage: number }) {
  const spec = TREE[stage];
  const t = useMemo(() => {
    if (!spec) return null;
    const b = buildTree(spec[0], spec[1], spec[2]);
    const top = Math.min(...b.tips.map((p) => p.y));
    return { ...b, back: b.tips.filter((_, i) => i % 2 === 0), lit: b.tips.filter((p, i) => p.y < top * 0.62 && i % 3 !== 1) };
  }, [spec]);
  if (stage === 0) return <Seed />;
  if (!t || !spec) return <Sprout k={1.15} />;
  const k = spec[3];
  return (
    <g>
      <Shade rx={70 + stage * 38} />
      {/* Hundreds of leaves, so the crown stays still and a few loose ones drift down instead. */}
      <g>
        {t.back.map((p, i) => <use key={i} href="#clumpBack" transform={`translate(${r1(p.x + 12)} ${r1(p.y + 16)}) rotate(${p.r}) scale(${r1(p.k * k * 1.25)})`} />)}
        <path d={`M${-spec[2] * 2.100} 6C${-spec[2]}-10 ${-spec[2]}-24 ${-spec[2] * 0.8}-40L${spec[2] * 0.8}-40C${spec[2]}-22 ${spec[2] * 1.2}-8 ${spec[2] * 2.400} 7 ${spec[2]} 3 ${-spec[2]} 3 ${-spec[2] * 2.100} 6Z`} fill="url(#bark)" />
        {t.limbs.map((l, i) => <path key={i} d={l.d} fill="url(#bark)" />)}
        {t.tips.map((p, i) => <use key={i} href="#clumpMid" transform={`translate(${r1(p.x)} ${r1(p.y)}) rotate(${p.r}) scale(${r1(p.k * k)})`} />)}
        {t.lit.map((p, i) => <use key={i} href="#clumpLit" transform={`translate(${r1(p.x - 11)} ${r1(p.y - 15)}) rotate(${p.r + 40}) scale(${r1(p.k * k * 0.72)})`} />)}
        {stage >= 3 && t.tips.filter((_, i) => i % (stage === 4 ? 4 : 7) === 2).map((p, i) => <g key={i} transform={`translate(${r1(p.x)} ${r1(p.y + 6)})`}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-8" rx="5.500" ry="8.500" fill={petal("sun")} transform={`rotate(${a})`} />)}<circle r="3.400" fill="#fff8d8" /></g>)}
        {stage === 4 && t.tips.filter((_, i) => i % 6 === 1).map((p, i) => <g key={i} transform={`translate(${r1(p.x)} ${r1(p.y)})`}><path d="M0 0V34" stroke="#cbb98a" strokeWidth="1" /><circle cy="40" r="24" fill="url(#glow)" className="g-pulse" /><circle cy="40" r="5" fill="#fff3c9" /></g>)}
      </g>
      {[-90, 40, 120].map((x, i) => <g key={x} transform={`translate(${x} ${-spec[1] * 1.9})`}><path d="M0 0C4-7 13-8 19 0 13 6 4 6 0 0Z" fill="#d8f2a0" className="g-leaf" style={{ animationDelay: `${i * -4.3}s` }} /></g>)}
    </g>
  );
});

/* Flowers */
const Daisy = ({ hue, k = 1, n = 11, tilt = 0.62 }: { hue: Hue; k?: number; n?: number; tilt?: number }) => (
  <g transform={`scale(${k} ${k * tilt})`}>
    {Array.from({ length: n }, (_, i) => <path key={i} d="M0-5C-9-14-8-31 0-35 8-31 9-14 0-5Z" fill={petal(hue)} stroke={`var(--${hue}3)`} strokeOpacity=".35" strokeWidth=".8" transform={`rotate(${(360 / n) * i})`} />)}
    <circle r="8.500" fill="#e9b94f" /><circle cx="-2" cy="-3" r="5" fill="#f8e09a" />
  </g>
);
const Spike = ({ hue, h }: { hue: Hue; h: number }) => (
  <g>{Array.from({ length: 11 }, (_, i) => { const y = -h + i * 6.4, w = 2.500 + i * 0.75; return <g key={i}><ellipse cx={-w} cy={y} rx="4.200" ry="5" fill={`var(--${hue}2)`} transform={`rotate(-24 ${-w} ${y})`} /><ellipse cx={w} cy={y + 2} rx="4.200" ry="5" fill={`var(--${hue}3)`} transform={`rotate(24 ${w} ${y + 2})`} /><ellipse cy={y - 1} rx="3.600" ry="4.600" fill={`var(--${hue}1)`} /></g>; })}</g>
);
const Bell = ({ hue, k = 1 }: { hue: Hue; k?: number }) => <g transform={`scale(${k})`}><path d="M-15-30C-20-8-15 4 0 5 15 4 20-8 15-30 9-22 5-24 0-34-5-24-9-22-15-30Z" fill={petal(hue)} /><path d="M0-32C-6-16-5-4 0 4" stroke={`var(--${hue}3)`} strokeWidth="1.500" fill="none" opacity=".6" /></g>;
const COUNT = [0, 0, 7, 14, 24];
/** Mostly coral, with some yellow and pink. Four colours over three shapes, so each shape comes in each colour. */
const BED: Hue[] = ["coral", "sun", "coral", "rose"];
export const RecoveryFlowers = memo(function RecoveryFlowers({ stage }: { stage: number }) {
  const list = useMemo(() => {
    const rnd = seeded(915);
    return Array.from({ length: 24 }, (_, i) => {
      const a = i * 2.4, d = Math.sqrt(i / 24);
      return { i, x: Math.cos(a) * d * 175 + (rnd() - 0.5) * 18, y: Math.sin(a) * d * 46, h: 66 + rnd() * 58, kind: i % 3, k: 0.62 + rnd() * 0.36, lean: (rnd() - 0.5) * 26, delay: rnd() * 4 };
    });
  }, []);
  if (stage === 0) return <Seed />;
  if (stage === 1) return <g><g transform="translate(-52 6)"><Sprout k={0.6} bud="sun" /></g><g transform="translate(50 10)"><Sprout k={0.66} bud="rose" /></g><Sprout k={0.88} bud="coral" /></g>;
  return (
    <g>
      <Shade rx={110 + stage * 28} ry={46} y={8} />
      {list.slice(0, COUNT[stage]).sort((a, b) => a.y - b.y).map((f) => (
        <g key={f.i} transform={`translate(${r1(f.x)} ${r1(f.y)})`}>
          <g className="g-sway" style={{ animationDelay: `-${r1(f.delay)}s` }}>
            <path d={`M0 0Q${r1(-f.lean * 0.5)} ${r1(-f.h * 0.5)} ${r1(f.lean)} ${r1(-f.h)}`} stroke="url(#stemG)" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M0-6C-22-22-38-20-46-36-24-42-6-30 0-6ZM0-12C18-32 34-30 44-48 22-52 4-38 0-12Z" fill="url(#leafG)" />
            <g transform={`translate(${r1(f.lean)} ${r1(-f.h)})`}>{f.kind === 0 ? <Daisy hue={BED[f.i % 4]} k={f.k} /> : f.kind === 1 ? <g transform="translate(0 28)"><Spike hue={BED[f.i % 4]} h={74 * f.k + 10} /></g> : <Bell hue={BED[f.i % 4]} k={f.k * 1.1} />}</g>
          </g>
        </g>
      ))}
    </g>
  );
});

/* Awareness Plant: one flower that opens further at each stage */
const Moonflower = ({ open, k = 1 }: { open: number; k?: number }) => (
  <g transform={`scale(${k})`}>
    <circle r="92" fill="url(#glowP)" className="g-pulse" />
    {[0, 1].map((ring) => Array.from({ length: 8 }, (_, i) => {
      const a = i * 45 + ring * 22.5, len = (ring ? 42 : 58) * (0.55 + open * 0.45), w = 9 + open * 10;
      return <path key={`${ring}${i}`} d={`M0 0C${-w}-${len * 0.35} ${-w * 0.9}-${len * 0.8} 0-${len} ${w * 0.9}-${len * 0.8} ${w}-${len * 0.35} 0 0Z`} fill={petal("violet")} stroke="var(--violet3)" strokeOpacity=".4" transform={`scale(1 .74) rotate(${a})`} />;
    }))}
    <circle r="22" fill="url(#glow)" /><circle r="6" cy="-1" fill="#f7dd8c" />
    {[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx={r1(Math.cos((a * Math.PI) / 180) * 10)} cy={r1(Math.sin((a * Math.PI) / 180) * 7)} r="2" fill="#fff3c4" />)}
  </g>
);
const Blade = ({ a, l }: { a: number; l: number }) => <g transform={`rotate(${a})`}><path d={`M0 0C-${l * 0.2}-${l * 0.35} -${l * 0.17}-${l * 0.75} 0-${l} ${l * 0.17}-${l * 0.75} ${l * 0.2}-${l * 0.35} 0 0Z`} fill="url(#leafG)" /><path d={`M0-4V-${l * 0.92}`} stroke="#b8e6c8" strokeWidth="1.300" opacity=".5" /></g>;
export const AwarenessPlant = memo(function AwarenessPlant({ stage }: { stage: number }) {
  if (stage === 0) return <Seed />;
  if (stage === 1) return <Sprout k={1.05} bud="violet" />;
  const h = [0, 0, 118, 156, 184][stage];
  const side = stage === 2 ? [] : stage === 3 ? [[-1, 0.66, 0.5]] : [[-1, 0.62, 0.56], [1, 0.8, 0.48], [1, 0.42, 0.4]];
  return (
    <g>
      <Shade rx={92} />
      {[-74, 72, -48, 50, -22, 25].map((a, i) => <Blade key={a} a={a} l={(66 + stage * 13) * (i < 2 ? 0.95 : i < 4 ? 1.1 : 0.9)} />)}
      <g className="g-sway">
        <path d={`M0 0C-14-${h * 0.4} 12-${h * 0.7} 0-${h}`} stroke="url(#stemG)" strokeWidth="7" fill="none" strokeLinecap="round" />
        {side.map(([d, at, k], i) => <g key={i}><path d={`M0-${h * at * 0.7}Q${d * 34}-${h * at * 0.8} ${d * 62}-${h * at}`} stroke="url(#stemG)" strokeWidth="4" fill="none" /><g transform={`translate(${d * 62} ${-h * at})`}><Moonflower open={0.7} k={k} /></g></g>)}
        <g transform={`translate(0 ${-h})`}><Moonflower open={[0, 0, 0.35, 0.8, 1][stage]} k={[0, 0, 0.78, 0.98, 1.16][stage]} /></g>
      </g>
    </g>
  );
});

/* Balance Pond. Centre at 0,0. Fish are earned by breaks and rest days and never leave. */
const Pad = ({ x, y, k, flower }: { x: number; y: number; k: number; flower?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}><g className="g-bob" style={{ animationDelay: `${Math.abs(x % 7) * -0.6}s` }}>
    <ellipse cx="3" cy="5" rx="32" ry="11" fill="#0f5f93" opacity=".35" />
    <path d="M0 0 30-6C22-16-22-17-31-4-34 8 18 15 31 4Z" fill="url(#leafG)" /><path d="M0 0-28-2M0 0-14 8M0 0 14 8M0 0-10-11" stroke="#b8e6c8" strokeWidth="1" opacity=".4" />
    {flower && <g transform="translate(-3 -7)">{[-70, 70, -42, 42, -15, 15].map((a) => <path key={a} d="M0 0C-7-8-6-21 0-26 6-21 7-8 0 0Z" fill={petal("lily")} transform={`rotate(${a})`} />)}<circle cy="-7" r="4" fill="#f8dc83" /></g>}
  </g></g>
);
export const BalancePond = memo(function BalancePond({ stage }: { stage: number }) {
  const fish = [0, 0, 1, 3, 5][stage];
  const rx = [150, 176, 208, 232, 250][stage], ry = rx * 0.33;
  const stones = useMemo(() => {
    const rnd = seeded(303);
    return Array.from({ length: 34 }, (_, i) => ({ a: (i / 34) * Math.PI * 2 + (rnd() - 0.5) * 0.1, w: 13 + rnd() * 11, h: 8 + rnd() * 6 }));
  }, []);
  const stone = (s: { a: number; w: number; h: number }, i: number) => <ellipse key={i} cx={r1(Math.cos(s.a) * (rx + 7))} cy={r1(Math.sin(s.a) * (ry + 5))} rx={s.w} ry={s.h} fill="url(#stoneG)" />;
  const pads = [[-96, 14, 0.9, 1], [70, 26, 1.05, 1], [116, -14, 0.75, 0], [-40, 40, 0.8, 1], [-140, -8, 0.7, 0], [20, -34, 0.6, 1]].slice(0, [0, 1, 3, 5, 6][stage]);
  return (
    <g>
      <ellipse cy="10" rx={rx + 46} ry={ry + 26} fill="url(#shade)" />
      {stones.filter((s) => Math.sin(s.a) < 0).map(stone)}
      <clipPath id="pondClip"><ellipse rx={rx} ry={ry} /></clipPath>
      <g clipPath="url(#pondClip)">
        <ellipse rx={rx} ry={ry} fill="var(--water2)" />
        <ellipse rx={rx} ry={ry} fill="url(#waterG)" opacity={0.4 + stage * 0.15} />
        <path d={`M${-rx}-${ry * 0.5}Q0-${ry * 0.1} ${rx}-${ry * 0.5}V-${ry}H${-rx}Z`} fill="url(#bankG)" />
        <g opacity={0.3 + stage * 0.15}>{[0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx={-26 + (i % 2) * 9} cy={-ry * 0.42 + i * 12} rx={30 - i * 4} ry="3.200" fill="var(--orb)" className="g-glint" style={{ animationDelay: `${i * -0.7}s` }} />)}</g>
        {[0, 1, 2].map((i) => <ellipse key={i} cx="24" cy="8" rx={rx * 0.5} ry={ry * 0.5} fill="none" stroke="#e6fff6" strokeWidth="1.600" className="g-ripple" style={{ animationDelay: `${i * 2.6}s` }} />)}
        {Array.from({ length: fish }, (_, i) => (
          <g key={i} transform={`translate(${[-30, 60, -70, 20, 90][i]} ${[18, -10, -8, 36, 14][i]})`}><g className="g-fish" style={{ animationDuration: `${15 + i * 4}s`, animationDelay: `${i * -5}s` }}><path d="M-22 0C-10-9 10-8 20 0 10 8-10 9-22 0ZM-20 0-34-8-31 0-34 8Z" fill={["#ff8a3d", "#fff6e6", "#ff6f4f", "#ffc23d", "#fff6e6"][i]} opacity=".9" /><ellipse cx="2" cy="-1" rx="6" ry="3.400" fill="#d9613f" opacity={i === 1 || i === 4 ? 0.85 : 0.25} /></g></g>
        ))}
      </g>
      {pads.map(([x, y, k, f], i) => <Pad key={i} x={(x * rx) / 232} y={(y * ry) / 76} k={k} flower={!!f && stage >= 2} />)}
      {stones.filter((s) => Math.sin(s.a) >= 0).map(stone)}
      {stage >= 1 && [-1, 1].map((d) => <g key={d} transform={`translate(${d * (rx - 4)} ${d < 0 ? -20 : -28})`}>{Array.from({ length: 2 + stage * 2 }, (_, i) => <g key={i} className="g-sway" style={{ animationDelay: `${i * -0.8}s` }}><path d={`M${i * 8 * d} 6Q${i * 8 * d + 4 * d}-40 ${i * 10 * d + 10 * d}-${64 + (i % 3) * 18}`} stroke="#3fa35c" strokeWidth="3.500" fill="none" strokeLinecap="round" />{i % 2 === 0 && stage >= 2 && <path d={`M${i * 10 * d + 10 * d}-${62 + (i % 3) * 18}v-20`} stroke="#8a5a41" strokeWidth="7" strokeLinecap="round" />}</g>)}</g>)}
    </g>
  );
});

/* Connection Vines, climbing both sides of an arch until they meet */
const R = 128, LEG = 150;
function onArch(t: number) {
  const arc = (Math.PI / 2) * R, all = LEG + arc, d = t * all;
  if (d < LEG) return { x: -R, y: -d, a: 0 };
  const q = (d - LEG) / R;
  return { x: -Math.cos(q) * R, y: -LEG - Math.sin(q) * R, a: q };
}
export const ConnectionVines = memo(function ConnectionVines({ stage }: { stage: number }) {
  const reach = [0, 0.34, 0.66, 0.9, 1][stage];
  const leaves = useMemo(() => {
    const rnd = seeded(618);
    return [-1, 1].flatMap((side) => Array.from({ length: 58 }, (_, i) => {
      const t = i / 57, p = onArch(t);
      return { t, side, i, x: side * -p.x + (rnd() - 0.5) * 30, y: p.y + (rnd() - 0.5) * 22, r: Math.round(rnd() * 360), k: 0.75 + rnd() * 0.7, hang: rnd() };
    }));
  }, []);
  const live = stage ? leaves.filter((l) => l.t <= reach) : [];
  const arch = `M${-R} 4V${-LEG}A${R} ${R} 0 0 1 ${R} ${-LEG}V4`;
  const vine = (side: number, phase: number) => {
    let d = "";
    for (let i = 0; i <= 60 * reach; i++) { const p = onArch(i / 60), w = Math.sin(i * 0.62 + phase) * 12; d += `${i ? "L" : "M"}${r1(side * -(p.x - Math.cos(p.a) * w))} ${r1(p.y - Math.sin(p.a) * w)}`; }
    return d;
  };
  return (
    <g>
      <Shade rx={170} ry={24} />
      <path d={arch} fill="none" stroke="#7a5038" strokeWidth="21" transform="translate(6 0)" opacity=".8" />
      <path d={arch} fill="none" stroke="#b98259" strokeWidth="17" /><path d={arch} fill="none" stroke="#f0cfa6" strokeWidth="4" transform="translate(-4 -2)" opacity=".7" />
      {Array.from({ length: 9 }, (_, i) => { const p = onArch(0.12 + i * 0.1); return [-1, 1].map((s) => <path key={`${i}${s}`} d="M-13 0H13" stroke="#d3a076" strokeWidth="5" transform={`translate(${r1(s * -p.x)} ${r1(p.y)}) rotate(${r1((s * p.a * 180) / Math.PI)})`} />); })}
      {stage === 0 && <g><g transform={`translate(${-R} 8) scale(.8)`}><Seed /></g><g transform={`translate(${R} 8) scale(.8)`}><Seed /></g></g>}
      {stage > 0 && [-1, 1].map((s) => [0, 2.4].map((ph) => <path key={`${s}${ph}`} d={vine(s, ph)} stroke={ph ? "#2d8f55" : "#62b866"} strokeWidth={3.500 + stage * 0.6} fill="none" strokeLinecap="round" />))}
      {live.map((l) => <path key={`${l.side}${l.i}`} d="M0 0C-12-6-15-18-7-24-3-20 0-20 0-28 2-20 5-20 9-23 15-16 11-5 0 0Z" fill="url(#leafG)" transform={`translate(${r1(l.x)} ${r1(l.y)}) rotate(${l.r}) scale(${r1(l.k)})`} />)}
      {stage >= 2 && live.filter((l) => l.i % (6 - stage) === 1).map((l) => (
        <g key={`f${l.side}${l.i}`} transform={`translate(${r1(l.x)} ${r1(l.y)}) scale(${r1(l.k * 0.8)})`}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-9" rx="6.500" ry="9.500" fill={petal("rose")} transform={`rotate(${a})`} />)}<circle r="4" fill="#f8e7a8" /></g>
      ))}
      {stage >= 3 && live.filter((l) => l.t > 0.6 && l.i % 4 === 0).map((l) => (
        <g key={`w${l.side}${l.i}`} transform={`translate(${r1(l.x * 0.92)} ${r1(l.y + 10)})`}><g className="g-sway" style={{ transformOrigin: "0 0", animationDelay: `${l.i * -0.3}s` }}>{Array.from({ length: 8 }, (_, i) => <g key={i}><ellipse cx={-(8 - i) * 0.8} cy={i * 7} rx={6.500 - i * 0.55} ry="5" fill="var(--rose2)" /><ellipse cx={(8 - i) * 0.7} cy={i * 7 + 2} rx={5.500 - i * 0.5} ry="4.500" fill="var(--rose1)" /></g>)}</g></g>
      ))}
      {stage === 4 && [0.35, 0.55, 0.75, 0.95].flatMap((t) => [-1, 1].map((s) => { const p = onArch(t); return <g key={`${t}${s}`} transform={`translate(${r1(s * -p.x * 0.86)} ${r1(p.y + 12)})`}><circle r="20" fill="url(#glow)" className="g-pulse" /><circle r="3.500" fill="#fff3c9" /></g>; }))}
    </g>
  );
});
