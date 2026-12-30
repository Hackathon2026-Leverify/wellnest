"use client";
import { useSyncExternalStore } from "react";
import { CAT_KEYS, getActivity, INTERESTS, pointType, pointsFor } from "./activities";
import { addDays, dayKey } from "./dates";
import { sampleHistory } from "./demo";
import { growthNote } from "./garden";
import { buildMissions, replacement } from "./recommend";
import type { AppState, GameResult, Mission, Profile, Settings } from "./types";

/**
 * The single place state is read, changed and saved. Today it saves to this browser's localStorage.
 * To move to Supabase, replace load() and save(); no component touches storage directly.
 */
// Where data was saved before accounts existed. Keeps its original name so it can still be found.
const OLD_KEY = "human-at-work:v1";
// Each account has its own copy, so people sharing a browser do not see each other's.
let KEY = OLD_KEY;

export const emptyState = (): AppState => ({
  version: 1,
  onboarded: false,
  profile: { name: "", workStyle: "Remote", focus: [], interests: [], careerGoal: "", minutes: 15, workStart: "", workEnd: "", workDays: [], seated: false, indoorOnly: false },
  settings: { missionsPerDay: 5, hydrationTarget: 6, moodCheckins: true, examples: false, reduceMotion: false, socialMatching: false },
  ledger: [], missions: {}, postponed: {}, games: [], moods: [], journal: [], goals: [], roadmap: [], humanFirst: [],
  redeemed: [], feedback: {}, water: {}, groups: [], challenges: [], board: { device: "", seen: 0 },
});

let state: AppState | null = null;
let canSave = true;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function parse(raw: string | null): AppState {
  const base = emptyState();
  if (!raw) return base;
  try {
    const s = JSON.parse(raw) as AppState;
    if (s?.version !== 1) return base;
    delete (s as { chat?: unknown }).chat; // Left over from the removed coach.
    delete (s as { garden?: unknown }).garden; // Left over from the removed My Garden page.
    return { ...base, ...s, profile: { ...base.profile, ...s.profile }, settings: { ...base.settings, ...s.settings } };
  } catch {
    return base;
  }
}
function load() {
  try {
    return parse(localStorage.getItem(KEY));
  } catch {
    canSave = false;
    return emptyState();
  }
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    canSave = true;
  } catch {
    canSave = false;
  }
}

/** Points the store at one account. Called by the shell before anything reads from it. */
export function openStore(userId: string) {
  const key = `${OLD_KEY}:${userId}`;
  if (key === KEY) return;
  KEY = key;
  state = null;
}
/** The name on data saved in this browser before accounts existed, or null if there is none. */
export function oldDataName(): string | null {
  try {
    const old = parse(localStorage.getItem(OLD_KEY));
    return old.onboarded ? old.profile.name : null;
  } catch {
    return null;
  }
}
/** Moves that data into the account that is signed in. */
export function claimOldData() {
  try {
    const raw = localStorage.getItem(OLD_KEY);
    if (!raw) return;
    localStorage.setItem(KEY, raw);
    localStorage.removeItem(OLD_KEY);
    state = parse(raw);
    emit();
  } catch {
    toast("Your browser blocked that. Nothing was changed.");
  }
}

function subscribe(l: () => void) {
  if (!state) state = load();
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = parse(e.newValue);
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  queueMicrotask(l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}
/** Null until the saved data has loaded in the browser. */
export const useStore = () => useSyncExternalStore(subscribe, () => state, () => null);
/** For anything rendered inside the shell, which waits for loading to finish. */
export const useApp = () => useStore() ?? emptyState();
export const storageWorks = () => canSave;

export function update(fn: (s: AppState) => AppState) {
  // Another tab may have written since this one last read, so change the newest saved copy.
  state = fn(canSave && state ? latest() : state ?? emptyState());
  save();
  emit();
}
function latest(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? parse(raw) : state!;
  } catch {
    return state!;
  }
}

/* Toasts */
export interface Toast { id: number; text: string }
let toasts: Toast[] = [];
const toastListeners = new Set<() => void>();
const noToasts: Toast[] = [];
export function toast(text: string) {
  const t = { id: Date.now() + Math.random(), text };
  toasts = [...toasts.slice(-1), t];
  toastListeners.forEach((l) => l());
  setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== t.id);
    toastListeners.forEach((l) => l());
  }, 4200);
}
export const useToasts = () =>
  useSyncExternalStore((l) => (toastListeners.add(l), () => void toastListeners.delete(l)), () => toasts, () => noToasts);

