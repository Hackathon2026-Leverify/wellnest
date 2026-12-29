"use client";
import { useEffect, useRef, type ReactNode } from "react";
import "@fontsource-variable/museomoderno/wght.css";
import "./eclipse.css";

/** From this width there is room beside the glass, so the sun and moon sit at its sides. Below it, they sit above and below. */
const WIDE = 1000;
const TAU = Math.PI * 2;
/** Where the sun rests on its orbit: the upper right corner of the glass. The moon rests opposite. */
const REST = -0.7;
/** Scattered by seeded numbers, so the server and the browser draw the same sky. */
const STARS = (() => {
  let seed = 20261;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 80 }, () => ({ x: next() * 100, y: next() * 100, r: 0.5 + next() ** 3 * 1.3, o: 0.35 + next() * 0.6 }));
})();

/** A value pulled to a target and slowed as it goes. */
const spring = (at = 0) => ({ at, v: 0 });
type Spring = ReturnType<typeof spring>;
const pull = (s: Spring, to: number, k: number, drag: number, dt: number) => { s.v += ((to - s.at) * k - s.v * drag) * dt; s.at += s.v * dt; };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };

type Stops = [number, string][];
/** The light on each petal: where its centre is, along the petal and across it, how far it reaches, and its colours. All in radii of the seed. */
const LOOKS: Record<"sun" | "moon", { x: number; y: number; reach: number; stops: Stops }> = {
  sun: { x: -0.37, y: -0.085, reach: 1.78, stops: [[0, "#ffeadb"], [0.2, "#ffc3a5"], [0.46, "#fb9877"], [0.72, "#e0705c"], [1, "#a5424f"]] },
  moon: { x: -0.85, y: 0, reach: 2.26, stops: [[0, "#f1e9ff"], [0.2, "#c4adff"], [0.46, "#8a63ea"], [0.74, "#4d2dab"], [1, "#24135a"]] },
};
const FOLD: Stops = [[0.12, "rgb(255 255 255 / .16)"], [0.497, "rgb(255 255 255 / 0)"], [0.502, "rgb(28 6 48 / .36)"], [0.88, "rgb(28 6 48 / .04)"]];
const SHADOW: Stops = [[0, "rgb(16 5 40 / .6)"], [0.6, "rgb(16 5 40 / .5)"], [1, "rgb(16 5 40 / 0)"]];
const CORONA: Stops = [[0.48, "rgb(255 243 228 / 0)"], [0.5, "#fff3e4"], [0.53, "rgb(255 190 150 / .75)"], [0.66, "rgb(255 130 100 / .28)"], [1, "rgb(255 130 100 / 0)"]];
const DARK: Stops = [[0, "#0d0620"], [0.82, "#140a2c"], [1, "#2b1840"]];
const paint = (g: CanvasGradient, stops: Stops) => { for (const [at, color] of stops) g.addColorStop(at, color); return g; };

/**
 * One petal, pointing along `angle`. It is the overlap of two circles: when they coincide it is a round seed, and as they part it narrows to a leaf.
 * That makes every step between the two a clean shape. `swing` turns it about its base.
 */
function petal(c: CanvasRenderingContext2D, look: keyof typeof LOOKS, x: number, y: number, r: number, angle: number, bloom: number, swing = 0, shade = 0, lift = false) {
  const k = Math.SQRT1_2 * bloom, h = r * (1 + (Math.SQRT2 - 1) * bloom), R = h / Math.sqrt(1 - k * k), d = k * R, tip = Math.asin(k), { x: gx, y: gy, reach, stops } = LOOKS[look];
  c.save();
  c.translate(x, y); c.rotate(angle); c.translate(-h, 0); c.rotate(swing); c.translate(h, 0);
  // A soft shadow on whatever is behind it. A stretched glow costs far less to draw than a blur.
  if (lift && bloom > 0) { c.save(); c.globalAlpha *= clamp(bloom); c.scale(1, 0.56); c.beginPath(); c.arc(0, 0, h * 1.12, 0, TAU); c.fillStyle = paint(c.createRadialGradient(0, 0, 0, 0, 0, h * 1.12), SHADOW); c.fill(); c.restore(); }
  c.beginPath(); c.arc(0, d, R, Math.PI + tip, Math.PI * 2 - tip); c.arc(0, -d, R, tip, Math.PI - tip); c.closePath();
  c.fillStyle = paint(c.createRadialGradient(gx * r, gy * r, 0, gx * r, gy * r, reach * r), stops); c.fill();
  if (shade) { c.fillStyle = `rgb(0 0 0 / ${shade})`; c.fill(); }
  c.globalAlpha *= clamp(bloom);
  c.fillStyle = paint(c.createLinearGradient(0, -Math.SQRT2 * r, 0, Math.SQRT2 * r), FOLD); c.fill();
  c.restore();
}
/** A round glow or disc. */
function disc(c: CanvasRenderingContext2D, x: number, y: number, r: number, reach: number, stops: Stops, alpha: number) {
  c.save(); c.globalAlpha *= alpha; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = paint(c.createRadialGradient(x, y, 0, x, y, reach), stops); c.fill(); c.restore();
}

