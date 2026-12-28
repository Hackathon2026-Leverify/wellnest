import { ACTIVITIES, CATS, getActivity } from "./activities";
import { addDays } from "./dates";
import { SIGNALS } from "./signals";
import type { Activity, AppState, Category, Mission } from "./types";

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

/** How far back patterns are read, and how many misses in that time make an activity "consistently missed". */
const MISS_DAYS = 14, MISS_FROM = 2;

/**
 * Activities that keep being suggested and left undone, with how many times. Doing one starts its count again.
 * Skipping or postponing is a decision, not a miss. Days the app wasn't opened have no missions, so they don't count either.
 */
export function missedOften(s: AppState, day: string): Map<string, number> {
  const from = addDays(day, -MISS_DAYS);
  const lastDone = new Map<string, string>();
  for (const l of s.ledger) if (l.day > (lastDone.get(l.activityId) ?? "")) lastDone.set(l.activityId, l.day);
  const n = new Map<string, number>();
  for (const [d, list] of Object.entries(s.missions)) {
    if (d < from || d >= day) continue;
    for (const m of list) if ((m.status === "todo" || m.status === "active") && d > (lastDone.get(m.activityId) ?? "")) n.set(m.activityId, (n.get(m.activityId) ?? 0) + 1);
  }
  for (const [id, times] of n) if (times < MISS_FROM || s.feedback[id] === "down") n.delete(id);
  return n;
}
const missNote = (times: number) => `You've missed this ${times} times lately, so it's near the top`;

/** A day's missions in the order to show them: the most missed first, then as they were chosen. */
export function missionsFor(s: AppState, day: string): (Mission & { missed: number })[] {
  const missed = missedOften(s, day);
  return (s.missions[day] ?? [])
    .map((m) => { const n = missed.get(m.activityId) ?? 0; return { ...m, missed: n, reason: n ? missNote(n) : m.reason }; })
    .sort((a, b) => b.missed - a.missed);
}

export interface Pick { activity: Activity; score: number; reason: string }

/** Ranks every activity from stated preferences, feedback and activity patterns. The strongest factor becomes the reason shown. */
export function rank(s: AppState, day: string): Pick[] {
  const recent = new Set(s.ledger.filter((l) => l.day >= addDays(day, -2) && l.day < day).map((l) => l.activityId));
  const week = s.ledger.filter((l) => l.day >= addDays(day, -6) && l.day < day);
  const weekCats = new Set(week.map((l) => l.cat));
  const missed = missedOften(s, day);
  const times = new Map<string, number>();
  for (const l of s.ledger) if (l.day >= addDays(day, -28) && l.day < day) times.set(l.activityId, (times.get(l.activityId) ?? 0) + 1);
  const signalIds = new Set(s.settings.digitalInsights ? SIGNALS.map((x) => x.activityId) : []);

  return ACTIVITIES.filter((a) => !(s.profile.indoorOnly && a.outdoor && !a.indoor) && !(s.profile.seated && !a.seated && !a.alt))
    .map((a) => {
      const f: [number, string][] = [[0.1, "Adds some variety to your day"]];
      if (s.profile.focus.includes(a.cat)) f.push([2.5, `You chose ${CATS[a.cat].short.toLowerCase()} as a focus`]);
      if (a.interests?.some((i) => s.profile.interests.includes(i))) f.push([2, `Matches your interest in ${a.interests.find((i) => s.profile.interests.includes(i))!.toLowerCase()}`]);
      if (s.feedback[a.id] === "up") f.push([2.8, "You liked this one before"]);
      if (week.length > 3 && !weekCats.has(a.cat)) f.push([1.6, `Something different: no ${CATS[a.cat].short.toLowerCase()} activity yet this week`]);
      const misses = missed.get(a.id);
      if (misses) f.push([3 + Math.min(misses, 5) * 0.5, missNote(misses)]);
      if ((times.get(a.id) ?? 0) >= 3) f.push([1.4, "You do this one often"]);
      if (signalIds.has(a.id)) f.push([1.2, "Fits the sample digital patterns"]);
      let score = f.reduce((t, [n]) => t + n, 0) + hash(day + a.id) * 2.4;
      if (s.feedback[a.id] === "down") score -= 8;
      if (recent.has(a.id)) score -= 2.5;
      if (a.mins > s.profile.minutes) score -= 3;
      return { activity: a, score, reason: f.sort((x, y) => y[0] - x[0])[0][1] };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * What keeps being missed goes in first, up to half the day so there's still room for something new.
 * Then one mission per category, so a day always has variety and includes both point types.
 */
export function buildMissions(s: AppState, day: string, count = s.settings.missionsPerDay): Mission[] {
  const out: Mission[] = (s.postponed[day] ?? [])
    .filter((id) => getActivity(id))
    .map((id) => ({ activityId: id, reason: "You moved this to today", status: "todo" }));
  const n = Math.max(count, out.length);
  const ranked = rank(s, day);
  const used = new Set<Category>(out.map((m) => getActivity(m.activityId)!.cat));
  const add = (p: Pick) => {
    used.add(p.activity.cat);
    out.push({ activityId: p.activity.id, reason: p.reason, status: "todo" });
  };
  const has = (id: string) => out.some((m) => m.activityId === id);
  const missed = missedOften(s, day);
  ranked.filter((p) => missed.has(p.activity.id)).sort((a, b) => missed.get(b.activity.id)! - missed.get(a.activity.id)!)
    .slice(0, Math.floor(s.settings.missionsPerDay / 2)).forEach((p) => { if (out.length < n && !has(p.activity.id)) add(p); });
  const dev = ranked.find((p) => CATS[p.activity.cat].type === "development");
  if (dev && out.length < n && !used.has("brain") && !used.has("development")) add(dev);
  for (const p of ranked) if (out.length < n && !used.has(p.activity.cat)) add(p);
  for (const p of ranked) if (out.length < n && !has(p.activity.id)) add(p);
  return out;
}

export function replacement(s: AppState, day: string, oldId: string): Mission | null {
  const now = s.missions[day] ?? [];
  const taken = new Set([...now.map((m) => m.activityId), ...s.ledger.filter((l) => l.day === day).map((l) => l.activityId)]);
  const options = rank(s, day).filter((p) => !taken.has(p.activity.id));
  const cat = getActivity(oldId)?.cat;
  // Move through the same category in a stable order, so pressing Replace repeatedly keeps offering new ideas.
  const same = options.filter((p) => p.activity.cat === cat).sort((a, b) => a.activity.id.localeCompare(b.activity.id));
  const next = same.find((p) => p.activity.id > oldId) ?? same[0] ?? options[0];
  return next ? { activityId: next.activity.id, reason: next.reason, status: "todo" } : null;
}