/* Points */
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
export const doneToday = (s: AppState, id: string) => s.ledger.some((l) => l.id === `${dayKey()}:${id}`);
export const totals = (s: AppState) => {
  let wellbeing = 0, development = 0;
  for (const l of s.ledger) l.type === "wellbeing" ? (wellbeing += l.points) : (development += l.points);
  const spent = s.redeemed.reduce((t, r) => t + r.cost, 0);
  return { wellbeing, development, earned: wellbeing + development, spent, balance: Math.max(0, wellbeing + development - spent) };
};

/** The only way points are earned. An activity counts once a day, wherever it was completed from. */
export function complete(activityId: string): boolean {
  const a = getActivity(activityId);
  if (!a) return false;
  const day = dayKey();
  const id = `${day}:${a.id}`;
  let added = false;
  update((s) => {
    added = !s.ledger.some((l) => l.id === id);
    const missions = (s.missions[day] ?? []).map((m): Mission => (m.activityId === a.id ? { ...m, status: "done" } : m));
    return {
      ...s,
      missions: s.missions[day] ? { ...s.missions, [day]: missions } : s.missions,
      ledger: added ? [...s.ledger, { id, day, activityId: a.id, title: a.title, cat: a.cat, type: pointType(a), points: pointsFor(a), mins: a.mins }] : s.ledger,
    };
  });
  toast(added ? `${pointsFor(a)} ${pointType(a)} XP added${growthNote(state!, a.cat)}` : "Already counted today. Nice to see you do it again.");
  return added;
}

/** Sets how many glasses were drunk today. The first one also completes "Refill your water". */
export function setWater(glasses: number) {
  const day = dayKey();
  const more = glasses > (state?.water[day] ?? 0);
  update((s) => ({ ...s, water: { ...s.water, [day]: Math.max(0, Math.min(20, glasses)) } }));
  if (more && !doneToday(state!, "hydrate")) complete("hydrate");
}

export function undoComplete(activityId: string) {
  const day = dayKey();
  const s0 = state!;
  const entry = s0.ledger.find((l) => l.id === `${day}:${activityId}`);
  const t = totals(s0);
  if (entry && t.earned - entry.points < t.spent) return toast("That XP is already spent on a reward, so this can't be undone.");
  update((s) => ({ ...s, ledger: s.ledger.filter((l) => l.id !== `${day}:${activityId}`), missions: { ...s.missions, [day]: (s.missions[day] ?? []).map((m) => (m.activityId === activityId ? { ...m, status: "todo" } : m)) } }));
  toast("Undone. The XP was taken back out.");
}

/* Missions */
export function ensureMissions(day: string) {
  if (state?.onboarded && !state.missions[day]) update((s) => (s.missions[day] ? s : { ...s, missions: { ...s.missions, [day]: buildMissions(s, day) } }));
}
/** Swaps everything not started or done for different suggestions. */
export const rebuildMissions = () =>
  update((s) => {
    const day = dayKey();
    const kept = (s.missions[day] ?? []).filter((m) => m.status === "done" || m.status === "active");
    const taken = new Set([...(s.missions[day] ?? []).map((m) => m.activityId), ...s.ledger.filter((l) => l.day === day).map((l) => l.activityId)]);
    const fresh = buildMissions(s, day, 24).filter((m) => !taken.has(m.activityId));
    return { ...s, missions: { ...s.missions, [day]: [...kept, ...fresh].slice(0, Math.max(s.settings.missionsPerDay, kept.length)) } };
  });
export const setMission = (activityId: string, status: Mission["status"]) =>
  update((s) => {
    const day = dayKey(), next = addDays(day, 1);
    const later = (s.postponed[next] ?? []).filter((x) => x !== activityId);
    return {
      ...s,
      postponed: { ...s.postponed, [next]: status === "postponed" ? [...later, activityId] : later },
      missions: { ...s.missions, [day]: (s.missions[day] ?? []).map((m) => (m.activityId === activityId ? { ...m, status } : m)) },
    };
  });
export function replaceMission(activityId: string) {
  update((s) => {
    const day = dayKey();
    const r = replacement(s, day, activityId);
    return r ? { ...s, missions: { ...s.missions, [day]: s.missions[day].map((m) => (m.activityId === activityId ? r : m)) } } : s;
  });
}
export function addMission(activityId: string) {
  const day = dayKey();
  if (state?.missions[day]?.some((m) => m.activityId === activityId)) return toast("That's already in today's missions.");
  update((s) => ({ ...s, missions: { ...s.missions, [day]: [...(s.missions[day] ?? []), { activityId, reason: "You added this", status: doneToday(s, activityId) ? "done" : "todo" }] } }));
  toast("Added to today's missions.");
}
export const setFeedback = (id: string, v: "up" | "down") =>
  update((s) => {
    const f = { ...s.feedback };
    if (f[id] === v) delete f[id];
    else f[id] = v;
    return { ...s, feedback: f };
  });

