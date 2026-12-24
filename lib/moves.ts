/**
 * Movement library: how each physical activity is shown.
 * A person is a small skeleton. Each step lists key poses, and the player blends between them.
 *
 * Limb angles are in degrees on screen: 0 points down, 90 to the right, -90 to the left, 180 up.
 * In side view the person faces right. "n" limbs are nearer the viewer, "f" limbs are further away.
 */
export type View = "front" | "side" | "face";
export type XY = [number, number];
export interface Pose {
  /** Hip position across the screen, unless `foot` anchors the near foot instead. */
  hx: number;
  foot: number | null;
  /** Lean of the torso, and how much the back rounds (positive) or arches (negative). */
  torso: number;
  curl: number;
  /** Head: tilt, and turn from -1 to 1. */
  head: number;
  turn: number;
  /** Shoulder offset. */
  sx: number;
  sy: number;
  /** Upper-body rotation seen from the front, -1 to 1. */
  twist: number;
  an: XY; af: XY;
  ln: XY; lf: XY;
  /** Hand direction. null follows the forearm. */
  handN: number | null; handF: number | null;
  /** Hand targets. When set, the arm bends to reach them. */
  tn: XY | null; tf: XY | null;
  bendN: number; bendF: number;
  /** Front-view thigh length, shorter when seated because the knees point at you. */
  thigh: number;
  lift: number;
  eyes: number;
  breath: number;
}
export interface Frame { p: Partial<Pose>; move?: number; hold?: number; cue?: string }
export type Prop = "chair" | "stool" | "desk" | "wall" | "laptop" | "tap" | "window" | "windowbird" | "phoneN" | "phoneEar" | "glass" | "book" | "shelf" | "lamp" | "pen" | "farDesk";
export interface MoveStep {
  text: string;
  secs: number;
  view: View;
  base?: Partial<Pose>;
  frames?: Frame[];
  /** Continuous motion such as walking. Receives seconds. */
  loop?: (t: number) => Partial<Pose>;
  cue?: string;
  props?: Prop[];
  /** Where the stretch is usually felt. */
  feel?: { at: "neckL" | "neckR" | "shoulders" | "back" | "chest" | "thighN" | "thighF" | "calfN" | "calfF" | "forearmN" | "sideL" | "sideR" | "backThighN"; label: string };
  /** Camera: left, top, width. */
  cam?: [number, number, number];
  scroll?: number;
  /** Shows how full the glass is while pouring. */
  pour?: boolean;
  scene?: Move["scene"];
}
export interface Move { person: 0 | 1 | 2 | 3; scene: "sun" | "mist" | "leaf" | "clay" | "night" | "park"; steps: MoveStep[] }

export const REST: Pose = { hx: 175, foot: null, torso: 0, curl: 0, head: 0, turn: 0, sx: 0, sy: 0, twist: 0, an: [9, 5], af: [-9, -5], ln: [4, 2], lf: [-4, -2], handN: null, handF: null, tn: null, tf: null, bendN: 1, bendF: 1, thigh: 1, lift: 0, eyes: 1, breath: 0 };

const SIT_SIDE: Partial<Pose> = { hx: 150, ln: [88, 2], lf: [86, -4], an: [30, 72], af: [26, 68], torso: 0 };
const SIT_FRONT: Partial<Pose> = { thigh: 0.42, ln: [22, 0], lf: [-22, 0], an: [20, -22], af: [-20, 22] };
const STAND_SIDE: Partial<Pose> = { ln: [2, 0], lf: [-2, -2], an: [6, 14], af: [-2, 8] };
const HEAD_CAM: [number, number, number] = [80, 62, 190];

const walk = (speed: number, stride: number, elbow: number, extra: Partial<Pose> = {}) => (t: number): Partial<Pose> => {
  const w = t * speed * Math.PI * 2;
  const leg = (p: number): XY => {
    const th = stride * Math.sin(p) + 3;
    const knee = 6 + (stride * 1.5) * Math.max(0, Math.cos(p)) ** 1.3;
    return [th, th - knee];
  };
  const arm = (p: number): XY => { const a = stride * 0.95 * Math.sin(p); return [a, a + elbow]; };
  return { torso: 3 + speed * 2, ln: leg(w), lf: leg(w + Math.PI), an: arm(w + Math.PI), af: arm(w), ...extra };
};

