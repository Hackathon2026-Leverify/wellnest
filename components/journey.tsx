import Link from "next/link";
import { viewGarden } from "@/lib/garden";
import { aLevel, badges, levelOf, LEVELS } from "@/lib/rewards";
import { totals } from "@/lib/store";
import type { AppState } from "@/lib/types";
import { Art } from "./art";
import { Bar } from "./ui";

/** One drawing per achievement level, in the same flat style as Art. Each stands on y=60 of a 64 by 64 box. */
const STEM = "var(--color-primary-deep)", LEAF = "var(--color-secondary)", LIGHT = "var(--color-tint)", SUN = "var(--color-highlight)";
const PLANT = [
  <path key="0" d="M32 40c7 3 9 9 6 14-3 4-10 4-12-1-3-6 0-10 6-13Z" fill="var(--color-wood)" />,
  <g key="1"><path d="M32 58V38" stroke={STEM} strokeWidth="3" strokeLinecap="round" /><path d="M32 42c-9 0-13-5-13-12 8 0 13 4 13 12Z" fill={LEAF} /><path d="M32 39c0-8 4-13 13-13 0 8-5 13-13 13Z" fill={LIGHT} /></g>,
  <g key="2"><path d="M32 58V22" stroke={STEM} strokeWidth="3" strokeLinecap="round" /><path d="M32 50c-8 0-12-4-12-10 7 0 12 3 12 10ZM32 35c-9 0-13-5-13-11 8 0 13 4 13 11Z" fill={LEAF} /><path d="M32 45c0-7 4-11 12-11 0 7-5 11-12 11ZM32 29c0-8 3-14 11-16 2 9-3 15-11 16Z" fill={LIGHT} /></g>,
  <g key="3"><path d="M32 58V34M32 46l8-7" stroke={STEM} strokeWidth="4" strokeLinecap="round" /><circle cx="32" cy="24" r="15" fill={LEAF} /><path d="M32 9a15 15 0 0 1 9 27 18 18 0 0 0-9-27Z" fill={LIGHT} /></g>,
  <g key="4"><path d="M32 58V30M32 46l-9-8M32 42l9-7" stroke={STEM} strokeWidth="4.500" strokeLinecap="round" /><circle cx="21" cy="29" r="11" fill={LEAF} /><circle cx="43" cy="28" r="11" fill={LIGHT} /><circle cx="32" cy="17" r="13" fill={LEAF} /><g fill={SUN}><circle cx="27" cy="14" r="2.200" /><circle cx="37" cy="20" r="2.200" /><circle cx="19" cy="30" r="2.200" /></g></g>,
  <g key="5"><path d="M26 58c3-8 3-14 2-22h8c-1 8-1 14 2 22Z" fill={STEM} /><circle cx="15" cy="30" r="11" fill={LEAF} /><circle cx="49" cy="30" r="11" fill={LEAF} /><circle cx="24" cy="18" r="13" fill={LIGHT} /><circle cx="41" cy="18" r="13" fill={LEAF} /><circle cx="32" cy="30" r="11" fill={LEAF} /><g fill={SUN}><circle cx="14" cy="28" r="2.600" /><circle cx="25" cy="14" r="2.600" /><circle cx="33" cy="28" r="2.600" /><circle cx="43" cy="16" r="2.600" /><circle cx="50" cy="31" r="2.600" /></g></g>,
];
export const LevelPlant = ({ index, size = 64 }: { index: number; size?: number }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" className="max-w-full shrink-0"><ellipse cx="32" cy="59" rx="20" ry="4" fill="var(--color-tint-mid)" />{PLANT[index]}</svg>
);

const VINE = "M0 12C50 2 50 2 100 12S150 22 200 12 250 2 300 12 350 22 400 12 450 2 500 12";

/**
 * The path from seed to old oak. The vine fills in with total XP, so it grows with every activity and never shrinks.
 * Under it: the achievement closest to being earned, every badge, and the garden.
 */
