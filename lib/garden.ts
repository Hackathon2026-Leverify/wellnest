import { ACTIVITIES, getActivity } from "./activities";
import { addDays, parseDay } from "./dates";
import { rank } from "./recommend";
import { SIGNALS } from "./signals";
import type { Activity, AppState, GardenState, PlantId } from "./types";

/**
 * The rules of the garden. Growth is worked out from things the person already chose to log, so it can't be farmed:
 * - a plant grows by at most one step a day, however much was done;
 * - nothing ever shrinks because time passed, and no step has a deadline;
 * - session length, points, mood scores and sample "digital patterns" never change growth.
 */
export const emptyGarden = (): GardenState => ({
  name: "", light: "auto", bloom: "lavender", wildlife: true,
  watered: { focus: 0, recovery: 0, balance: 0, awareness: 0, connection: 0 },
  found: {}, decor: {}, moments: [], sessions: [], session: null, restDays: [], sessionMins: 50,
});

export const STAGES = ["Seed", "Sprout", "Bloom", "Flourish", "Sanctuary"] as const;
/** Days of care each stage starts at, for one plant and for the garden as a whole. */
export const PLANT_STEPS = [0, 1, 3, 7, 14];
export const GARDEN_STEPS = [0, 2, 10, 28, 55];
const stageAt = (n: number, steps: number[]) => steps.reduce((s, min, i) => (n >= min ? i : s), 0);

export interface Plant { id: PlantId; name: string; dimension: string; about: string; fedBy: string; water: string; whispers: string[] }
export const PLANTS: Plant[] = [
  { id: "focus", name: "Focus Tree", dimension: "Attention and depth", about: "Grows when you give your mind one thing at a time, for learning or for play.", fedBy: "Brain Gym, Personal Development, or a focus session of any length over ten minutes.", water: "Water the tree",
    whispers: ["What deserves your full attention today, and what can wait?", "Deep focus needs an ending. When will you stop?", "One thing at a time is enough."] },
  { id: "recovery", name: "Recovery Flowers", dimension: "Rest and recharge", about: "Open when you move, breathe, stretch or step outside.", fedBy: "Movement, breathing, grounding and time in nature.", water: "Water the flowers",
    whispers: ["Rest is part of the work, not a reward for it.", "What helps you feel a little lighter afterwards?", "Two minutes away still counts as away."] },
  { id: "balance", name: "Balance Pond", dimension: "Work and rest rhythm", about: "Clears when work has edges: pauses, screen-free time and days off.", fedBy: "Screen habits, hydration, a break after a session, or a rest day.", water: "Refresh the pond",
    whispers: ["What marks the end of your working day?", "Still water is not wasted water.", "A day off needs no reason."] },
  { id: "awareness", name: "Awareness Plant", dimension: "Noticing yourself", about: "Unfolds when you pause and notice, in your own words or in silence.", fedBy: "Journaling, gratitude, mindfulness, or a Garden Moment.", water: "Water the plant",
    whispers: ["What have you noticed today that you nearly missed?", "You are the only one who can say how you feel.", "Naming something is often enough."] },
  { id: "connection", name: "Connection Vines", dimension: "People and belonging", about: "Climb when you reach out to someone, about anything but work.", fedBy: "A thank-you, a chat, a call or a shared meal.", water: "Water the vines",
    whispers: ["Who would be glad to hear from you?", "Small talk is where most friendships start.", "Asking for help is a way of trusting someone."] },
];
export const getPlant = (id: PlantId) => PLANTS.find((p) => p.id === id)!;

const AWARE = ["journal", "gratitude", "name-it", "body-scan", "tree-friend", "bird-listen", "sky-watch", "season-photo"];
const BALANCE = ["hydrate", "evening-routine", "one-thing", "eye-rest"];
/** Which plant a logged activity cares for. */
export function plantOf(a: Activity): PlantId {
  if (AWARE.includes(a.id)) return "awareness";
  if (a.cat === "digital" || BALANCE.includes(a.id)) return "balance";
  if (a.cat === "brain" || a.cat === "development") return "focus";
  if (a.cat === "connection") return "connection";
  return "recovery";
}

/** The different days each plant was cared for. A set of days, so doing more in one day adds nothing. */
export function careDays(s: AppState): Record<PlantId, Set<string>> {
  const d: Record<PlantId, Set<string>> = { focus: new Set(), recovery: new Set(), balance: new Set(), awareness: new Set(), connection: new Set() };
  for (const l of s.ledger) {
    const a = getActivity(l.activityId);
    if (a) d[plantOf(a)].add(l.day);
  }
  for (const x of s.garden.sessions) {
    if (x.mins >= 10) d.focus.add(x.day);
    if (x.rested) d.balance.add(x.day);
  }
  for (const x of s.garden.restDays) d.balance.add(x);
  for (const m of s.garden.moments) d[getMoment(m.momentId)?.plant ?? "awareness"].add(m.day);
  return d;
}

