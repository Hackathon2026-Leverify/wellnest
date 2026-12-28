import { memo, useMemo, type ReactNode } from "react";

/** Every plant is drawn from its base at 0,0 upwards, so growth can scale from the ground. Random numbers are seeded: a plant always looks like itself. */
export const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const r1 = (n: number) => Math.round(n * 10) / 10;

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
      {clump("clumpBack", ["#0c3a33", "#114a40", "#15574a"])}
      {clump("clumpMid", ["#17594b", "#1f7360", "#2b8b73", "#3a9c80"])}
      {clump("clumpLit", ["#267a64", "#3a9c80", "#62b996", "#9bd6b1"])}
      <linearGradient id="bark" x1="0" x2="1"><stop offset="0" stopColor="#8a6f63" /><stop offset=".45" stopColor="#5b443f" /><stop offset="1" stopColor="#2c2329" /></linearGradient>
      <linearGradient id="stemG" x1="0" x2="1"><stop offset="0" stopColor="#6fc09a" /><stop offset="1" stopColor="#1f6b57" /></linearGradient>
      <linearGradient id="leafG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8fd3ad" /><stop offset=".5" stopColor="#2f8a70" /><stop offset="1" stopColor="#0f4a40" /></linearGradient>
      <linearGradient id="petalG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--petal1)" /><stop offset=".6" stopColor="var(--petal2)" /><stop offset="1" stopColor="var(--petal3)" /></linearGradient>
      <linearGradient id="stoneG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c9d3cf" /><stop offset=".5" stopColor="#7f9591" /><stop offset="1" stopColor="#3c5452" /></linearGradient>
      <linearGradient id="woodG" x1="0" x2="1"><stop offset="0" stopColor="#c69c74" /><stop offset="1" stopColor="#6d4a37" /></linearGradient>
      <radialGradient id="waterG" cx=".42" cy=".38" r=".62"><stop offset="0" stopColor="var(--water1)" /><stop offset="1" stopColor="var(--water1)" stopOpacity="0" /></radialGradient>
      <linearGradient id="bankG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#062b28" stopOpacity=".8" /><stop offset="1" stopColor="#062b28" stopOpacity="0" /></linearGradient>
      <radialGradient id="soil" cx=".4" cy=".2" r=".8"><stop offset="0" stopColor="#7a5a49" /><stop offset="1" stopColor="#2b2320" /></radialGradient>
      <radialGradient id="glow"><stop offset="0" stopColor="#fff6d6" stopOpacity=".95" /><stop offset=".3" stopColor="#f6e7b4" stopOpacity=".45" /><stop offset="1" stopColor="#f6e7b4" stopOpacity="0" /></radialGradient>
      <radialGradient id="glowP"><stop offset="0" stopColor="var(--petal1)" stopOpacity=".85" /><stop offset=".45" stopColor="var(--petal2)" stopOpacity=".3" /><stop offset="1" stopColor="var(--petal2)" stopOpacity="0" /></radialGradient>
      <radialGradient id="shade"><stop offset="0" stopColor="#031613" stopOpacity=".6" /><stop offset="1" stopColor="#031613" stopOpacity="0" /></radialGradient>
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
const Sprout = ({ k = 1, bud = false }: { k?: number; bud?: boolean }) => (
  <g transform={`scale(${k})`}>
    <Shade rx={50} />
    <path d="M-34 3C-24-12-8-15 0-15S26-10 34 3C18 9-18 9-34 3Z" fill="url(#soil)" />
    <g className="g-sway">
      <path d="M0-10C-4-36 6-56 1-86" stroke="url(#stemG)" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M1-46C-14-74-44-74-58-62-46-38-18-32 1-46Z" fill="url(#leafG)" /><path d="M2-60C16-92 46-94 62-82 50-54 22-46 2-60Z" fill="url(#leafG)" />
      <path d="M1-46C-16-56-34-62-58-62M2-60C18-72 36-80 62-82" stroke="#b8e6c8" strokeWidth="1.200" fill="none" opacity=".6" />
      <path d="M1-84C-7-98-4-108 2-116 10-106 10-96 1-84Z" fill={bud ? "url(#petalG)" : "url(#leafG)"} />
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
        {stage >= 3 && t.tips.filter((_, i) => i % (stage === 4 ? 4 : 7) === 2).map((p, i) => <g key={i} transform={`translate(${r1(p.x)} ${r1(p.y + 6)})`}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-6" rx="4" ry="6.500" fill="url(#petalG)" transform={`rotate(${a})`} />)}<circle r="2.600" fill="#f8e7a8" /></g>)}
        {stage === 4 && t.tips.filter((_, i) => i % 6 === 1).map((p, i) => <g key={i} transform={`translate(${r1(p.x)} ${r1(p.y)})`}><path d="M0 0V34" stroke="#cbb98a" strokeWidth="1" /><circle cy="40" r="24" fill="url(#glow)" className="g-pulse" /><circle cy="40" r="5" fill="#fff3c9" /></g>)}
      </g>
      {[-90, 40, 120].map((x, i) => <g key={x} transform={`translate(${x} ${-spec[1] * 1.9})`}><path d="M0 0C4-7 13-8 19 0 13 6 4 6 0 0Z" fill="#9bd6b1" className="g-leaf" style={{ animationDelay: `${i * -4.3}s` }} /></g>)}
    </g>
  );
});

/* Flowers */
const Daisy = ({ k = 1, n = 11, tilt = 0.62 }: { k?: number; n?: number; tilt?: number }) => (
  <g transform={`scale(${k} ${k * tilt})`}>
    {Array.from({ length: n }, (_, i) => <path key={i} d="M0-5C-9-14-8-31 0-35 8-31 9-14 0-5Z" fill="url(#petalG)" stroke="var(--petal3)" strokeOpacity=".35" strokeWidth=".8" transform={`rotate(${(360 / n) * i})`} />)}
    <circle r="8.500" fill="#e9b94f" /><circle cx="-2" cy="-3" r="5" fill="#f8e09a" />
  </g>
);
const Spike = ({ h }: { h: number }) => (
  <g>{Array.from({ length: 11 }, (_, i) => { const y = -h + i * 6.4, w = 2.500 + i * 0.75; return <g key={i}><ellipse cx={-w} cy={y} rx="4.200" ry="5" fill="var(--petal2)" transform={`rotate(-24 ${-w} ${y})`} /><ellipse cx={w} cy={y + 2} rx="4.200" ry="5" fill="var(--petal3)" transform={`rotate(24 ${w} ${y + 2})`} /><ellipse cy={y - 1} rx="3.600" ry="4.600" fill="var(--petal1)" /></g>; })}</g>
);
const Bell = ({ k = 1 }: { k?: number }) => <g transform={`scale(${k})`}><path d="M-15-30C-20-8-15 4 0 5 15 4 20-8 15-30 9-22 5-24 0-34-5-24-9-22-15-30Z" fill="url(#petalG)" /><path d="M0-32C-6-16-5-4 0 4" stroke="var(--petal3)" strokeWidth="1.500" fill="none" opacity=".6" /></g>;
const COUNT = [0, 0, 7, 14, 24];
export const RecoveryFlowers = memo(function RecoveryFlowers({ stage }: { stage: number }) {
  const list = useMemo(() => {
    const rnd = seeded(915);
    return Array.from({ length: 24 }, (_, i) => {
      const a = i * 2.4, d = Math.sqrt(i / 24);
      return { i, x: Math.cos(a) * d * 175 + (rnd() - 0.5) * 18, y: Math.sin(a) * d * 46, h: 66 + rnd() * 58, kind: i % 3, k: 0.62 + rnd() * 0.36, lean: (rnd() - 0.5) * 26, delay: rnd() * 4 };
    });
  }, []);
  if (stage === 0) return <Seed />;
  if (stage === 1) return <g><g transform="translate(-52 6)"><Sprout k={0.6} bud /></g><g transform="translate(50 10)"><Sprout k={0.66} bud /></g><Sprout k={0.88} bud /></g>;
  return (
    <g>
      <Shade rx={110 + stage * 28} ry={46} y={8} />
      {list.slice(0, COUNT[stage]).sort((a, b) => a.y - b.y).map((f) => (
        <g key={f.i} transform={`translate(${r1(f.x)} ${r1(f.y)})`}>
          <g className="g-sway" style={{ animationDelay: `-${r1(f.delay)}s` }}>
            <path d={`M0 0Q${r1(-f.lean * 0.5)} ${r1(-f.h * 0.5)} ${r1(f.lean)} ${r1(-f.h)}`} stroke="url(#stemG)" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M0-6C-22-22-38-20-46-36-24-42-6-30 0-6ZM0-12C18-32 34-30 44-48 22-52 4-38 0-12Z" fill="url(#leafG)" />
            <g transform={`translate(${r1(f.lean)} ${r1(-f.h)})`}>{f.kind === 0 ? <Daisy k={f.k} /> : f.kind === 1 ? <g transform="translate(0 28)"><Spike h={74 * f.k + 10} /></g> : <Bell k={f.k * 1.1} />}</g>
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
      return <path key={`${ring}${i}`} d={`M0 0C${-w}-${len * 0.35} ${-w * 0.9}-${len * 0.8} 0-${len} ${w * 0.9}-${len * 0.8} ${w}-${len * 0.35} 0 0Z`} fill="url(#petalG)" stroke="var(--petal3)" strokeOpacity=".4" transform={`scale(1 .74) rotate(${a})`} />;
    }))}
    <circle r="22" fill="url(#glow)" /><circle r="6" cy="-1" fill="#f7dd8c" />
    {[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx={r1(Math.cos((a * Math.PI) / 180) * 10)} cy={r1(Math.sin((a * Math.PI) / 180) * 7)} r="2" fill="#fff3c4" />)}
  </g>
);
const Blade = ({ a, l }: { a: number; l: number }) => <g transform={`rotate(${a})`}><path d={`M0 0C-${l * 0.2}-${l * 0.35} -${l * 0.17}-${l * 0.75} 0-${l} ${l * 0.17}-${l * 0.75} ${l * 0.2}-${l * 0.35} 0 0Z`} fill="url(#leafG)" /><path d={`M0-4V-${l * 0.92}`} stroke="#b8e6c8" strokeWidth="1.300" opacity=".5" /></g>;
export const AwarenessPlant = memo(function AwarenessPlant({ stage }: { stage: number }) {
  if (stage === 0) return <Seed />;
  if (stage === 1) return <Sprout k={1.05} bud />;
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
    <ellipse cx="3" cy="5" rx="32" ry="11" fill="#04201d" opacity=".4" />
    <path d="M0 0 30-6C22-16-22-17-31-4-34 8 18 15 31 4Z" fill="url(#leafG)" /><path d="M0 0-28-2M0 0-14 8M0 0 14 8M0 0-10-11" stroke="#b8e6c8" strokeWidth="1" opacity=".4" />
    {flower && <g transform="translate(-3 -7)">{[-70, 70, -42, 42, -15, 15].map((a) => <path key={a} d="M0 0C-7-8-6-21 0-26 6-21 7-8 0 0Z" fill="url(#petalG)" transform={`rotate(${a})`} />)}<circle cy="-7" r="4" fill="#f8dc83" /></g>}
  </g></g>
);
export const BalancePond = memo(function BalancePond({ stage, fish }: { stage: number; fish: number }) {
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
          <g key={i} transform={`translate(${[-30, 60, -70, 20, 90][i]} ${[18, -10, -8, 36, 14][i]})`}><g className="g-fish" style={{ animationDuration: `${15 + i * 4}s`, animationDelay: `${i * -5}s` }}><path d="M-22 0C-10-9 10-8 20 0 10 8-10 9-22 0ZM-20 0-34-8-31 0-34 8Z" fill={["#f3a36b", "#f6efe0", "#e98b72", "#f4c67c", "#f6efe0"][i]} opacity=".9" /><ellipse cx="2" cy="-1" rx="6" ry="3.400" fill="#d9613f" opacity={i === 1 || i === 4 ? 0.85 : 0.25} /></g></g>
        ))}
      </g>
      {pads.map(([x, y, k, f], i) => <Pad key={i} x={(x * rx) / 232} y={(y * ry) / 76} k={k} flower={!!f && stage >= 2} />)}
      {stones.filter((s) => Math.sin(s.a) >= 0).map(stone)}
      {stage >= 1 && [-1, 1].map((d) => <g key={d} transform={`translate(${d * (rx - 4)} ${d < 0 ? -20 : -28})`}>{Array.from({ length: 2 + stage * 2 }, (_, i) => <g key={i} className="g-sway" style={{ animationDelay: `${i * -0.8}s` }}><path d={`M${i * 8 * d} 6Q${i * 8 * d + 4 * d}-40 ${i * 10 * d + 10 * d}-${64 + (i % 3) * 18}`} stroke="#3a9c80" strokeWidth="3.500" fill="none" strokeLinecap="round" />{i % 2 === 0 && stage >= 2 && <path d={`M${i * 10 * d + 10 * d}-${62 + (i % 3) * 18}v-20`} stroke="#8a5a41" strokeWidth="7" strokeLinecap="round" />}</g>)}</g>)}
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
      <path d={arch} fill="none" stroke="#2f2a2a" strokeWidth="21" transform="translate(7 0)" opacity=".6" />
      <path d={arch} fill="none" stroke="#75594a" strokeWidth="17" /><path d={arch} fill="none" stroke="#c39b78" strokeWidth="4" transform="translate(-4 -2)" opacity=".7" />
      {Array.from({ length: 9 }, (_, i) => { const p = onArch(0.12 + i * 0.1); return [-1, 1].map((s) => <path key={`${i}${s}`} d="M-13 0H13" stroke="#8f6f5b" strokeWidth="5" transform={`translate(${r1(s * -p.x)} ${r1(p.y)}) rotate(${r1((s * p.a * 180) / Math.PI)})`} />); })}
      {stage === 0 && <g><g transform={`translate(${-R} 8) scale(.8)`}><Seed /></g><g transform={`translate(${R} 8) scale(.8)`}><Seed /></g></g>}
      {stage > 0 && [-1, 1].map((s) => [0, 2.4].map((ph) => <path key={`${s}${ph}`} d={vine(s, ph)} stroke={ph ? "#1f6b57" : "#4a8f6f"} strokeWidth={3.500 + stage * 0.6} fill="none" strokeLinecap="round" />))}
      {live.map((l) => <path key={`${l.side}${l.i}`} d="M0 0C-12-6-15-18-7-24-3-20 0-20 0-28 2-20 5-20 9-23 15-16 11-5 0 0Z" fill="url(#leafG)" transform={`translate(${r1(l.x)} ${r1(l.y)}) rotate(${l.r}) scale(${r1(l.k)})`} />)}
      {stage >= 2 && live.filter((l) => l.i % (6 - stage) === 1).map((l) => (
        <g key={`f${l.side}${l.i}`} transform={`translate(${r1(l.x)} ${r1(l.y)}) scale(${r1(l.k * 0.8)})`}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-9" rx="6.500" ry="9.500" fill="url(#petalG)" transform={`rotate(${a})`} />)}<circle r="4" fill="#f8e7a8" /></g>
      ))}
      {stage >= 3 && live.filter((l) => l.t > 0.6 && l.i % 4 === 0).map((l) => (
        <g key={`w${l.side}${l.i}`} transform={`translate(${r1(l.x * 0.92)} ${r1(l.y + 10)})`}><g className="g-sway" style={{ transformOrigin: "0 0", animationDelay: `${l.i * -0.3}s` }}>{Array.from({ length: 8 }, (_, i) => <g key={i}><ellipse cx={-(8 - i) * 0.8} cy={i * 7} rx={6.500 - i * 0.55} ry="5" fill="var(--petal2)" /><ellipse cx={(8 - i) * 0.7} cy={i * 7 + 2} rx={5.500 - i * 0.5} ry="4.500" fill="var(--petal1)" /></g>)}</g></g>
      ))}
      {stage === 4 && [0.35, 0.55, 0.75, 0.95].flatMap((t) => [-1, 1].map((s) => { const p = onArch(t); return <g key={`${t}${s}`} transform={`translate(${r1(s * -p.x * 0.86)} ${r1(p.y + 12)})`}><circle r="20" fill="url(#glow)" className="g-pulse" /><circle r="3.500" fill="#fff3c9" /></g>; }))}
    </g>
  );
});

/* Finds, about 40 units wide around 0,0 */
const petals = (hue: string, n = 5) => <>{Array.from({ length: n }, (_, i) => <path key={i} d="M0 0C-9-6-9-17 0-20 9-17 9-6 0 0Z" fill={hue} stroke="#16332d" strokeOpacity=".25" transform={`rotate(${(360 / n) * i})`} />)}<circle r="4" fill="#e9b94f" /></>;
export const FIND_ART: Record<string, ReactNode> = {
  acorn: <g transform="rotate(24)"><path d="M-11-2C-11 12-4 17 0 21 4 17 11 12 11-2Z" fill="#d9a766" /><path d="M-6 0c0 8 2 11 4 14" stroke="#f5dcae" strokeWidth="2.500" fill="none" strokeLinecap="round" /><path d="M-14-1C-14-12-7-15 0-15S14-12 14-1C8 2-8 2-14-1Z" fill="#7d5a41" /><path d="M0-15V-22" stroke="#7d5a41" strokeWidth="3" strokeLinecap="round" /></g>,
  owl: <g><path d="M-16 20C-22-4-18-22 0-22S22-4 16 20C8 27-8 27-16 20Z" fill="#8a6b52" /><path d="M-9 20C-12 4-6-2 0-2S12 4 9 20C4 24-4 24-9 20Z" fill="#e2cfae" /><path d="M-15-17-17-27-7-21ZM15-17 17-27 7-21Z" fill="#6b4f3d" /><circle cx="-7" cy="-9" r="7.500" fill="#f2e4c6" /><circle cx="7" cy="-9" r="7.500" fill="#f2e4c6" /><circle cx="-6.500" cy="-9" r="3.800" fill="#231c1c" /><circle cx="6.500" cy="-9" r="3.800" fill="#231c1c" /><path d="M0-6-3-2 0 3 3-2Z" fill="#d99a3f" /><path d="M-4 8l4 3 4-3M-4 14l4 3 4-3" stroke="#a98a68" strokeWidth="1.600" fill="none" /></g>,
  snowdrop: <g><path d="M-4 24C-6 4-2-14 10-20" stroke="#4fa883" strokeWidth="3" fill="none" /><path d="M10-20C2-12 0-2 4 6 9 2 10-6 10-20ZM10-20C18-12 21-2 17 6 11 2 10-6 10-20Z" fill="#fbf8ef" /><path d="M10-19C6-8 7 0 10.500 5 14 0 15-8 10-19Z" fill="#e8efe4" /><path d="M8 0l2.500 4L13 0" stroke="#5fb58c" strokeWidth="2" fill="none" /><path d="M-5 24C-16 10-16-4-13-10-6 0-4 12-5 24Z" fill="#3a9c80" /></g>,
  bumblebee: <g><ellipse cx="-3" cy="-10" rx="9" ry="6" fill="#eaf6f5" opacity=".8" transform="rotate(-28 -3 -10)" /><ellipse cx="7" cy="-11" rx="8" ry="5" fill="#eaf6f5" opacity=".8" transform="rotate(24 7 -11)" /><ellipse rx="16" ry="11" fill="#f0c04f" /><path d="M-6-10.500C-9-3-9 3-6 10.500L-1 11C-4 4-4-4-1-11ZM5-10.500C3-3 3 3 5 10.500L9 9C7 3 7-3 9-9Z" fill="#2b2320" /><path d="M-13-6.500C-18-3-18 3-13 6.500Z" fill="#fbf4e2" /><circle cx="14" cy="-1" r="6" fill="#2b2320" /><circle cx="16" cy="-3" r="1.300" fill="#fff" /></g>,
  waterlily: <g transform="translate(0 8)">{[-78, 78, -52, 52, -26, 26, 0].map((a) => <path key={a} d="M0 0C-8-9-7-25 0-31 7-25 8-9 0 0Z" fill={a % 52 ? "#f3e7fb" : "#d9bff0"} transform={`rotate(${a})`} />)}<circle cy="-7" r="5" fill="#f2cd63" /></g>,
  dragonfly: <g transform="rotate(-28)"><path d="M-22 0H12" stroke="#2fa393" strokeWidth="4.500" strokeLinecap="round" /><circle cx="15" r="5.500" fill="#1f7c74" />{[[-1, 4], [1, 4], [-1, -4], [1, -4]].map(([d, x], i) => <ellipse key={i} cx={x} cy={d * 13} rx="5" ry="14" fill="#c8f6ee" opacity=".75" stroke="#6fd0c2" transform={`rotate(${d * (x > 0 ? 14 : -14)} ${x} 0)`} />)}</g>,
  primrose: petals("#f3e08a"), sweetpea: <g><path d="M0 4C-20 2-22-18-8-20-3-20 0-15 0-12 0-15 3-20 8-20 22-18 20 2 0 4Z" fill="#efa9cb" /><path d="M0 6C-9 2-9-8 0-11 9-8 9 2 0 6Z" fill="#fbe1ee" /><path d="M0 5C2 14-2 18-6 22c-6 5-12 0-8-4 3-3 7 0 5 3" stroke="#4fa883" strokeWidth="2.500" fill="none" strokeLinecap="round" /></g>,
  moth: <g><path d="M0-4C-10-22-28-18-25-4-23 6-9 6 0 2 9 6 23 6 25-4 28-18 10-22 0-4Z" fill="#efe7fa" /><path d="M0 2C-10 4-16 12-10 18-5 20-1 12 0 6 1 12 5 20 10 18 16 12 10 4 0 2Z" fill="#d3c2ec" /><circle cx="-15" cy="-6" r="3" fill="#9b83c4" /><circle cx="15" cy="-6" r="3" fill="#9b83c4" /><path d="M0-8V10" stroke="#75648f" strokeWidth="4" strokeLinecap="round" /><path d="M-1-9C-4-16-8-17-10-17M1-9C4-16 8-17 10-17" stroke="#75648f" strokeWidth="1.500" fill="none" /></g>,
  wren: <g><path d="M-14 4C-16-10-2-17 9-13 18-10 18 4 9 10 0 15-12 13-14 4Z" fill="#a87a58" /><path d="M-13 2-24-15-16-14-9-5Z" fill="#7d5840" /><path d="M-3 9C2 0 10-1 15 0 13 8 6 13-3 9Z" fill="#ecd9bd" /><path d="M16-7 25-5 16-3Z" fill="#4a372e" /><circle cx="11" cy="-7" r="2" fill="#1e1717" /><path d="M5-10c4-2 8-2 11 0" stroke="#ecd9bd" strokeWidth="1.800" fill="none" /><path d="M0 12v8M5 11v8" stroke="#4a372e" strokeWidth="1.800" /></g>,
  firefly: <g><circle r="26" cy="6" fill="url(#glow)" /><ellipse cy="7" rx="6" ry="9" fill="#eef79f" /><ellipse cy="-4" rx="6" ry="8" fill="#4a3f38" /><path d="M-3-6C-16-14-19-4-14 1ZM3-6C16-14 19-4 14 1Z" fill="#dff3ee" opacity=".7" /></g>,
  moonstone: <g><circle r="27" fill="url(#glow)" /><path d="M-19 9C-22-3-12-14 1-15 14-15 22-3 18 8 8 16-10 17-19 9Z" fill="#cfdff0" /><path d="M-12-2C-8-9 0-11 7-9" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" /><path d="M-13 9C-2 13 9 11 15 5" stroke="#93aecb" strokeWidth="3" fill="none" strokeLinecap="round" /></g>,
};

/* Decorations, standing on 0,0 */
export const DECOR_ART: Record<string, ReactNode> = {
  bench: <g><Shade rx={76} /><path d="M-54 0V-34M54 0V-34M-46 6V-30M62 6V-30" stroke="#5c4334" strokeWidth="8" /><path d="M-64-36H62L70-26H-56Z" fill="url(#woodG)" /><path d="M-56-26H70V-20H-56Z" fill="#573d30" /><path d="M-54-36V-82M54-36V-82" stroke="#5c4334" strokeWidth="7" /><path d="M-60-80H60V-67H-60ZM-60-61H60V-49H-60Z" fill="url(#woodG)" /></g>,
  lantern: <g><Shade rx={34} /><path d="M0 0V-126Q0-142 18-142H28" stroke="#4a3a38" strokeWidth="6" fill="none" strokeLinecap="round" /><circle cx="28" cy="-104" r="72" fill="url(#glow)" className="g-pulse" /><path d="M28-142V-128" stroke="#4a3a38" strokeWidth="2" /><path d="M10-126H46C54-112 54-96 46-82H10C2-96 2-112 10-126Z" fill="#fbe9b7" /><path d="M5-112H51M3-104H53M5-96H51" stroke="#e0bd74" strokeWidth="1.500" /><path d="M14-130H42V-125H14ZM14-83H42V-78H14Z" fill="#6d4a37" /></g>,
  stones: <g><Shade rx={42} /><ellipse cy="-11" rx="36" ry="13" fill="url(#stoneG)" /><ellipse cx="3" cy="-31" rx="25" ry="10" fill="url(#stoneG)" /><ellipse cx="-2" cy="-48" rx="17" ry="8" fill="url(#stoneG)" /><ellipse cx="1" cy="-61" rx="9" ry="6" fill="url(#stoneG)" /></g>,
  birdbath: <g><Shade rx={46} /><path d="M-22 0C-16-10-9-14-8-60H8C9-14 16-10 22 0Z" fill="url(#stoneG)" /><path d="M-48-76C-40-54 40-54 48-76Z" fill="url(#stoneG)" /><ellipse cy="-76" rx="48" ry="11" fill="#9fb3ae" /><ellipse cy="-76" rx="40" ry="8" fill="var(--water1)" /><ellipse cx="-6" cy="-77" rx="17" ry="3" fill="#e6fff6" opacity=".6" className="g-glint" /></g>,
  chimes: <g><Shade rx={34} /><path d="M-6 0V-130Q-6-146 14-146H26" stroke="#5c4334" strokeWidth="6" fill="none" strokeLinecap="round" /><path d="M26-146V-128" stroke="#cbb98a" strokeWidth="2" /><ellipse cx="26" cy="-126" rx="24" ry="6" fill="url(#woodG)" /><g className="g-sway" style={{ transformOrigin: "26px -126px" }}>{[8, 17, 26, 35, 44].map((x, i) => <g key={x}><path d={`M${x}-124V-112`} stroke="#cbb98a" /><rect x={x - 2.500} y="-112" width="5" height={[34, 44, 52, 42, 32][i]} rx="2.500" fill="#cfe3df" /></g>)}</g></g>,
  beehive: <g><Shade rx={46} /><path d="M-28 0V-20M28 0V-20" stroke="#5c4334" strokeWidth="7" /><path d="M-40-22H40V-14H-40Z" fill="url(#woodG)" />{[0, 1, 2, 3].map((i) => <rect key={i} x={-34 + i * 5} y={-42 - i * 18} width={68 - i * 10} height="20" rx="10" fill={i % 2 ? "#dcae5c" : "#efc97e"} />)}<path d="M-9-22C-9-34 9-34 9-22Z" fill="#3a2a24" /></g>,
  fountain: <g><Shade rx={82} /><path d="M-70-26C-62 6 62 6 70-26Z" fill="url(#stoneG)" /><ellipse cy="-26" rx="70" ry="15" fill="#9fb3ae" /><ellipse cy="-26" rx="61" ry="11" fill="var(--water1)" /><path d="M-9-28C-5-48-6-66-6-78H6C6-66 5-48 9-28Z" fill="url(#stoneG)" /><path d="M-32-88C-26-72 26-72 32-88Z" fill="url(#stoneG)" /><ellipse cy="-88" rx="32" ry="7" fill="var(--water1)" /><path d="M-26-86C-38-74-40-50-38-30M26-86C38-74 40-50 38-30M0-90C-4-112-14-112-18-88M0-90C4-112 14-112 18-88M0-90V-116" stroke="#dffaf4" strokeWidth="3" fill="none" strokeLinecap="round" strokeDasharray="10 7" className="g-pour" /></g>,
  glasshouse: <g><Shade rx={104} /><ellipse cx="0" cy="-60" rx="110" ry="80" fill="url(#glow)" opacity=".6" /><path d="M-72 0V-78L0-128 72-78V0Z" fill="#cdeee4" opacity=".38" /><path d="M-72 0V-78L0-128 72-78V0ZM-36 0V-103M0 0V-128M36 0V-103M-72-78H72M-72-40H72" stroke="#eaf5ef" strokeWidth="4" fill="none" strokeLinejoin="round" /><g transform="translate(-44 -4) scale(.5)"><Blade a={-34} l={96} /><Blade a={0} l={118} /><Blade a={32} l={92} /></g><g transform="translate(46 -4) scale(.45)"><Blade a={-30} l={96} /><Blade a={6} l={124} /><Blade a={38} l={90} /></g><path d="M-17 0V-56H17V0Z" fill="#103a34" opacity=".55" stroke="#eaf5ef" strokeWidth="4" /></g>,
};
