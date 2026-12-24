import { ACTIVITIES, CATS, getActivity } from "./activities";
import { addDays } from "./dates";
import { SIGNALS } from "./signals";
import type { Activity, AppState, Category, Mission } from "./types";

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

export interface Pick { activity: Activity; score: number; reason: string }

/** Ranks every activity from stated preferences, feedback and recent history. The strongest factor becomes the reason shown. */
export function rank(s: AppState, day: string): Pick[] {
  const recent = new Set(s.ledger.filter((l) => l.day >= addDays(day, -2) && l.day < day).map((l) => l.activityId));
  const week = s.ledger.filter((l) => l.day >= addDays(day, -6) && l.day < day);
  const weekCats = new Set(week.map((l) => l.cat));
  const signalIds = new Set(s.settings.digitalInsights ? SIGNALS.map((x) => x.activityId) : []);

  return ACTIVITIES.filter((a) => !(s.profile.indoorOnly && a.outdoor && !a.indoor) && !(s.profile.seated && !a.seated && !a.alt))
    .map((a) => {
      const f: [number, string][] = [[0.1, "Adds some variety to your day"]];
      if (s.profile.focus.includes(a.cat)) f.push([2.5, `You chose ${CATS[a.cat].short.toLowerCase()} as a focus`]);
      if (a.interests?.some((i) => s.profile.interests.includes(i))) f.push([2, `Matches your interest in ${a.interests.find((i) => s.profile.interests.includes(i))!.toLowerCase()}`]);
      if (s.feedback[a.id] === "up") f.push([2.8, "You liked this one before"]);
      if (week.length > 3 && !weekCats.has(a.cat)) f.push([1.6, `Something different: no ${CATS[a.cat].short.toLowerCase()} activity yet this week`]);
      if (signalIds.has(a.id)) f.push([1.2, "Fits the sample digital patterns"]);
      let score = f.reduce((t, [n]) => t + n, 0) + hash(day + a.id) * 2.4;
      if (s.feedback[a.id] === "down") score -= 8;
      if (recent.has(a.id)) score -= 2.5;
      if (a.mins > s.profile.minutes) score -= 3;
      return { activity: a, score, reason: f.sort((x, y) => y[0] - x[0])[0][1] };
    })
    .sort((a, b) => b.score - a.score);
}

/** One mission per category first, so a day always has variety and includes both point types. */
export function buildMissions(s: AppState, day: string): Mission[] {
  const out: Mission[] = (s.postponed[day] ?? [])
    .filter((id) => getActivity(id))
    .map((id) => ({ activityId: id, reason: "You moved this to today", status: "todo" }));
  const n = Math.max(s.settings.missionsPerDay, out.length);
  const ranked = rank(s, day);
  const used = new Set<Category>(out.map((m) => getActivity(m.activityId)!.cat));
  const add = (p: Pick) => {
    used.add(p.activity.cat);
    out.push({ activityId: p.activity.id, reason: p.reason, status: "todo" });
  };
  const has = (id: string) => out.some((m) => m.activityId === id);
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