export function GrowthJourney({ s }: { s: AppState }) {
  const { earned } = totals(s);
  const level = levelOf(earned);
  const all = badges(s);
  const won = all.filter((b) => b.now >= b.goal);
  const closest = all.filter((b) => b.now < b.goal).sort((a, b) => b.now / b.goal - a.now / a.goal)[0];
  const along = level.next ? ((level.index + level.part) / (LEVELS.length - 1)) * 100 : 100;
  const Vine = ({ color }: { color: string }) => <svg viewBox="0 0 500 24" preserveAspectRatio="none" className="h-5 w-full"><path d={VINE} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>;
  return (
    <section className="card mt-5 sm:!p-7" aria-labelledby="gj">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div><h2 id="gj">Your growth journey</h2><p className="mt-1 text-muted">You have <strong className="text-primary tabular-nums">{earned.toLocaleString("en-GB")} XP</strong>. {level.next ? `You're ${aLevel(level.name)}. ${level.next.left} XP more and you'll be ${aLevel(level.next.name)}.` : "You've grown all the way to an old oak."} It only ever grows.</p></div>
        <Link href="/rewards#gd" className="btn btn-text -mx-[.7rem] -mt-1.5">See your garden, {viewGarden(s).percent}% in bloom</Link>
      </div>
      <div className="relative mt-6">
        {/* The vine runs from the middle of the first column to the middle of the last. */}
        <div className="absolute inset-x-[8.333%] top-[3.6rem] sm:top-[5.1rem]" aria-hidden="true">
          <Vine color="var(--color-line)" />
          <div className="absolute inset-0 transition-[clip-path] duration-700" style={{ clipPath: `inset(-6px ${100 - along}% -6px -6px)` }}><Vine color="var(--color-secondary)" /></div>
        </div>
        <ol className="relative grid grid-cols-6">
          {LEVELS.map(([at, name], i) => {
            const here = i === level.index, reached = i <= level.index;
            return (
              <li key={name} aria-current={here ? "step" : undefined} className="flex min-w-0 flex-col items-center text-center">
                <span className={`flex h-12 items-end justify-center sm:h-[4.500rem] ${reached ? "" : "opacity-35 grayscale"}`}><LevelPlant index={i} size={72} /></span>
                <span className={`mt-2.5 h-5 w-5 rounded-full border-[3px] ${here ? "border-primary bg-highlight ring-4 ring-tint-mid" : reached ? "border-white bg-secondary" : "border-line bg-white"}`} />
                <strong className={`mt-2 text-xs leading-tight sm:text-sm ${here ? "text-primary" : reached ? "" : "font-medium text-muted"}`}>{name}</strong>
                <span className="mt-0.5 hidden text-sm text-muted tabular-nums sm:block">{here ? "You're here" : `${at} XP`}</span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="mt-6 grid gap-x-8 gap-y-5 border-t border-line pt-5 md:grid-cols-2">
        <div>
          <h3>{closest ? "Closest achievement" : "Every achievement earned"}</h3>
          {closest ? (
            <div className="mt-3 flex items-center gap-3.5">
              <span className="grid h-13 w-13 shrink-0 place-items-center rounded-ctl bg-note"><Art name={closest.art} size={34} /></span>
              <div className="min-w-0 grow"><p className="flex justify-between gap-3"><strong>{closest.name}</strong><span className="shrink-0 text-muted tabular-nums">{closest.now} of {closest.goal}</span></p><p className="mb-1.5 text-muted">{closest.how}</p><Bar value={closest.now} max={closest.goal} label={closest.name} /></div>
            </div>
          ) : <p className="mt-2 text-muted">You've collected all {all.length}.</p>}
        </div>
        <div>
          <h3>{won.length} of {all.length} achievements earned</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {all.map((b) => { const ok = b.now >= b.goal; return (
              <li key={b.name} title={`${b.name}: ${b.how}`} className={`grid h-11 w-11 place-items-center rounded-full border ${ok ? "border-highlight bg-note" : "border-line bg-page"}`}><span className={ok ? "" : "opacity-35 grayscale"}><Art name={b.art} size={26} /></span><span className="sr-only">{b.name}, {ok ? "earned" : `${b.now} of ${b.goal}`}</span></li>
            ); })}
          </ul>
        </div>
      </div>
    </section>
  );
}
