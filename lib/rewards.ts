import { GAMES } from "./brain";
import { addDays, dayKey, weekStart } from "./dates";
import type { AppState } from "./types";

/** Edit this list to change the catalogue. An admin screen will manage it in Phase 2. */
export const REWARDS = [
  { id: "r-tree", title: "Plant a tree", about: "One tree planted in your name.", cost: 300, art: "nature" },
  { id: "r-book", title: "A book you choose", about: "Any paperback, for work or not.", cost: 400, art: "development" },
  { id: "r-coffee", title: "Coffee for two", about: "Take someone from another team.", cost: 150, art: "connection" },
  { id: "r-friday", title: "Finish early on a Friday", about: "Log off two hours early, guilt-free.", cost: 500, art: "sun" },
  { id: "r-donate", title: "Give to a charity", about: "A small donation to a cause you pick.", cost: 250, art: "mushroom" },
  { id: "r-plant", title: "A plant for your desk", about: "Easy to keep alive. Promise.", cost: 200, art: "physical" },
];
export const LEVELS: [number, string][] = [[0, "Seed"], [100, "Sprout"], [300, "Sapling"], [700, "Young tree"], [1500, "Tall tree"], [3000, "Old oak"]];

/** Weeks with activity on two or more days, counted back from now. The current week can only add, never break it. */
export function weekStreak(s: AppState) {
  const by = new Map<string, Set<string>>();
  s.ledger.forEach((l) => { const w = weekStart(l.day); by.set(w, (by.get(w) ?? new Set()).add(l.day)); });
  const ok = (w: string) => (by.get(w)?.size ?? 0) >= 2;
  let w = weekStart(dayKey());
  let n = ok(w) ? 1 : 0;
  while (ok((w = addDays(w, -7)))) n++;
  return n;
}
export function badges(s: AppState) {
  const uniq = (cat: string) => new Set(s.ledger.filter((l) => l.cat === cat).map((l) => l.activityId)).size;
  const n = (f: (l: AppState["ledger"][number]) => boolean) => s.ledger.filter(f).length;
  return [
    { name: "First step", how: "Complete any activity", art: "physical", now: s.ledger.length, goal: 1 },
    { name: "All-rounder", how: "Try all seven kinds of activity", art: "sun", now: new Set(s.ledger.map((l) => l.cat)).size, goal: 7 },
    { name: "Outdoor type", how: "Complete 5 nature activities", art: "nature", now: n((l) => l.cat === "nature"), goal: 5 },
    { name: "Good company", how: "Complete 5 connection activities", art: "connection", now: n((l) => l.cat === "connection"), goal: 5 },
    { name: "Own thinker", how: "Answer 3 Human First challenges", art: "acorn", now: new Set(s.humanFirst.map((h) => h.challengeId)).size, goal: 3 },
    { name: "Five ways to think", how: "Play every Brain Gym game", art: "bird", now: new Set(s.games.map((g) => g.game)).size, goal: GAMES.length },
    { name: "Unplugged", how: "Complete 3 different screen-habit activities", art: "digital", now: uniq("digital"), goal: 3 },
    { name: "Deep roots", how: "Finish 5 roadmap steps", art: "development", now: s.roadmap.length, goal: 5 },
  ];
}

/** "a sprout", "an old oak" */
export const aLevel = (name: string) => `${/^[AEIOU]/.test(name) ? "an" : "a"} ${name.toLowerCase()}`;

/** The achievement level that total XP has reached, and how far it is to the next one. Spending never lowers it. */
export function levelOf(earned: number) {
  const index = LEVELS.findLastIndex(([at]) => earned >= at);
  const [from, name] = LEVELS[index];
  const next = LEVELS[index + 1];
  return { index, name, from, next: next ? { at: next[0], name: next[1], left: next[0] - earned } : null, part: next ? (earned - from) / (next[0] - from) : 1 };
}