export const MOVES: Record<string, Move> = {
  "desk-stretch": { person: 0, scene: "sun", steps: [
    { text: "Sit tall. Lift your shoulders as you breathe in, then let them drop.", secs: 24, view: "front", base: SIT_FRONT, cam: [65, 58, 220], props: ["chair"], feel: { at: "shoulders", label: "Tops of your shoulders" },
      frames: [{ p: { sy: -11, breath: 1 }, move: 2, hold: 0.8, cue: "Breathe in, lift" }, { p: { sy: 3, breath: 0 }, move: 2.2, hold: 1.2, cue: "Breathe out, drop" }] },
    { text: "Lower one ear toward your shoulder. Hold, then change sides.", secs: 40, view: "front", base: SIT_FRONT, cam: HEAD_CAM, props: ["chair"], feel: { at: "neckL", label: "Side of your neck" },
      frames: [{ p: { head: 27 }, move: 1.8, hold: 3, cue: "Tilt and hold" }, { p: { head: 0 }, move: 1.3, hold: 0.5, cue: "Back to the middle" }, { p: { head: -27 }, move: 1.8, hold: 3, cue: "Other side" }, { p: { head: 0 }, move: 1.3, hold: 0.5, cue: "Back to the middle" }] },
    { text: "Roll both shoulders backwards in slow circles, ten times.", secs: 30, view: "side", base: SIT_SIDE, cam: [70, 68, 195], props: ["chair"], feel: { at: "shoulders", label: "Shoulders and upper back" },
      loop: (t) => { const a = t * 2.1; return { sx: 9 * Math.cos(a), sy: 2 - 10 * Math.sin(a), torso: -1 }; }, cue: "Up, back and down" },
    { text: "Clasp your hands in front, push them away and round your upper back.", secs: 25, view: "side", base: { ...SIT_SIDE, bendF: 1 }, cam: [55, 62, 245], props: ["chair"], feel: { at: "back", label: "Between your shoulder blades" },
      frames: [{ p: { an: [55, 95], af: [55, 95], curl: 0, head: 0 }, move: 1.6, hold: 0.5, cue: "Clasp your hands" }, { p: { an: [82, 86], af: [80, 86], curl: 22, head: 26, torso: 4 }, move: 2, hold: 4, cue: "Push away and hold" }] },
  ] },
  "stand-reset": { person: 1, scene: "leaf", steps: [
    { text: "Stand up and shake out your arms and legs.", secs: 25, view: "front", cue: "Loose and easy",
      loop: (t) => { const a = Math.sin(t * 13), b = Math.sin(t * 1.6); const k = Math.max(0, b), j = Math.max(0, -b); return { an: [26 + 5 * a, 18 + 22 * a], af: [-26 + 5 * a, -18 + 22 * a], ln: [4 + k * (14 + 3 * a), 2 + k * 8 * a], lf: [-4 - j * (14 + 3 * a), -2 + j * 8 * a], torso: 2 * b, sy: a }; } },
    { text: "Rise onto your toes, then lower slowly. Ten times, holding your desk if you like.", secs: 40, view: "side", base: { ...STAND_SIDE, hx: 150, ln: [1, 0], lf: [-1, 0], tn: [205, 168], af: [4, 8], bendN: -1 }, props: ["desk"], feel: { at: "calfN", label: "Calves" },
      frames: [{ p: { lift: 15 }, move: 1, hold: 0.8, cue: "Rise up" }, { p: { lift: 0 }, move: 1.7, hold: 0.4, cue: "Lower slowly" }] },
    { text: "Walk to the furthest point in the room and back.", secs: 45, view: "side", loop: walk(0.8, 24, 16), scroll: 62, cue: "Easy pace", props: [] },
  ] },
  "seated-twist": { person: 2, scene: "mist", steps: [
    { text: "Sit tall and turn your upper body to one side. Hold, then turn the other way.", secs: 40, view: "front", base: { ...SIT_FRONT, bendF: -1 }, cam: [45, 50, 260], props: ["chair"], feel: { at: "back", label: "Middle of your back" },
      frames: [{ p: { twist: 1, turn: 1, tf: [203, 214], tn: [214, 192] }, move: 2, hold: 3, cue: "Turn and hold" }, { p: { twist: 0, turn: 0, tf: [148, 206], tn: [202, 206] }, move: 1.6, hold: 0.5, cue: "Back to the middle" }, { p: { twist: -1, turn: -1, tn: [147, 214], tf: [136, 192] }, move: 2, hold: 3, cue: "Other side" }, { p: { twist: 0, turn: 0, tf: [148, 206], tn: [202, 206] }, move: 1.6, hold: 0.5, cue: "Back to the middle" }] },
    { text: "Reach one arm up and over in a long curve. Change sides.", secs: 40, view: "front", base: SIT_FRONT, cam: [35, 12, 280], props: ["chair"], feel: { at: "sideL", label: "Along your side" },
      frames: [{ p: { torso: 17, head: 8, af: [-196, -222], an: [24, 14] }, move: 2, hold: 3, cue: "Reach over and hold" }, { p: { torso: 0, head: 0, af: [-20, 22], an: [20, -22] }, move: 2, hold: 0.4, cue: "Sit tall" }, { p: { torso: -17, head: -8, an: [196, 222], af: [-24, -14] }, move: 2, hold: 3, cue: "Other side" }, { p: { torso: 0, head: 0, an: [20, -22], af: [-20, 22] }, move: 2, hold: 0.4, cue: "Sit tall" }] },
    { text: "Clasp your hands behind you, draw your shoulders back and open your chest.", secs: 25, view: "side", base: { ...SIT_SIDE, hx: 160 }, cam: [40, 58, 245], props: ["stool"], feel: { at: "chest", label: "Across your chest" },
      frames: [{ p: { an: [-24, -30], af: [-20, -28], curl: 3 }, move: 1.6, hold: 0.6, cue: "Clasp behind you" }, { p: { an: [-52, -58], af: [-50, -56], curl: -8, head: -10, torso: -2, sx: -4 }, move: 2, hold: 3.5, cue: "Lift your chest, hold" }] },
  ] },
  "wrist-reset": { person: 3, scene: "clay", steps: [
    { text: "Stretch one arm out. Use the other hand to ease your fingers up, then down.", secs: 40, view: "side", base: { ...SIT_SIDE, hx: 125, an: [84, 88], bendF: -1 }, cam: [78, 92, 180], props: ["chair"], feel: { at: "forearmN", label: "Your forearm" },
      frames: [{ p: { handN: 172, tf: [189, 146] }, move: 1.6, hold: 3, cue: "Fingers up, hold" }, { p: { handN: 88, tf: [168, 190] }, move: 1, hold: 0.2, cue: "Relax" }, { p: { handN: 8, tf: [195, 180] }, move: 1.6, hold: 3, cue: "Fingers down, hold" }, { p: { handN: 88, tf: [168, 190] }, move: 1, hold: 0.2, cue: "Relax, then change arms" }] },
    { text: "Circle both wrists slowly, five times each way.", secs: 25, view: "front", base: SIT_FRONT, cam: [65, 58, 220], props: ["chair"], cue: "Slow circles",
      loop: (t) => { const a = t * 2.6; return { an: [26, 152], af: [-26, -152], handN: 165 + 42 * Math.sin(a), handF: -165 + 42 * Math.sin(a), sy: Math.cos(a) }; } },
    { text: "Let your arms hang and shake your hands loose.", secs: 15, view: "front", base: SIT_FRONT, cam: [50, 55, 250], props: ["chair"], cue: "Shake them out",
      loop: (t) => { const a = Math.sin(t * 15); return { an: [34 + 3 * a, 14 + 14 * a], af: [-34 + 3 * a, -14 + 14 * a], handN: 6 + 38 * a, handF: -6 + 38 * a }; } },
  ] },
  "leg-stretch": { person: 0, scene: "leaf", steps: [
    { text: "Hands on a wall, one foot back. Bend the front knee and press the back heel down. Change legs.", secs: 40, view: "side", base: { hx: 168, tn: [240, 134], tf: [240, 129], bendN: -1, bendF: -1 }, props: ["wall"], feel: { at: "calfF", label: "Back of your lower leg" },
      frames: [{ p: { ln: [28, 2], lf: [-26, -26], torso: 8, hx: 162 }, move: 1.6, hold: 0.8, cue: "Step back" }, { p: { ln: [44, -14], lf: [-36, -34], torso: 14, hx: 176 }, move: 2, hold: 4, cue: "Lean in and hold" }] },
    { text: "Hold the wall and bring one heel toward your seat. Knees together. Change legs.", secs: 40, view: "side", base: { ...STAND_SIDE, hx: 180, tf: [240, 126], bendF: 1, lf: [1, 0], torso: 2 }, props: ["wall"], feel: { at: "thighN", label: "Front of your thigh" },
      frames: [{ p: { ln: [3, -2], tn: [186, 172], bendN: 1 }, move: 1.4, hold: 0.5, cue: "Stand tall" }, { p: { ln: [-3, -148], tn: [153, 186], bendN: 1 }, move: 1.8, hold: 4, cue: "Heel up and hold" }] },
    { text: "One heel forward, toes up. Lean from your hips with a long back. Change legs.", secs: 40, view: "side", base: { ...STAND_SIDE, hx: 160 }, props: [], feel: { at: "backThighN", label: "Back of your thigh" },
      frames: [{ p: { ln: [28, 28], lf: [2, 0], torso: 0, an: [20, 40], af: [16, 36] }, move: 1.6, hold: 0.6, cue: "Heel forward" }, { p: { ln: [38, 38], lf: [32, -30], torso: 42, head: 6, an: [16, 30], af: [12, 26], hx: 148 }, move: 2, hold: 4, cue: "Lean forward and hold" }] },
  ] },
  "chair-strength": { person: 1, scene: "clay", steps: [
    { text: "Stand up from your chair and sit back down slowly, ten times.", secs: 45, view: "side", base: { foot: 200 }, props: ["chair"], feel: { at: "thighN", label: "Thighs and seat" },
      frames: [{ p: { ln: [88, 2], lf: [86, -3], torso: 2, an: [60, 80], af: [56, 78] }, move: 1.6, hold: 0.5, cue: "Sit slowly" }, { p: { ln: [82, -14], lf: [80, -17], torso: 34, head: -8, an: [80, 86], af: [76, 84] }, move: 0.9, hold: 0.1, cue: "Lean forward" }, { p: { ln: [2, 0], lf: [-1, -2], torso: 0, head: 0, an: [10, 20], af: [6, 16] }, move: 1.3, hold: 0.7, cue: "Stand tall" }, { p: { ln: [82, -14], lf: [80, -17], torso: 34, head: -8, an: [80, 86], af: [76, 84] }, move: 1.6, hold: 0.1, cue: "Hips back" }] },
    { text: "Push-ups against a wall. Keep your body in one straight line, ten times.", secs: 40, view: "side", base: { foot: 125, tn: [240, 132], tf: [240, 127], bendN: -1, bendF: -1 }, props: ["wall"], feel: { at: "chest", label: "Chest and arms" },
      frames: [{ p: { ln: [-17, -17], lf: [-19, -19], torso: 17 }, move: 1.3, hold: 0.4, cue: "Push away" }, { p: { ln: [-29, -29], lf: [-31, -31], torso: 29 }, move: 1.7, hold: 0.4, cue: "Lower toward the wall" }] },
    { text: "Sit and hold one leg straight out for ten seconds. Change legs.", secs: 45, view: "side", base: { ...SIT_SIDE, an: [6, 24], af: [2, 20] }, props: ["chair"], feel: { at: "thighN", label: "Front of your thigh" },
      frames: [{ p: { ln: [90, 86], lf: [86, -4] }, move: 1.4, hold: 3.5, cue: "Straighten and hold" }, { p: { ln: [88, 2], lf: [86, -4] }, move: 1.3, hold: 0.4, cue: "Lower" }, { p: { ln: [88, 2], lf: [90, 86] }, move: 1.4, hold: 3.5, cue: "Other leg" }, { p: { ln: [88, 2], lf: [86, -4] }, move: 1.3, hold: 0.4, cue: "Lower" }] },
    { text: "Rest for a minute. Go round once more if you feel good.", secs: 60, view: "front", props: [],
      frames: [{ p: { an: [48, -52], af: [-48, 52], sy: -4, breath: 1 }, move: 2.4, hold: 0.4, cue: "Breathe in" }, { p: { an: [46, -50], af: [-46, 50], sy: 1, breath: 0 }, move: 3, hold: 0.6, cue: "Breathe out" }] },
  ] },
  "walk-10": { person: 2, scene: "park", steps: [
    { text: "Start with two easy minutes to warm up.", secs: 120, view: "side", loop: walk(0.75, 22, 14), scroll: 55, cue: "Warm up" },
    { text: "Pick up the pace for six minutes. You should be able to talk, but not sing.", secs: 360, view: "side", loop: walk(1.15, 30, 72), scroll: 118, cue: "Brisk, arms swinging" },
    { text: "Slow right down for the last two.", secs: 120, view: "side", loop: walk(0.65, 20, 12), scroll: 45, cue: "Cool down" },
  ] },
  "walk-meeting": { person: 3, scene: "park", steps: [
    { text: "Choose a call with no screen sharing. Tell the other person you'll be walking.", secs: 60, view: "front", base: { tn: [203, 88], bendN: -1, handN: 190 }, scene: "clay", props: ["phoneEar"], cam: [35, 32, 280],
      frames: [{ p: { head: 5, af: [-30, -70], sy: 0 }, move: 1.1, hold: 0.5, cue: "Set it up" }, { p: { head: -2, af: [-18, -10], sy: 1 }, move: 1.1, hold: 0.9, cue: "Set it up" }] },
    { text: "Walk at a pace that lets you talk comfortably.", secs: 1080, view: "side", loop: walk(0.85, 24, 18, { tn: [186, 92], bendN: -1, handN: 200 }), scroll: 66, props: ["phoneEar"], cue: "Walk and talk" },
    { text: "Write down any actions as soon as you're back.", secs: 60, view: "side", scene: "clay", base: { ...SIT_SIDE, hx: 130, tf: [196, 170], bendN: -1, bendF: -1, torso: 8, head: 16 }, props: ["chair", "farDesk", "pen"], loop: (t) => ({ tn: [208 + 9 * Math.sin(t * 1.3), 168 + 1.8 * Math.sin(t * 11)] as XY }), cue: "Note it down" },
  ] },
  hydrate: { person: 1, scene: "mist", steps: [
    { text: "Get up and walk to the kitchen or tap.", secs: 20, view: "side", loop: walk(0.85, 24, 16), scroll: 66, cue: "Leave the chair" },
    { text: "Fill a glass or bottle.", secs: 15, view: "side", base: { ...STAND_SIDE, hx: 140, tn: [208, 146], af: [6, 14], bendN: -1, head: 12, torso: 4 }, props: ["tap", "glass"], pour: true, frames: [{ p: { sy: 0 }, move: 2, hold: 1, cue: "Fill it up" }, { p: { sy: -1 }, move: 2, hold: 1, cue: "Fill it up" }] },
    { text: "Drink some now and keep the rest within reach.", secs: 20, view: "side", base: { ...STAND_SIDE, hx: 165, af: [2, 8], bendN: -1 }, cam: [70, 28, 215], props: ["glass"],
      frames: [{ p: { tn: [212, 138], head: 0 }, move: 1.3, hold: 0.8, cue: "Pause" }, { p: { tn: [184, 102], head: -14, torso: -3 }, move: 1.3, hold: 1.8, cue: "Take a drink" }] },
  ] },
  "eye-rest": { person: 2, scene: "sun", steps: [
    { text: "Look at the furthest thing you can see for 20 seconds.", secs: 20, view: "side", base: { ...STAND_SIDE, hx: 110 }, props: ["window"], frames: [{ p: { sy: -1 }, move: 2, hold: 0.5, cue: "Look far away" }, { p: { sy: 1 }, move: 2, hold: 0.5, cue: "Let your eyes relax" }] },
    { text: "Blink slowly, ten times.", secs: 25, view: "face", cam: [105, 48, 140], frames: [{ p: { eyes: 0 }, move: 0.7, hold: 0.7, cue: "Close" }, { p: { eyes: 1 }, move: 0.7, hold: 0.9, cue: "Open" }] },
    { text: "Notice one detail out there you hadn't seen before.", secs: 15, view: "side", base: { ...STAND_SIDE, hx: 110 }, props: ["windowbird"], frames: [{ p: { head: -6 }, move: 2, hold: 1, cue: "What's new?" }, { p: { head: 2 }, move: 2, hold: 1, cue: "What's new?" }] },
  ] },
  "evening-routine": { person: 3, scene: "night", steps: [
    { text: "Pick a time for your last screen tonight, and close the laptop.", secs: 60, view: "side", base: { ...SIT_SIDE, hx: 130, bendN: -1, bendF: -1, head: 8 }, props: ["chair", "farDesk", "laptop", "lamp"], frames: [{ p: { tn: [222, 146], tf: [200, 170] }, move: 1.2, hold: 0.8, cue: "Last screen" }, { p: { tn: [224, 168], tf: [200, 170] }, move: 1.5, hold: 1.8, cue: "Close it" }] },
    { text: "Choose something to do after it: a book, a bath, music.", secs: 60, view: "side", base: { ...SIT_SIDE, hx: 150, tn: [196, 158], tf: [200, 154], bendN: -1, bendF: -1, head: 20, curl: 6 }, props: ["chair", "book", "lamp"], frames: [{ p: { sy: -1.5, breath: 1 }, move: 2.4, hold: 0.3, cue: "Unwind" }, { p: { sy: 1, breath: 0 }, move: 2.8, hold: 0.5, cue: "Unwind" }] },
    { text: "Put your charger somewhere other than the bedside.", secs: 60, view: "side", base: { ...STAND_SIDE, hx: 165, bendN: -1 }, props: ["shelf", "phoneN"], frames: [{ p: { tn: [205, 138] }, move: 1.2, hold: 0.6, cue: "Phone down" }, { p: { tn: [228, 134], torso: 5 }, move: 1.5, hold: 1.8, cue: "Leave it there" }] },
  ] },
};

