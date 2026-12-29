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

/** An i whose dot is a leaf or the bud from the logo. `foot` is where the drawing's lowest point is, which goes over the stem. */
const Dot = ({ d, fill, foot }: { d: string; fill: string; foot: number }) => <span className="eclipse-i">ı<svg viewBox="0 0 52 74" style={{ marginLeft: `${(-foot / 52) * 0.2}em` }}><path d={d} fill={fill} /></svg></span>;

export interface SkyState { filled: number; shut: boolean; pending: boolean; misses: number }

/**
 * The whole sign-in page. Two round seeds, a sun and a moon, open into the bud and leaves of the logo, growing from behind the glass.
 * The leaves spread as fields are filled. While a hidden password is typed both close up and the moon moves in front of the sun,
 * then on around once it's shown or finished. Switching between sign-in and sign-up sends both halfway round.
 */
export function Eclipse({ joining, logo, children, ...state }: SkyState & { joining: boolean; logo: ReactNode; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null), glass = useRef<HTMLDivElement>(null);
  const live = useRef({ ...state, half: 0, laps: 1 });
  const redraw = useRef<() => void>(() => {});
  useEffect(() => { Object.assign(live.current, { filled: state.filled, pending: state.pending }); redraw.current(); }, [state.filled, state.pending]);
  // The moon's lead over the sun, in half turns: odd is opposite it, even is in front of it. It only ever goes forwards.
  useEffect(() => { live.current.shut = state.shut; if (live.current.laps % 2 === (state.shut ? 1 : 0)) live.current.laps++; }, [state.shut]);
  const was = useRef(joining);
  useEffect(() => { if (was.current !== joining) { was.current = joining; live.current.half++; redraw.current(); } }, [joining]);
  useEffect(() => {
    if (state.misses && !matchMedia("(prefers-reduced-motion: reduce)").matches) glass.current?.animate({ transform: ["none", "translateX(-9px)", "translateX(7px)", "translateX(-4px)", "none"] }, { duration: 420, easing: "ease-out" });
  }, [state.misses]);

  useEffect(() => {
    const page = root.current!, pane = glass.current!;
    const part = (name: string) => page.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
    const [night, stars, sunHaze, moonHaze, sun, corona, moon, dark] = ["night", "stars", "sun-haze", "moon-haze", "sun", "corona", "moon", "dark"].map(part);
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const turn = spring(-0.9), lead = spring(Math.PI * 0.75), rise = spring(0), warm = spring(0), open = spring(0), lean = { x: 0, y: 0 }, aim = { x: 0, y: 0 };

    function draw(t: number) {
      const w = page.clientWidth, wide = w >= WIDE, pw = pane.offsetWidth, ph = pane.offsetHeight, cx = pane.offsetLeft + pw / 2, cy = pane.offsetTop + ph / 2;
      const u = Math.max(0.78, Math.min(w / 1440, innerHeight / 900, 1.3));
      const small = wide ? 122 * u : Math.min(w * 0.2, 112), large = wide ? 152 * u : Math.min(w * 0.23, 132);
      // An ellipse through the two resting places.
      const rx = ((wide ? pw * 0.6 : pw * 0.3) / Math.cos(REST)) * rise.at, ry = ((wide ? ph * 0.37 : ph * 0.49) / -Math.sin(REST)) * rise.at;
      const a = REST + turn.at + 0.05 * Math.sin(t * 0.3), b = a + lead.at + 0.04 * Math.sin(t * 0.23) * Math.abs(Math.sin(lead.at / 2));
      // How nearly the moon covers the sun, from 0 to 1.
      const gap = Math.abs(lead.at - Math.round(lead.at / TAU) * TAU), near = Math.max(0, 1 - gap / 0.6), dim = near * near * (3 - 2 * near);
      const sx = cx + Math.cos(a) * rx + lean.x * 16, sy = cy + Math.sin(a) * ry + lean.y * 16, far = mix(30, 16, dim);
      const mx = cx + Math.cos(b) * rx + lean.x * far, my = cy + Math.sin(b) * ry + lean.y * far, mr = mix(large, small * 1.015, dim), bloom = Math.max(0, open.at) * (1 - dim);
      const put = (el: HTMLElement, x: number, y: number, r: number, extra = "") => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) ${extra}scale(${(r / 150).toFixed(4)})`; };
      // Leaves point away from the glass, as if they grew from it.
      const out = (x: number, y: number) => `rotate(${(Math.atan2(y - cy, x - cx) + Math.PI / 4).toFixed(3)}rad) `;
      put(sun, sx, sy, small * (1 + bloom * 0.2 + warm.at * bloom * 0.08), out(sx, sy)); put(corona, sx, sy, small * 2); put(moon, mx, my, mr * (1 + bloom * 0.12), out(mx, my));
      page.style.setProperty("--bloom", Math.min(1, bloom).toFixed(3)); page.style.setProperty("--spread", `${((17 + warm.at * 13) * bloom).toFixed(2)}deg`);
      put(sunHaze, sx, sy, small * (4.4 + warm.at * 1.5)); put(moonHaze, mx, my, large * 3.6);
      sunHaze.style.opacity = ((0.3 + warm.at * 0.28) * (1 - dim * 0.55)).toFixed(3); moonHaze.style.opacity = (0.32 * (1 - dim)).toFixed(3);
      corona.style.opacity = dark.style.opacity = dim.toFixed(3); night.style.opacity = (dim * 0.62).toFixed(3); stars.style.opacity = (0.12 + dim * 0.88).toFixed(3);
      const left = pane.offsetLeft, top = pane.offsetTop;
      for (const [key, v] of [["--sx", `${(sx - left).toFixed(0)}px`], ["--sy", `${(sy - top).toFixed(0)}px`], ["--mx", `${(mx - left).toFixed(0)}px`], ["--my", `${(my - top).toFixed(0)}px`]]) pane.style.setProperty(key, v);
    }

    /** The finished picture without movement, for people who ask for less of it. */
    function rest() { turn.at = live.current.half * Math.PI; lead.at = Math.PI; rise.at = open.at = 1; warm.at = live.current.filled; lean.x = lean.y = 0; draw(0); }

    let frame = 0, last = 0;
    function tick(now: number) {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016), { half, laps, pending, filled, shut } = live.current;
      last = now;
      if (pending) { turn.v += (2.6 - turn.v) * dt * 2; turn.at += turn.v * dt; }
      else pull(turn, half * Math.PI + Math.round((turn.at - half * Math.PI) / TAU) * TAU, 5, 3.6, dt);
      pull(lead, laps * Math.PI, 7, 4.8, dt); pull(rise, 1, 5, 3.4, dt); pull(warm, filled, 5, 4, dt);
      pull(open, shut || pending || rise.at < 0.85 ? 0 : 1, shut ? 22 : 7, shut ? 9 : 3.6, dt);
      lean.x += (aim.x - lean.x) * dt * 2.5; lean.y += (aim.y - lean.y) * dt * 2.5;
      draw(now / 1000);
      frame = requestAnimationFrame(tick);
    }

    const point = (e: PointerEvent) => { if (e.pointerType === "mouse") { aim.x = (e.clientX / innerWidth) * 2 - 1; aim.y = (e.clientY / innerHeight) * 2 - 1; } };
    const start = () => { cancelAnimationFrame(frame); if (still.matches) rest(); else frame = requestAnimationFrame(tick); };
    redraw.current = () => { if (still.matches) rest(); };
    const size = new ResizeObserver(() => redraw.current());
    draw(0); start();
    size.observe(page); size.observe(pane);
    still.addEventListener("change", start); addEventListener("pointermove", point, { passive: true });
    return () => { cancelAnimationFrame(frame); size.disconnect(); still.removeEventListener("change", start); removeEventListener("pointermove", point); };
  }, []);

  return (
    <div ref={root} className="eclipse">
      <div className="eclipse-sky" aria-hidden="true">
        <div data-part="sun-haze" className="eclipse-orb eclipse-haze sun" /><div data-part="moon-haze" className="eclipse-orb eclipse-haze moon" />
        <div data-part="night" className="eclipse-night" />
        <svg data-part="stars" className="eclipse-stars">{STARS.map((s, i) => <circle key={i} cx={`${s.x.toFixed(2)}%`} cy={`${s.y.toFixed(2)}%`} r={s.r.toFixed(2)} fill="#fff" opacity={s.o.toFixed(2)} />)}</svg>
        <div data-part="sun" className="eclipse-orb"><div className="eclipse-leaf sun" /></div><div data-part="corona" className="eclipse-orb eclipse-corona" />
        <div data-part="moon" className="eclipse-orb"><div className="eclipse-leaf moon back" /><div className="eclipse-leaf moon" /><div data-part="dark" className="eclipse-dark" /></div>
        <div className="eclipse-grain" />
      </div>
      <div className="eclipse-logo">{logo}</div>
      <main className="eclipse-main"><div ref={glass} className="eclipse-glass">{children}</div></main>
      <p className="eclipse-line">
        <span className="sr-only">Less strain. More gain.</span>
        <span aria-hidden="true"><span>Less</span> <span>stra<Dot d="M4 74C-3 34 14 8 50 0 57 38 41 66 4 74Z" fill="#cfbdff" foot={14} />n.</span></span>
        <span aria-hidden="true"><span>More</span> <span>ga<Dot d="M31 0C43 12 50 26 51 42 36 49 25 59 20 72 17 59 10 48 0 39 6 23 16 10 31 0Z" fill="#ffb08a" foot={20} />n.</span></span>
      </p>
    </div>
  );
}