/* Everything else */
export const setProfile = (p: Partial<Profile>) => update((s) => ({ ...s, profile: { ...s.profile, ...p } }));
export const setSettings = (p: Partial<Settings>) => update((s) => ({ ...s, settings: { ...s.settings, ...p } }));
export function finishOnboarding(profile: Profile, sample: boolean) {
  update((s) => ({ ...s, profile, onboarded: true, ...(sample ? sampleHistory(dayKey()) : {}) }));
  ensureMissions(dayKey());
}
/** The setup answers, for the Windows app. Leaves out anything only this browser should hold, such as moods, the journal and history. */
export const setupText = ({ profile: { workStyle, focus, interests, minutes, workStart, workEnd, workDays, seated, indoorOnly }, settings: { missionsPerDay, reduceMotion, moodCheckins } }: AppState) =>
  JSON.stringify({ workStyle, focus, interests, minutes, workStart, workEnd, workDays, seated, indoorOnly, missionsPerDay, reduceMotion, moodCheckins });
/** Finishes setup with answers given on the website. Anything that doesn't look right keeps its default. */
export function adoptSetup(text: string) {
  let x: Record<string, unknown>;
  try { x = JSON.parse(text); } catch { return; }
  if (!x || typeof x !== "object") return;
  const { profile, settings } = emptyState();
  const list = <T,>(v: unknown, known: readonly T[]) => (Array.isArray(v) ? known.filter((k) => v.includes(k)) : []);
  const time = (v: unknown) => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : "");
  const focus = list(x.focus, CAT_KEYS), start = time(x.workStart), end = time(x.workEnd);
  if (!focus.length) return;
  const hours = start && end && start !== end;
  update((s) => ({ ...s, settings: { ...settings, missionsPerDay: [2, 3, 4, 5, 6, 7].find((n) => n === x.missionsPerDay) ?? settings.missionsPerDay, reduceMotion: x.reduceMotion === true, moodCheckins: x.moodCheckins !== false } }));
  finishOnboarding({
    ...profile, focus, interests: list(x.interests, INTERESTS), workStyle: (["Remote", "Hybrid", "On-site"] as const).find((v) => v === x.workStyle) ?? profile.workStyle,
    minutes: [5, 10, 15, 30].find((n) => n === x.minutes) ?? profile.minutes, seated: x.seated === true, indoorOnly: x.indoorOnly === true,
    ...(hours && { workStart: start, workEnd: end, workDays: list(x.workDays, [0, 1, 2, 3, 4, 5, 6]) }),
  }, false);
}
export const hasSample = (s: AppState) => s.ledger.some((l) => l.sample) || s.games.some((g) => g.sample) || s.moods.some((m) => m.sample);
export function clearSample(): boolean {
  const t = totals(state!);
  const real = state!.ledger.filter((l) => !l.sample).reduce((n, l) => n + l.points, 0);
  update((s) => ({
    ...s,
    ledger: s.ledger.filter((l) => !l.sample), games: s.games.filter((g) => !g.sample), moods: s.moods.filter((m) => !m.sample),
    redeemed: real < t.spent ? [] : s.redeemed,
  }));
  toast("Sample history removed.");
  return true;
}
export const saveGame = (r: Omit<GameResult, "id" | "day">) => update((s) => ({ ...s, games: [...s.games, { ...r, id: uid(), day: dayKey() }] }));
export const addNote = (kind: "journal" | "gratitude" | "nature", text: string) =>
  update((s) => ({ ...s, journal: [{ id: uid(), day: dayKey(), at: new Date().toISOString(), kind, text }, ...s.journal] }));
export const removeNote = (id: string) => update((s) => ({ ...s, journal: s.journal.filter((j) => j.id !== id) }));
export const toggleIn = (key: "roadmap" | "groups" | "challenges", id: string) =>
  update((s) => ({ ...s, [key]: s[key].includes(id) ? s[key].filter((x) => x !== id) : [...s[key], id] }));
export function redeem(rewardId: string, title: string, cost: number) {
  let ok = false;
  update((s) => {
    ok = totals(s).balance >= cost;
    return ok ? { ...s, redeemed: [...s.redeemed, { id: uid(), rewardId, title, cost, day: dayKey() }] } : s;
  });
  toast(ok ? `${title} is yours. Enjoy it.` : "Not enough XP for that yet.");
}
export const setBoard = (b: Partial<AppState["board"]>) => update((s) => ({ ...s, board: { ...s.board, ...b } }));
export const deleteEverything = () => update(() => emptyState());
