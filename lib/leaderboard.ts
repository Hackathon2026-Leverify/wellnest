import { CAT_KEYS, CATS } from "./activities";
import { addDays, dayKey, weekStart } from "./dates";
import { aLevel, badges, levelOf, LEVELS, weekStreak } from "./rewards";
import type { AppState, Category } from "./types";

/**
 * What the leaderboard can hold: an XP total, wins such as "level:2", "badge:First step" or "weeks:4", and how many
 * activities were done this week and in which areas. Nothing else is ever sent: no activity names, moods or notes.
 * The server refuses any win not in ALL_WINS and any area not in AREAS.
 */
/** Mental Wellness is left out on purpose, so nobody's leaderboard entry says they've been using it. */
export const AREAS = CAT_KEYS.filter((c) => c !== "mental");
export interface Week { week: string; done: number; areas: Category[];
  /** Active weeks in a row up to now, as the Rewards page shows it. */
  streak: number }
const WEEK_MARKS = [2, 4, 8, 12, 26, 52];
export const BADGES = badges({ ledger: [], humanFirst: [], games: [], roadmap: [] } as unknown as AppState).map(({ name, how, art }) => ({ name, how, art }));
export const ALL_WINS = new Set([...LEVELS.slice(1).map((_, i) => `level:${i + 1}`), ...BADGES.map((b) => `badge:${b.name}`), ...WEEK_MARKS.map((n) => `weeks:${n}`)]);

/** The longest run of weeks with activity on two or more days. */
function bestRun(days: string[]) {
  const by = new Map<string, number>();
  for (const d of new Set(days)) by.set(weekStart(d), (by.get(weekStart(d)) ?? 0) + 1);
  let best = 0;
  for (const w of by.keys()) {
    let n = 0;
    for (let x = w; (by.get(x) ?? 0) >= 2; x = addDays(x, -7)) n++;
    best = Math.max(best, n);
  }
  return best;
}

/** This person's XP and wins for the leaderboard. Sample history is left out, so nobody is ranked on it. */
export function scoreOf(s: AppState, today = dayKey()): { xp: number; wins: string[]; week: Week } {
  const real: AppState = { ...s, ledger: s.ledger.filter((l) => !l.sample), games: s.games.filter((g) => !g.sample) };
  const xp = real.ledger.reduce((n, l) => n + l.points, 0);
  const run = bestRun(real.ledger.map((l) => l.day));
  const week = weekStart(today), recent = real.ledger.filter((l) => l.day >= week && l.day <= today);
  const count = (c: Category) => recent.filter((l) => l.cat === c).length;
  const areas = AREAS.filter(count).sort((a, b) => count(b) - count(a)).slice(0, 2);
  return { xp, week: { week, done: recent.length, areas, streak: weekStreak(real) }, wins: [
    ...LEVELS.slice(1, levelOf(xp).index + 1).map((_, i) => `level:${i + 1}`),
    ...badges(real).filter((b) => b.now >= b.goal).map((b) => `badge:${b.name}`),
    ...WEEK_MARKS.filter((n) => run >= n).map((n) => `weeks:${n}`),
  ] };
}

/** The achievements among someone's wins. */
export const badgesIn = (wins: string[]) => wins.filter((w) => w.startsWith("badge:")).map((w) => w.slice(6));
/** "4 activities this week, including Brain Gym" */
export const weekText = (w: { done: number; areas: Category[] }) =>
  `${w.done} ${w.done === 1 ? "activity" : "activities"} this week${w.areas.length ? `, including ${w.areas.map((c) => CATS[c].label).join(" and ")}` : ""}`;
/** "became a sapling", to follow a name. */
export function winText(win: string) {
  const [kind, value] = [win.slice(0, win.indexOf(":")), win.slice(win.indexOf(":") + 1)];
  if (kind === "level") return `became ${aLevel(LEVELS[+value][1])}`;
  if (kind === "weeks") return `was active ${value} weeks in a row`;
  return `earned ${value}`;
}

/** Cheers are chosen from this list, so nothing unkind can be written. */
export const CHEERS: Record<string, string> = { well: "Well done!", proud: "Great to see!", inspire: "You inspire me", keep: "Cheering you on" };

export interface Standing {
  id: string; name: string; me: boolean;
  /** Null until they earn XP. */
  place: number | null;
  xp: number; level: number; badges: string[];
  /** Active weeks in a row, or 0 when it isn't known for this week. */
  weeks: number;
  /** Null when there's nothing yet this week. */
  week: { done: number; areas: Category[] } | null;
}
export interface Top {
  rows: Standing[]; me: Standing | null; tied: boolean; ahead: { name: string; by: number } | null;
  /** The newest level or achievement of the person in front, in the last two weeks. */
  recent: string | null;
  cheered: Record<string, string>;
  /** How many people didn't fit in rows. */
  more: number;
}
export interface Leaderboard {
  rows: Standing[];
  /** Cheers this person has sent today, by who they went to. */
  cheered: Record<string, string>;
  moments: { id: string; name: string; win: string; day: string; mine: boolean }[];
  cheers: { from: string; kind: string; day: string }[];
  cheerCount: number;
}