export interface PlantView { id: PlantId; days: number; shown: number; waiting: number; stage: number; next: number | null }
export interface GardenView { plants: Record<PlantId, PlantView>; stage: number; total: number; next: number | null; waiting: number }
/** `shown` is what has been watered in. New care waits, for as long as it takes, until the person waters the plant. */
export function viewGarden(s: AppState): GardenView {
  const care = careDays(s);
  let total = 0, waiting = 0;
  const plants = {} as GardenView["plants"];
  for (const { id } of PLANTS) {
    const days = care[id].size;
    const shown = Math.min(days, s.garden.watered[id] ?? 0);
    const stage = stageAt(shown, PLANT_STEPS);
    plants[id] = { id, days, shown, waiting: days - shown, stage, next: PLANT_STEPS[stage + 1] ? PLANT_STEPS[stage + 1] - shown : null };
    total += Math.min(shown, PLANT_STEPS[4]);
    waiting += days - shown;
  }
  const stage = stageAt(total, GARDEN_STEPS);
  return { plants, stage, total, next: GARDEN_STEPS[stage + 1] ? GARDEN_STEPS[stage + 1] - total : null, waiting };
}

/* Discoveries: small finds that appear in the scene and wait there to be clicked. */
export interface Discovery { id: string; name: string; plant: PlantId; how: string; note: string; x: number; y: number; look: "flower" | "creature" | "light"; hue: string; ready: (s: AppState, v: GardenView) => boolean }
const reflected = (s: AppState) => s.journal.length > 0 || s.garden.moments.some((m) => getMoment(m.momentId)?.kind === "reflect") || s.ledger.some((l) => ["journal", "gratitude", "name-it"].includes(l.activityId));
const grown = (id: PlantId, stage: number) => (_: AppState, v: GardenView) => v.plants[id].stage >= stage;
export const DISCOVERIES: Discovery[] = [
  { id: "acorn", name: "Fallen acorn", plant: "focus", how: "Grow the Focus Tree to Sprout", note: "An oak can take decades to grow its first acorns. Slow is a normal speed.", x: 335, y: 700, look: "light", hue: "#e8c98f", ready: grown("focus", 1) },
  { id: "owl", name: "Tawny owl", plant: "focus", how: "Grow the Focus Tree to Flourish", note: "Owls can't move their eyes much, so they turn their whole head to look at one thing.", x: 402, y: 330, look: "creature", hue: "#d9c4a0", ready: grown("focus", 3) },
  { id: "snowdrop", name: "Snowdrop", plant: "recovery", how: "Grow the Recovery Flowers to Sprout", note: "Snowdrops rest underground for most of the year, then flower in the cold.", x: 1010, y: 800, look: "flower", hue: "#f5f1e6", ready: grown("recovery", 1) },
  { id: "bumblebee", name: "Resting bumblebee", plant: "recovery", how: "Grow the Recovery Flowers to Flourish", note: "Bumblebees sometimes stop to rest on a flower before flying on.", x: 1215, y: 668, look: "creature", hue: "#f0cf7a", ready: grown("recovery", 3) },
  { id: "waterlily", name: "Water lily", plant: "balance", how: "Grow the Balance Pond to Bloom", note: "Many water lilies open in the day and close again at night.", x: 705, y: 742, look: "flower", hue: "#e9d8f5", ready: grown("balance", 2) },
  { id: "dragonfly", name: "Dragonfly", plant: "balance", how: "Finish a session with a break, or take a rest day", note: "A dragonfly spends most of its life underwater before it ever flies.", x: 940, y: 640, look: "creature", hue: "#8fe0d2", ready: (s) => s.garden.restDays.length > 0 || s.garden.sessions.some((x) => x.rested) },
  { id: "primrose", name: "Evening primrose", plant: "awareness", how: "Complete any reflection, in words or in your head", note: "Its flowers open around dusk, when most others are closing.", x: 1300, y: 640, look: "flower", hue: "#f3e6a0", ready: reflected },
  { id: "moth", name: "Pale moth", plant: "awareness", how: "Grow the Awareness Plant to Flourish", note: "Many moths find flowers by scent, long after the light has gone.", x: 1165, y: 430, look: "creature", hue: "#e6dcf7", ready: grown("awareness", 3) },
  { id: "sweetpea", name: "Sweet pea", plant: "connection", how: "Grow the Connection Vines to Sprout", note: "Sweet peas climb by curling fine tendrils around whatever is near.", x: 655, y: 560, look: "flower", hue: "#efb8d3", ready: grown("connection", 1) },
  { id: "wren", name: "Wren", plant: "connection", how: "Grow the Connection Vines to Flourish", note: "On cold nights, wrens may crowd into one small space to keep warm.", x: 800, y: 268, look: "creature", hue: "#d8b594", ready: grown("connection", 3) },
  { id: "firefly", name: "First firefly", plant: "awareness", how: "Enjoy your first Garden Moment", note: "Fireflies make light with almost no wasted heat.", x: 565, y: 640, look: "light", hue: "#e9f59a", ready: (s) => s.garden.moments.length > 0 },
  { id: "moonstone", name: "Moonlit stone", plant: "balance", how: "Try something for all five plants, in any order", note: "Every part of this garden has been cared for at least once.", x: 1095, y: 645, look: "light", hue: "#cfe3f5", ready: (_, v) => PLANTS.every((p) => v.plants[p.id].shown > 0) },
];
/** Only finds that are still earned count, so removing sample history or undoing an activity stays honest. */
export const foundIds = (s: AppState, v: GardenView) => DISCOVERIES.filter((d) => s.garden.found[d.id] && d.ready(s, v)).map((d) => d.id);
export const waitingFinds = (s: AppState, v: GardenView) => DISCOVERIES.filter((d) => !s.garden.found[d.id] && d.ready(s, v));

