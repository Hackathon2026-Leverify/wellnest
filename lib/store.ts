"use client";
import { useSyncExternalStore } from "react";
import { getActivity, pointType, pointsFor } from "./activities";
import { addDays, dayKey } from "./dates";
import { sampleHistory } from "./demo";
import { DECORATIONS, emptyGarden, foundIds, viewGarden } from "./garden";
import { buildMissions, replacement } from "./recommend";
import type { AppState, GameResult, GardenState, Mission, PlantId, Profile, Settings } from "./types";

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
  profile: { name: "", workStyle: "Remote", focus: [], interests: [], careerGoal: "", minutes: 15, workStart: "09:00", workEnd: "17:30", seated: false, indoorOnly: false },
  settings: { missionsPerDay: 5, hydrationTarget: 6, moodCheckins: true, digitalInsights: true, reduceMotion: false, socialMatching: false },
  ledger: [], missions: {}, postponed: {}, games: [], moods: [], journal: [], goals: [], roadmap: [], humanFirst: [],
  redeemed: [], feedback: {}, water: {}, groups: [], challenges: [],
  garden: emptyGarden(),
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
    return { ...base, ...s, profile: { ...base.profile, ...s.profile }, settings: { ...base.settings, ...s.settings }, garden: { ...base.garden, ...s.garden, watered: { ...base.garden.watered, ...s.garden?.watered } } };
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
  toast(added ? `${pointsFor(a)} ${pointType(a)} points added` : "Already counted today. Nice to see you do it again.");
  return added;
}

/** After something is taken out of the record, so that growth earned later still waits to be watered. */
const settle = (s: AppState): AppState => {
  const v = viewGarden(s);
  return { ...s, garden: { ...s.garden, watered: Object.fromEntries(Object.values(v.plants).map((p) => [p.id, p.shown])) as Record<PlantId, number> } };
};

export function undoComplete(activityId: string) {
  const day = dayKey();
  const s0 = state!;
  const entry = s0.ledger.find((l) => l.id === `${day}:${activityId}`);
  const t = totals(s0);
  if (entry && t.earned - entry.points < t.spent) return toast("Those points are already spent on a reward, so this can't be undone.");
  update((s) => settle({ ...s, ledger: s.ledger.filter((l) => l.id !== `${day}:${activityId}`), missions: { ...s.missions, [day]: (s.missions[day] ?? []).map((m) => (m.activityId === activityId ? { ...m, status: "todo" } : m)) } }));
  toast("Undone. The points were taken back out.");
}

/* Missions */
export function ensureMissions(day: string) {
  if (state?.onboarded && !state.missions[day]) update((s) => (s.missions[day] ? s : { ...s, missions: { ...s.missions, [day]: buildMissions(s, day) } }));
}
export const rebuildMissions = () =>
  update((s) => {
    const day = dayKey();
    const kept = (s.missions[day] ?? []).filter((m) => m.status === "done" || m.status === "active");
    const taken = new Set([...kept.map((m) => m.activityId), ...s.ledger.filter((l) => l.day === day).map((l) => l.activityId)]);
    const fresh = buildMissions({ ...s, settings: { ...s.settings, missionsPerDay: 12 } }, day).filter((m) => !taken.has(m.activityId));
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
export const hasSample = (s: AppState) => s.ledger.some((l) => l.sample) || s.games.some((g) => g.sample) || s.moods.some((m) => m.sample);
export function clearSample(): boolean {
  const t = totals(state!);
  const real = state!.ledger.filter((l) => !l.sample).reduce((n, l) => n + l.points, 0);
  update((s) => settle({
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
  toast(ok ? `${title} is yours. Enjoy it.` : "Not enough points for that yet.");
}

/* Garden. None of this earns points. */
export const setGarden = (p: Partial<GardenState>) => update((s) => ({ ...s, garden: { ...s.garden, ...p } }));
/** Waters in all the care that has been waiting for these plants. */
export const waterPlants = (ids: PlantId[]) =>
  update((s) => {
    const v = viewGarden(s);
    const watered = { ...s.garden.watered };
    for (const id of ids) watered[id] = v.plants[id].days;
    return { ...s, garden: { ...s.garden, watered } };
  });
export const discover = (id: string) => update((s) => (s.garden.found[id] ? s : { ...s, garden: { ...s.garden, found: { ...s.garden.found, [id]: dayKey() } } }));
/** Puts a decoration in a spot, moving it if it was somewhere else. Null clears the spot. */
export const placeDecoration = (spot: string, id: string | null) =>
  update((s) => {
    const v = viewGarden(s);
    if (id && !DECORATIONS.find((d) => d.id === id)?.ready(foundIds(s, v).length, v)) return s;
    const decor = Object.fromEntries(Object.entries(s.garden.decor).filter(([k, d]) => k !== spot && d !== id));
    return { ...s, garden: { ...s.garden, decor: id ? { ...decor, [spot]: id } : decor } };
  });
export const finishMoment = (momentId: string, note = "") => {
  update((s) => (s.garden.moments.some((m) => m.day === dayKey()) ? s : { ...s, garden: { ...s.garden, moments: [...s.garden.moments, { day: dayKey(), momentId }] } }));
  if (note.trim()) addNote("journal", note.trim());
};
export const toggleRestDay = () =>
  update((s) => {
    const day = dayKey(), on = s.garden.restDays.includes(day);
    return settle({ ...s, garden: { ...s.garden, session: on ? s.garden.session : null, restDays: on ? s.garden.restDays.filter((d) => d !== day) : [...s.garden.restDays, day] } });
  });
export const startSession = () => update((s) => ({ ...s, garden: { ...s.garden, session: { start: Date.now(), remindAt: Date.now() + s.garden.sessionMins * 60_000 } } }));
export const snoozeSession = (mins: number) => update((s) => (s.garden.session ? { ...s, garden: { ...s.garden, session: { ...s.garden.session, remindAt: Date.now() + mins * 60_000 } } } : s));
/** Length is kept only so the person can see it. Four hours is the cap, because a timer left on overnight says nothing. */
export const endSession = (rested: boolean) =>
  update((s) => {
    const x = s.garden.session;
    if (!x) return s;
    const mins = Math.min(240, Math.max(0, Math.round((Date.now() - x.start) / 60_000)));
    const sessions = mins < 1 ? s.garden.sessions : [...s.garden.sessions, { id: uid(), day: dayKey(), mins, rested }].slice(-400);
    return { ...s, garden: { ...s.garden, session: null, sessions } };
  });
export const deleteEverything = () => update(() => emptyState());