/** An i whose dot is a leaf or the bud from the logo. `foot` is where the drawing's lowest point is, which goes over the stem. */
const Dot = ({ d, fill, foot }: { d: string; fill: string; foot: number }) => <span className="eclipse-i">ı<svg viewBox="0 0 52 74" style={{ marginLeft: `${(-foot / 52) * 0.2}em` }}><path d={d} fill={fill} /></svg></span>;

export interface SkyState { filled: number; shut: boolean; pending: boolean; misses: number }

interface Props extends SkyState {
  /** Each change sends the sun and moon halfway round. Odd puts the sun at the lower left. */
  side: number;
  /** Starts with the petals already open, to carry on from the page before. */
  open?: boolean;
  /** A wider glass, for the setup questions. */
  roomy?: boolean;
  logo: ReactNode; corner?: ReactNode; children: ReactNode;
}

/**
 * The sign-in and setup pages. Two round seeds, a sun and a moon, open into the bud and leaves of the logo, growing from behind the glass.
 * The leaves spread as fields are filled. While a hidden password is typed both close up and the moon moves in front of the sun,
 * then on around once it's shown or finished.
 * The petals are drawn on a canvas, and nothing else changes but transforms and opacity, so no frame needs new styles or layout.
 */
export function Eclipse({ side, open: opened = false, roomy = false, logo, corner, children, filled, shut, pending, misses }: Props) {
  const root = useRef<HTMLDivElement>(null), glass = useRef<HTMLDivElement>(null);
  const live = useRef({ filled, shut, pending, half: side, laps: 1, opened });
  const redraw = useRef<() => void>(() => {});
  useEffect(() => { Object.assign(live.current, { filled, pending }); redraw.current(); }, [filled, pending]);
  // The moon's lead over the sun, in half turns: odd is opposite it, even is in front of it. It only ever goes forwards.
  useEffect(() => { live.current.shut = shut; if (live.current.laps % 2 === (shut ? 1 : 0)) live.current.laps++; }, [shut]);
  const was = useRef(side);
  useEffect(() => { if (was.current !== side) { was.current = side; live.current.half++; redraw.current(); } }, [side]);
  useEffect(() => {
    if (misses && !matchMedia("(prefers-reduced-motion: reduce)").matches) glass.current?.animate({ transform: ["none", "translateX(-9px)", "translateX(7px)", "translateX(-4px)", "none"] }, { duration: 420, easing: "ease-out" });
  }, [misses]);

  useEffect(() => {
    const page = root.current!, pane = glass.current!;
    const part = (name: string) => page.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
    const [night, stars, sunHaze, moonHaze, sunRim, moonRim] = ["night", "stars", "sun-haze", "moon-haze", "sun-rim", "moon-rim"].map(part);
    const canvas = part("petals") as HTMLCanvasElement, c = canvas.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const from = live.current, ready = from.opened ? 1 : 0;
    const turn = spring(from.half * Math.PI - (ready ? 0 : 0.9)), lead = spring(Math.PI * (ready ? 1 : 0.8)), rise = spring(ready), warm = spring(ready * from.filled), open = spring(ready);
    const lean = { x: 0, y: 0 }, aim = { x: 0, y: 0 };

    // Sizes are read when something is resized, never while drawing. `seen` follows `real`, so a taller form moves the petals gently.
    let w = 0, u = 1, ratio = 1, left = 0, top = 0, seen: number[] | null = null, real: number[] = [];
    function measure() {
      w = page.clientWidth; const h = page.clientHeight, pw = pane.offsetWidth, ph = pane.offsetHeight;
      left = pane.offsetLeft; top = pane.offsetTop; u = Math.max(0.78, Math.min(w / 1440, innerHeight / 900, 1.3));
      real = [left + pw / 2, top + ph / 2, pw, ph]; seen ??= [...real];
      // Sharp, but never more than about 4 million dots to fill.
      ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4e6 / (w * h)));
      const cw = Math.round(w * ratio), ch = Math.round(h * ratio);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    }

    let going = ready === 1;
    const last = new Map<HTMLElement, string>();
    const fade = (el: HTMLElement, v: number) => { const next = v.toFixed(3); if (last.get(el) !== next) { last.set(el, next); el.style.opacity = next; } };
    const put = (el: HTMLElement, x: number, y: number, scale: number) => { el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`; };

    function draw(t: number) {
      const [cx, cy, pw, ph] = seen!, wide = w >= WIDE;
      const small = wide ? 122 * u : Math.min(w * 0.2, 112), large = wide ? 152 * u : Math.min(w * 0.23, 132);
      // An ellipse through the two resting places.
      const rx = (wide ? pw * 0.6 : pw * 0.3) / Math.cos(REST), ry = (wide ? ph * 0.37 : ph * 0.49) / -Math.sin(REST);
      const a = REST + turn.at + 0.05 * Math.sin(t * 0.3), b = a + lead.at + 0.04 * Math.sin(t * 0.23) * Math.abs(Math.sin(lead.at / 2));
      // How nearly the moon covers the sun, from 0 to 1.
      const gap = Math.abs(lead.at - Math.round(lead.at / TAU) * TAU), dim = ease(1 - gap / 0.6);
      const ax = Math.cos(a) * rx, ay = Math.sin(a) * ry, bx = Math.cos(b) * rx, by = Math.sin(b) * ry, far = mix(30, 16, dim);
      const sx = cx + ax * rise.at + lean.x * 16, sy = cy + ay * rise.at + lean.y * 16, mx = cx + bx * rise.at + lean.x * far, my = cy + by * rise.at + lean.y * far;
      const bloom = Math.max(0, open.at) * (1 - dim), born = going ? Math.max(0.01, ease(rise.at * 2.2)) : 0.01, mr = mix(large, small * 1.015, dim) * (1 + bloom * 0.12);

      c.setTransform(ratio, 0, 0, ratio, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
      // Petals point away from the glass, as if they grew from it.
      petal(c, "sun", sx, sy, small * (1 + bloom * 0.2 + warm.at * bloom * 0.08), Math.atan2(ay, ax), bloom);
      if (dim) disc(c, sx, sy, small * 2, small * 2, CORONA, dim);
      const out = Math.atan2(by, bx), swing = ((17 + warm.at * 13) * bloom * Math.PI) / 180;
      petal(c, "moon", mx, my, mr, out, bloom, -swing, 0.18); petal(c, "moon", mx, my, mr, out, bloom, swing, 0, true);
      if (dim) disc(c, mx, my, mr + 0.5, mr * Math.SQRT2, DARK, dim);

      put(sunHaze, sx, sy, (small * (4.4 + warm.at * 1.5)) / 150); put(moonHaze, mx, my, (large * 3.6) / 150);
      put(sunRim, sx - left, sy - top, 1); put(moonRim, mx - left, my - top, 1);
      fade(canvas, born); fade(sunHaze, born * (0.3 + warm.at * 0.28) * (1 - dim * 0.55)); fade(moonHaze, born * 0.32 * (1 - dim));
      fade(sunRim, born); fade(moonRim, born); fade(night, dim * 0.62); fade(stars, 0.12 + dim * 0.88);
    }

    /** The finished picture without movement, for people who ask for less of it. */
    function rest() { going = true; seen = [...real]; turn.at = live.current.half * Math.PI; lead.at = Math.PI; rise.at = open.at = 1; warm.at = live.current.filled; lean.x = lean.y = 0; draw(0); }

    function step(dt: number) {
      const { half, laps, pending, filled, shut } = live.current;
      if (pending) { turn.v += (2.6 - turn.v) * dt * 2; turn.at += turn.v * dt; }
      else pull(turn, half * Math.PI + Math.round((turn.at - half * Math.PI) / TAU) * TAU, 5, 3.8, dt);
      pull(lead, laps * Math.PI, 7, 4.8, dt); pull(rise, 1, 5, 3.9, dt); pull(warm, filled, 5, 4, dt);
      // The seeds start to open on their way out, so arriving and blooming are one movement.
      pull(open, shut || pending ? 0 : ease((rise.at - 0.3) / 0.7), shut ? 22 : 8, shut ? 9 : 4.8, dt);
      lean.x += (aim.x - lean.x) * dt * 2.5; lean.y += (aim.y - lean.y) * dt * 2.5;
      seen!.forEach((v, i) => { seen![i] = v + (real[i] - v) * dt * 5; });
    }

    let frame = 0, then = 0, began = 0, steady = 0;
    function tick(now: number) {
      // The browser is busy while a page opens. The seeds wait behind the glass, drawn but too faint to see, until frames arrive evenly.
      if (!going) {
        began ||= now; steady = then && now - then < 24 ? steady + 1 : 0; then = now;
        going = steady >= 5 || now - began > 800;
        // Half open, so everything the movement needs has been drawn once before it starts.
        rise.at = open.at = going ? 0 : 0.5; draw(now / 1000); frame = requestAnimationFrame(tick);
        return;
      }
      // Small equal steps, so the movement takes the same time and path at any frame rate. A long pause is skipped, not caught up.
      const dt = then ? Math.min(0.06, Math.max(0, now - then) / 1000) : 0, n = Math.ceil(dt * 240);
      then = now;
      for (let i = 0; i < n; i++) step(dt / n);
      draw(now / 1000);
      frame = requestAnimationFrame(tick);
    }

    const point = (e: PointerEvent) => { if (e.pointerType === "mouse") { aim.x = (e.clientX / innerWidth) * 2 - 1; aim.y = (e.clientY / innerHeight) * 2 - 1; } };
    const start = () => { cancelAnimationFrame(frame); then = 0; if (still.matches) rest(); else frame = requestAnimationFrame(tick); };
    redraw.current = () => { if (still.matches) rest(); };
    // Resizing a canvas clears it, so it is drawn again at once.
    const size = new ResizeObserver(() => { measure(); if (still.matches) rest(); else draw(then / 1000); });
    measure(); start();
    size.observe(page); size.observe(pane);
    still.addEventListener("change", start); addEventListener("pointermove", point, { passive: true });
    return () => { cancelAnimationFrame(frame); size.disconnect(); still.removeEventListener("change", start); removeEventListener("pointermove", point); };
  }, []);

  return (
    <div ref={root} className={`eclipse ${roomy ? "roomy" : ""}`}>
      <div className="eclipse-sky" aria-hidden="true">
        <div data-part="sun-haze" className="eclipse-orb eclipse-haze sun" /><div data-part="moon-haze" className="eclipse-orb eclipse-haze moon" />
        <div data-part="night" className="eclipse-night" />
        <svg data-part="stars" className="eclipse-stars">{STARS.map((s, i) => <circle key={i} cx={`${s.x.toFixed(2)}%`} cy={`${s.y.toFixed(2)}%`} r={s.r.toFixed(2)} fill="#fff" opacity={s.o.toFixed(2)} />)}</svg>
        <canvas data-part="petals" className="eclipse-petals" />
        <div className="eclipse-grain" />
      </div>
      <div className="eclipse-logo">{logo}</div>
      {corner && <div className="eclipse-corner">{corner}</div>}
      <main className="eclipse-main"><div ref={glass} className="eclipse-glass"><div className="eclipse-rim" aria-hidden="true"><i data-part="sun-rim" className="sun" /><i data-part="moon-rim" className="moon" /></div>{children}</div></main>
      <p className="eclipse-line">
        <span className="sr-only">Less strain. More gain.</span>
        <span aria-hidden="true"><span>Less</span> <span>stra<Dot d="M4 74C-3 34 14 8 50 0 57 38 41 66 4 74Z" fill="#cfbdff" foot={14} />n.</span></span>
        <span aria-hidden="true"><span>More</span> <span>ga<Dot d="M31 0C43 12 50 26 51 42 36 49 25 59 20 72 17 59 10 48 0 39 6 23 16 10 31 0Z" fill="#ffb08a" foot={20} />n.</span></span>
      </p>
    </div>
  );
}