export const hasMove = (id: string) => id in MOVES;

/* ---------- Maths ---------- */
const rad = (d: number) => (d * Math.PI) / 180;
export const dir = (a: number, l: number): XY => [Math.sin(rad(a)) * l, Math.cos(rad(a)) * l];
const plus = (a: XY, b: XY): XY => [a[0] + b[0], a[1] + b[1]];
const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
const mix = (a: unknown, b: unknown, k: number): unknown =>
  typeof a === "number" && typeof b === "number" ? a + (b - a) * k : Array.isArray(a) && Array.isArray(b) ? a.map((v, i) => mix(v, b[i], k)) : k < 0.5 ? a : b;
const blend = (a: Pose, b: Pose, k: number) => Object.fromEntries((Object.keys(a) as (keyof Pose)[]).map((key) => [key, mix(a[key], b[key], k)])) as unknown as Pose;

/** The pose, spoken cue and frame at a moment in a step. */
export function poseAt(step: MoveStep, t: number): { pose: Pose; cue: string } {
  const base = { ...REST, ...step.base };
  if (step.loop) return { pose: { ...base, ...step.loop(t) }, cue: step.cue ?? "" };
  const f = step.frames!;
  const len = (x: Frame) => (x.move ?? 1.5) + (x.hold ?? 0);
  let k = t % f.reduce((n, x) => n + len(x), 0);
  for (let i = 0; i < f.length; i++) {
    if (k < len(f[i])) {
      const from = { ...base, ...f[(i - 1 + f.length) % f.length].p }, to = { ...base, ...f[i].p };
      return { pose: blend(from, to, ease(Math.min(1, k / (f[i].move ?? 1.5)))), cue: f[i].cue ?? "" };
    }
    k -= len(f[i]);
  }
  return { pose: { ...base, ...f[0].p }, cue: f[0].cue ?? "" };
}
/** Moments that show the start and the main position, for people who don't want animation. */
export function stills(step: MoveStep): number[] {
  if (step.loop) return [0.15, 0.75];
  let t = 0;
  return step.frames!.map((x) => (t += (x.move ?? 1.5) + (x.hold ?? 0)) - 0.01).slice(0, 2);
}