/* Decorations */
export interface Decoration { id: string; name: string; how: string; ready: (found: number, v: GardenView) => boolean }
const finds = (n: number) => (found: number) => found >= n;
export const DECORATIONS: Decoration[] = [
  { id: "bench", name: "Wooden bench", how: "Yours from the start", ready: () => true },
  { id: "lantern", name: "Paper lantern", how: "Yours from the start", ready: () => true },
  { id: "stones", name: "Balanced stones", how: "Make 1 discovery", ready: finds(1) },
  { id: "birdbath", name: "Bird bath", how: "Make 2 discoveries", ready: finds(2) },
  { id: "chimes", name: "Wind chimes", how: "Make 4 discoveries", ready: finds(4) },
  { id: "beehive", name: "Beehive", how: "Make 6 discoveries", ready: finds(6) },
  { id: "fountain", name: "Stone fountain", how: "Reach the Flourish garden stage", ready: (_, v) => v.stage >= 3 },
  { id: "glasshouse", name: "Little glasshouse", how: "Reach the Sanctuary garden stage", ready: (_, v) => v.stage >= 4 },
];
export const SPOTS = [
  { id: "path", name: "By the path", x: 245, y: 742, k: 1.05 },
  { id: "tree", name: "Under the tree", x: 590, y: 640, k: 0.82 },
  { id: "pond", name: "Beside the pond", x: 1010, y: 618, k: 0.8 },
  { id: "meadow", name: "In the meadow", x: 1385, y: 735, k: 1.1 },
  { id: "shore", name: "Near the water's edge", x: 555, y: 822, k: 1.15 },
];
export const LIGHTS = [{ value: "auto", label: "Follow my day" }, { value: "dawn", label: "Dawn" }, { value: "day", label: "Day" }, { value: "dusk", label: "Dusk" }, { value: "night", label: "Moonlight" }] as const;
export const BLOOMS = [{ value: "lavender", label: "Lavender" }, { value: "ivory", label: "Ivory" }, { value: "rose", label: "Rose" }, { value: "sky", label: "Sky blue" }] as const;
export const lightNow = (pick: GardenState["light"], hour = new Date().getHours()) =>
  pick !== "auto" ? pick : hour < 5 || hour >= 21 ? "night" : hour < 9 ? "dawn" : hour < 17 ? "day" : "dusk";

