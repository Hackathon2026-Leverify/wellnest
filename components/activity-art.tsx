import type { ReactNode } from "react";
import type { Activity, Category } from "@/lib/types";
import { hasMove } from "@/lib/moves";
import { Art } from "./art";
import { MovePreview } from "./mover";

const P = "var(--color-primary)", D = "var(--color-primary-deep)", S = "var(--color-secondary)", T = "var(--color-tint)", V = "var(--color-violet)", L = "var(--color-violet-tint)", Y = "var(--color-highlight)", W = "var(--color-wood)";
const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
const HEART = "M0 14C-9 8-8 0-3 0-1 0 0 2 0 2S1 0 3 0C8 0 9 8 0 14Z";

/** One drawing per activity, in the same flat style and 48 by 48 box as Art. Text names a drawing from Art. */
const DRAWN: Record<string, ReactNode | string> = {
  // Mental
  breathing: <><circle cx="24" cy="24" r="19" fill={L} /><circle cx="24" cy="24" r="13" fill={V} /><circle cx="24" cy="24" r="6.500" fill="#fff" /></>,
  "body-scan": <><path d="M20 31h21" stroke={P} strokeWidth="9" {...line} /><circle cx="9" cy="28" r="6" fill={W} /><path d="M4 41h40" stroke={T} strokeWidth="4" {...line} /><path d="M14 17q11-9 22 0M19 21q6-5 12 0" stroke={V} strokeWidth="3" {...line} /></>,
  "one-thing": <><path d="M9 20h23v13a8 8 0 0 1-8 8h-7a8 8 0 0 1-8-8Z" fill={P} /><path d="M32 24h4a5 5 0 0 1 0 10h-5" stroke={P} strokeWidth="3.500" {...line} /><path d="M16 14c-3-3 3-5 0-8M25 14c-3-3 3-5 0-8" stroke={V} strokeWidth="3" {...line} /></>,
  gratitude: <><path d={HEART} transform="translate(24 5) scale(1.3)" fill={S} /><path d={HEART} transform="translate(12 25) scale(1.2)" fill={Y} /><path d={HEART} transform="translate(36 25) scale(1.2)" fill={V} /></>,
  journal: <><rect x="8" y="6" width="26" height="36" rx="4" fill={V} /><path d="M14 6v36" stroke={L} strokeWidth="2.500" /><path d="M20 16h8M20 23h8" stroke="#fff" strokeWidth="3" {...line} /><path d="m28 38 12-19" stroke={Y} strokeWidth="5" {...line} /></>,
  grounding: <>{[5, 4, 3, 2, 1].flatMap((n, row) => Array.from({ length: n }, (_, i) => <circle key={`${n}${i}`} cx={24 + (i - (n - 1) / 2) * 9} cy={7 + row * 8.500} r="3.400" fill={[P, S, V, W, Y][row]} />))}</>,
  "name-it": <><path d="M6 11a3 3 0 0 1 3-3h15l18 17a3 3 0 0 1 0 4L30 41a3 3 0 0 1-4 0L6 25Z" fill={V} /><circle cx="15" cy="17" r="3.500" fill="#fff" /><path d="m22 23 9 9" stroke="#fff" strokeWidth="3" {...line} /></>,
  // Screen time
  "phone-away": <><rect x="14" y="5" width="20" height="38" rx="5" fill={P} /><rect x="18" y="11" width="12" height="23" rx="1.500" fill={T} /><path d="M7 40 41 9" stroke="#fff" strokeWidth="8" {...line} /><path d="M7 40 41 9" stroke={W} strokeWidth="4" {...line} /></>,
  "screen-lunch": <><circle cx="24" cy="25" r="13" fill="#fff" stroke={V} strokeWidth="2.500" /><circle cx="24" cy="25" r="7" fill={Y} /><path d="M4 9v7q0 4 3.500 4T11 16V9M7.500 9v31M41 40V9c-4 3-5 10-4 17h4" stroke={P} strokeWidth="2.800" {...line} /></>,
  shutdown: <><rect x="8" y="11" width="32" height="22" rx="3" fill={P} /><path d="M4 38h40" stroke={D} strokeWidth="4" {...line} /><path d="M27 16a6.500 6.500 0 1 0 2 11 7.500 7.500 0 0 1-2-11Z" fill={Y} /></>,
  "notification-trim": <><circle cx="24" cy="38" r="4.500" fill={W} /><path d="M24 7c-7 0-11 5-11 12v7l-5 8h32l-5-8v-7c0-7-4-12-11-12Z" fill={Y} /><path d="M8 41 40 8" stroke="#fff" strokeWidth="8" {...line} /><path d="M8 41 40 8" stroke={P} strokeWidth="4" {...line} /></>,
  // Brain, as in Brain Gym
  "game-pairs": "acorn", "game-order": "physical", "game-claims": "development", "game-flanker": "bird", "game-uses": "mushroom",
  "human-first": <><path d="M24 5c9 0 15 6 15 14l3 7h-4v7h-7v10H15V32c-5-3-7-7-7-12C8 11 15 5 24 5Z" fill={P} /><path d="M23 29V18M23 22c-6 0-8-3-8-8 6 0 8 3 8 8ZM23 20c0-5 3-8 9-8 0 5-3 8-9 8Z" fill={Y} stroke={Y} strokeWidth="1.500" /></>,
  // Nature, as on the stamps
  daylight: "sun", "green-walk": "nature", "tree-friend": "acorn", "bird-listen": "bird", "sky-watch": "mental", "rain-walk": "rain", "plant-care": "physical", "season-photo": "mushroom",
  // Connection
  appreciate: <><rect x="5" y="17" width="38" height="25" rx="4" fill={L} /><path d="m7 20 17 13 17-13" stroke={V} strokeWidth="3" {...line} /><path d={HEART} transform="translate(24 4) scale(1.3)" fill={S} /></>,
  "coffee-chat": <><path d="M4 21h16v9a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6Z" fill={P} /><path d="M28 21h16v9a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6Z" fill={V} /><path d="M4 41h16M28 41h16" stroke={W} strokeWidth="3" {...line} /><path d="M12 15c-3-3 3-5 0-8M36 15c-3-3 3-5 0-8" stroke={Y} strokeWidth="3" {...line} /></>,
  "small-talk": <><path d="M7 6h22a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H16l-8 7v-7H7a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4Z" fill={V} /><path d="M23 20h18a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-1v7l-8-7h-9a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4Z" fill={Y} /></>,
  "call-friend": <><path d="m11 7 7 1 3 9-5 4c2 5 6 9 11 11l4-5 9 3 1 7c-1 4-4 6-8 5C19 38 10 29 7 15c-1-4 1-7 4-8Z" fill={P} /><path d="M28 7c7 1 12 6 13 13M28 14c3 1 5 3 6 6" stroke={Y} strokeWidth="3.500" {...line} /></>,
  "device-free-meal": <><path d="M5 23h38c0 11-8 18-19 18S5 34 5 23Z" fill={W} /><path d="M5 23h38" stroke={D} strokeWidth="4" {...line} /><path d="M16 16c-3-3 3-5 0-8M24 16c-3-3 3-5 0-8M32 16c-3-3 3-5 0-8" stroke={S} strokeWidth="3" {...line} /></>,
  // Development
  "read-10": "development",
  recall: <><path d="M24 5a13 13 0 0 0-7 24v5h14v-5A13 13 0 0 0 24 5Z" fill={Y} /><path d="M18 38h12M21 43h6" stroke={W} strokeWidth="3.500" {...line} /></>,
  "if-then": <><path d="M24 5v39" stroke={D} strokeWidth="4" {...line} /><path d="M20 9h17l6 6-6 6H20Z" fill={S} /><path d="M28 24H11l-6 6 6 6h17Z" fill={V} /></>,
  "clear-message": <><rect x="8" y="5" width="32" height="38" rx="4" fill="#fff" stroke={V} strokeWidth="2.500" /><path d="M15 14h18M15 21h18" stroke={L} strokeWidth="4" {...line} /><path d="M15 31h9" stroke={P} strokeWidth="5" {...line} /></>,
  "ask-better": <><path d="M9 5h30a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H24l-10 9v-9H9a5 5 0 0 1-5-5V10a5 5 0 0 1 5-5Z" fill={P} /><path d="M19 15c0-7 11-7 11 0 0 4-5 4-5 8" stroke="#fff" strokeWidth="3.500" {...line} /><circle cx="25" cy="29" r="2.400" fill="#fff" /></>,
  "sketch-idea": <><path d="m31 5 10 10-22 22-13 4 4-13Z" fill={Y} /><path d="M6 41l3-9 6 6Z" fill={D} /><path d="m31 5 10 10-4 4L27 9Z" fill={S} /><path d="M24 42c5-6 7 2 11-2s5-2 8-1" stroke={V} strokeWidth="3" {...line} /></>,
  "teach-it": <><path d="m15 32-4 12M33 32l4 12" stroke={W} strokeWidth="4" {...line} /><rect x="4" y="6" width="40" height="27" rx="3" fill={P} /><path d="m12 25 7-8 6 5 10-10" stroke={Y} strokeWidth="3.500" {...line} /></>,
};

const TINT: Record<Category, string> = { physical: "bg-tint-mid", mental: "bg-info", brain: "bg-note", nature: "bg-tint-mid", connection: "bg-note", development: "bg-info", digital: "bg-info" };

/** The picture for one activity, filling the box it's given. Movements show the person doing them. */
export function ActivityArt({ a, playing = false, className = "" }: { a: Activity; playing?: boolean; className?: string }) {
  const art = DRAWN[a.id] ?? a.cat;
  return (
    <span className={`block shrink-0 overflow-hidden rounded-ctl ${TINT[a.cat]} ${className}`} aria-hidden="true">
      {hasMove(a.id) ? <MovePreview id={a.id} playing={playing} className="h-full w-full" /> : <span className="grid h-full w-full place-items-center [&>svg]:h-[62%] [&>svg]:w-[62%]">{typeof art === "string" ? <Art name={art} /> : <svg viewBox="0 0 48 48">{art}</svg>}</span>}
    </span>
  );
}