export const FLOOR = 268;
const THIGH = 48, SHIN = 46, ANKLE = 7, TORSO = 64, UPPER = 35, FORE = 33;

/** Arm that reaches a target, bending the elbow whichever way `bend` says. */
function reach(s: XY, target: XY, bend: number): { elbow: XY; wrist: XY; fore: number } {
  const dx = target[0] - s[0], dy = target[1] - s[1];
  const d = Math.max(8, Math.min(UPPER + FORE - 0.5, Math.hypot(dx, dy)));
  const a = Math.atan2(dy, dx);
  const inner = Math.acos(Math.max(-1, Math.min(1, (UPPER ** 2 + d ** 2 - FORE ** 2) / (2 * UPPER * d))));
  const elbow: XY = [s[0] + Math.cos(a - bend * inner) * UPPER, s[1] + Math.sin(a - bend * inner) * UPPER];
  const wrist: XY = [s[0] + Math.cos(a) * d, s[1] + Math.sin(a) * d];
  return { elbow, wrist, fore: (Math.atan2(wrist[0] - elbow[0], wrist[1] - elbow[1]) * 180) / Math.PI };
}

export interface Limb { a: XY; b: XY; c: XY; end: number }
export interface Skeleton { hip: XY; neck: XY; mid: XY; up: number; head: XY; headAngle: number; armN: Limb; armF: Limb; legN: Limb; legF: Limb }