/* Garden Moment: one small optional thing a day. */
export interface Moment { id: string; kind: "reflect" | "breathe" | "look"; plant: PlantId; title: string; text: string }
export const MOMENTS: Moment[] = [
  { id: "m-light", kind: "look", plant: "recovery", title: "Find the light", text: "Look up from the screen and find where the light is coming from. Rest your eyes there." },
  { id: "m-good", kind: "reflect", plant: "awareness", title: "Something that went fine", text: "What went a little better than you expected lately?" },
  { id: "m-ripple", kind: "breathe", plant: "balance", title: "Breathe with the pond", text: "Let your breath follow the ripple. In as it widens, out as it settles." },
  { id: "m-person", kind: "reflect", plant: "connection", title: "Someone in mind", text: "Who made something easier for you recently, even in a small way?" },
  { id: "m-far", kind: "look", plant: "recovery", title: "The furthest thing", text: "Look at the furthest thing you can see. Notice one detail you hadn't before." },
  { id: "m-enough", kind: "reflect", plant: "balance", title: "Enough for today", text: "What would be enough for today?" },
  { id: "m-breath", kind: "breathe", plant: "recovery", title: "Four slow breaths", text: "Nothing to achieve here. Four breaths, at whatever pace is comfortable." },
  { id: "m-one", kind: "reflect", plant: "focus", title: "One clear thing", text: "If you could give your full attention to one thing, what would it be?" },
  { id: "m-listen", kind: "look", plant: "awareness", title: "Three sounds", text: "Stay still and listen for three different sounds. The quietest one counts most." },
];
export const getMoment = (id: string) => MOMENTS.find((m) => m.id === id);
/** The same suggestion all day. `skip` offers another. */
export const momentFor = (day: string, skip = 0) => MOMENTS[(Math.floor(parseDay(day).getTime() / 86400000) + skip) % MOMENTS.length];

/** Activities to offer for a plant: the app's own ranking, minus anything already done today. */
export const ideasFor = (s: AppState, id: PlantId, day: string, n = 3) => {
  const done = new Set(s.ledger.filter((l) => l.day === day).map((l) => l.activityId));
  return rank(s, day).filter((p) => plantOf(p.activity) === id && !done.has(p.activity.id)).slice(0, n).map((p) => p.activity);
};

/* Insights: what was logged, ordinary explanations, and something optional. Never a claim about how someone feels. */
export interface Insight { id: string; saw: string; maybe: string; tryId?: string; tryText?: string; sample?: boolean }
export function insights(s: AppState, today: string): Insight[] {
  const from = addDays(today, -13);
  const care = careDays(s);
  const recent = PLANTS.map((p) => ({ p, n: [...care[p.id]].filter((d) => d >= from && d <= today).length })).sort((a, b) => b.n - a.n);
  const rows = s.ledger.filter((l) => l.day >= from && l.day <= today);
  const sample = rows.some((l) => l.sample);
  const out: Insight[] = [];
  const top = recent[0], quiet = recent[recent.length - 1];
  if (top.n >= 2) out.push({ id: "most", saw: `${top.p.name} had care on ${top.n} of the last 14 days, more than any other plant.`, maybe: "It may be what fits your days best right now, or simply what you remembered to log.", sample });
  if (top.n >= 2 && quiet.n === 0) {
    const idea = ideasFor(s, quiet.p.id, today, 1)[0];
    out.push({ id: "quiet", saw: `Nothing logged for the ${quiet.p.name} in two weeks.`, maybe: "You may be doing plenty that isn't logged here. The plant is exactly as you left it.", tryId: idea?.id, tryText: idea && `If you're curious: ${idea.title.toLowerCase()}, ${idea.mins} min`, sample });
  }
  const ss = s.garden.sessions.filter((x) => x.day >= from);
  if (ss.length >= 2) {
    const rested = ss.filter((x) => x.rested).length;
    out.push({ id: "sessions", saw: `You ended ${rested} of your last ${ss.length} timed sessions with a break.`, maybe: "Some work has natural pauses and some doesn't. Only you know which breaks actually helped." });
  }
  const active = new Set(rows.map((l) => l.day)).size;
  if (rows.length >= 4 && active <= 11) out.push({ id: "off", saw: `${14 - active} of the last 14 days had nothing logged.`, maybe: "Time away from this app is a good sign as often as not. Nothing in the garden faded.", sample });
  if (s.settings.digitalInsights) {
    const sig = SIGNALS[0];
    const a = getActivity(sig.activityId)!;
    out.push({ id: "signal", saw: sig.observed, maybe: `It could be: ${sig.readings.map((r) => r.toLowerCase()).join(", or ")}.`, tryId: a.id, tryText: `If it's useful: ${a.title.toLowerCase()}, ${a.mins} min`, sample: true });
  }
  return out;
}

/** Suggestions for a break once a session has run long. Short, and possible indoors or seated when that's the person's setting. */
export const breakIdea = (s: AppState, day: string) => {
  const short = rank(s, day).map((p) => p.activity).filter((a) => a.mins <= 5 && !a.href && ["recovery", "balance"].includes(plantOf(a)) && !["evening-routine", "notification-trim"].includes(a.id));
  return short[0] ?? ACTIVITIES.find((a) => a.id === "eye-rest")!;
};