/** Turns a pose into joint positions. The lowest foot always rests on the floor. */
export function solve(p: Pose, view: View): Skeleton {
  const front = view !== "side";
  const th = THIGH * (front ? p.thigh : 1);
  const drop = (l: XY) => dir(l[0], th)[1] + dir(l[1], SHIN)[1];
  const hy = FLOOR - ANKLE - p.lift - Math.max(drop(p.ln), drop(p.lf));
  const reachX = dir(p.ln[0], th)[0] + dir(p.ln[1], SHIN)[0];
  const hip: XY = [p.foot === null ? p.hx : p.foot - reachX, hy];
  const up = p.torso;
  const spine: XY = [Math.sin(rad(up)) * TORSO, -Math.cos(rad(up)) * TORSO];
  const fwd: XY = [Math.cos(rad(up)), Math.sin(rad(up))];
  const neck = plus(plus(hip, spine), [fwd[0] * p.curl * 0.55, Math.abs(p.curl) * 0.22]);
  const mid: XY = [hip[0] + spine[0] / 2 - fwd[0] * p.curl * 0.75, hip[1] + spine[1] / 2 - fwd[1] * p.curl * 0.75];
  const headAngle = p.head + up * 0.75 + (front ? 0 : p.curl * 0.5);
  const base = plus(neck, [0, -3]);
  const head = plus(base, [Math.sin(rad(headAngle)) * 25, -Math.cos(rad(headAngle)) * 25]);
  const hs = front ? 10 : 2;
  const leg = (l: XY, side: number): Limb => {
    const a = plus(hip, [side * hs, 0]);
    const b = plus(a, dir(l[0], th)), c = plus(b, dir(l[1], SHIN));
    const off = Math.max(0, Math.min(1, (FLOOR - ANKLE - c[1] - 2) / 14));
    // On the floor the foot is flat. Off it, the foot follows the shin. Rising on toes points it down.
    const free = l[1] + 82;
    const end = p.lift ? 90 - p.lift * 2.6 : front ? 0 : 90 + (free - 90) * off;
    return { a, b, c, end };
  };
  const half = front ? 25 * (1 - Math.abs(p.twist) * 0.24) : 0;
  const shoulder = (side: number): XY => {
    const across: XY = [Math.cos(rad(up)) * half * side, Math.sin(rad(up)) * half * side];
    return plus(plus(neck, across), [p.sx + (front ? p.twist * 5 : 0), 9 + p.sy + (front ? side * p.twist * 2 : 0)]);
  };
  const arm = (side: number, a: XY, t: XY | null, bend: number, hand: number | null): Limb => {
    const s = shoulder(side);
    if (t) { const r = reach(s, t, bend); return { a: s, b: r.elbow, c: r.wrist, end: hand ?? r.fore }; }
    const b = plus(s, dir(a[0], UPPER)), c = plus(b, dir(a[1], FORE));
    return { a: s, b, c, end: hand ?? a[1] };
  };
  return { hip, neck, mid, up, head, headAngle, armN: arm(1, p.an, p.tn, p.bendN, p.handN), armF: arm(-1, p.af, p.tf, p.bendF, p.handF), legN: leg(p.ln, 1), legF: leg(p.lf, -1) };
}
