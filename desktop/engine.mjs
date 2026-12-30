/**
 * When to remind, and what to say. No Electron in here, so every rule can be tested with a made-up clock.
 * It is only ever told how long the keyboard and mouse have been still and whether the screen is locked.
 */
const MIN = 60_000;

/** Little to no input for this long still counts as being at the desk: long enough to read a page. */
const PRESENT_SECS = 60;
/** An unanswered popup steps aside after this much time in front of someone, then comes back. */
const UNANSWERED = 90_000;
const COMES_BACK = 5;
/** Breathing room between two popups. */
const GAP = 3 * MIN;
/** Someone who started and never said how it went is asked again after this. */
const FORGOTTEN = 20 * MIN;
/** From this many snoozes on, a half-minute version is offered instead. */
export const SHORT_FROM = 3;
export const SHORT_SECS = 30;
export const SNOOZES = [5, 10, 15];

/** The ids and titles match lib/activities.ts, so each one opens its animated guide on the site. */
export const MOVES = [
  { id: "stand-reset", title: "Two-minute stand and reset", mins: 2 },
  { id: "desk-stretch", title: "Neck and shoulder release", mins: 4, seated: true },
  { id: "leg-stretch", title: "Leg stretches by the wall", mins: 4 },
  { id: "seated-twist", title: "Loosen your back", mins: 3, seated: true },
  { id: "walk-10", title: "Ten-minute brisk walk", mins: 10 },
  { id: "wrist-reset", title: "Wrist and hand reset", mins: 2, seated: true },
];

export const DEFAULTS = {
  start: "09:00", end: "17:30", days: [1, 2, 3, 4, 5],
  moveEvery: 50, water: true, waterEvery: 90, glasses: 6, awayAfter: 5,
  seated: false, startup: true, ready: false,
};

const isTime = (v) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const number = (v, low, high, or) => (Number.isFinite(v) ? Math.min(high, Math.max(low, Math.round(v))) : or);
/** Makes anything read from disk or sent by the settings window safe to use. */
export function clean(c) {
  const x = c && typeof c === "object" ? c : {};
  const hours = isTime(x.start) && isTime(x.end) && x.start !== x.end;
  return {
    start: hours ? x.start : DEFAULTS.start,
    end: hours ? x.end : DEFAULTS.end,
    days: Array.isArray(x.days) ? [...new Set(x.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort() : DEFAULTS.days,
    moveEvery: number(x.moveEvery, 10, 240, DEFAULTS.moveEvery),
    water: typeof x.water === "boolean" ? x.water : DEFAULTS.water,
    waterEvery: number(x.waterEvery, 10, 240, DEFAULTS.waterEvery),
    glasses: number(x.glasses, 1, 20, DEFAULTS.glasses),
    awayAfter: DEFAULTS.awayAfter,
    seated: x.seated === true,
    startup: typeof x.startup === "boolean" ? x.startup : DEFAULTS.startup,
    ready: x.ready === true,
  };
}

const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const mins = (t) => +t.slice(0, 2) * 60 + +t.slice(3);

/** The day the current shift started on, or null outside working hours. A night shift belongs to the evening it began. */
export function shiftOf(now, cfg) {
  const d = new Date(now), at = d.getHours() * 60 + d.getMinutes(), start = mins(cfg.start), end = mins(cfg.end);
  if (start < end) return at >= start && at < end && cfg.days.includes(d.getDay()) ? dayKey(d) : null;
  if (at >= start) return cfg.days.includes(d.getDay()) ? dayKey(d) : null;
  if (at >= end) return null;
  const y = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12);
  return cfg.days.includes(y.getDay()) ? dayKey(y) : null;
}

/**
 * due: reminders still owed, by kind. Each stays until it is done, however often it is snoozed.
 * open: the one on screen. "ask" is the question, "doing" is after pressing start.
 */
export const fresh = (shift = null) => ({
  shift, last: 0, worked: 0, watered: 0, glasses: 0, breaks: 0, away: false, turn: 0, quiet: 0, paused: 0, due: {}, open: null,
});
/** What was saved last time, or a clean start if it can't be read. */
export function restore(raw) {
  const base = fresh();
  if (!raw || typeof raw !== "object" || typeof raw.due !== "object" || !raw.due) return base;
  for (const k of ["last", "worked", "watered", "glasses", "breaks", "turn", "quiet", "paused"]) if (!Number.isFinite(raw[k])) return base;
  // A popup that was open when the app closed is asked again.
  return { ...base, ...raw, open: null };
}

const owe = (s, kind, now, cfg, manual = false) => {
  const due = { at: now, snoozes: 0, manual };
  if (kind === "move") {
    const list = MOVES.filter((m) => !cfg.seated || m.seated);
    due.move = list[s.turn % list.length].id;
    s.turn++;
  }
  s.due[kind] = due;
};
const later = (s, kind, now, minutes) => {
  const d = s.due[kind];
  d.at = now + minutes * MIN;
  d.snoozes++;
  s.open = null;
  s.quiet = now + GAP;
};
const settle = (s, kind, now) => {
  delete s.due[kind];
  if (s.open?.kind === kind) s.open = null;
  s.quiet = now + GAP;
};

/** Moves the clock on. Call it every second or two. */
export function tick(old, { now, idle, locked }, cfg) {
  let s = structuredClone(old);
  const shift = shiftOf(now, cfg);
  if (shift !== s.shift) {
    // Only a reminder someone asked for by hand carries over into, or out of, working hours.
    const kept = Object.fromEntries(Object.entries(s.due).filter(([, d]) => d.manual));
    s = { ...fresh(shift), last: s.last, watered: now, turn: s.turn, paused: s.paused, due: kept, open: s.open && kept[s.open.kind] ? s.open : null };
  }
  const gap = s.last ? Math.max(0, now - s.last) : 0;
  s.last = now;

  // A computer that was asleep makes one long gap, which is time away too.
  const away = idle >= cfg.awayAfter * 60 || gap >= cfg.awayAfter * MIN;
  const present = !locked && idle < PRESENT_SECS;
  if (away) {
    s.worked = 0;
    if (!s.away && s.shift) s.breaks++;
    if (s.due.move) settle(s, "move", now);
  } else if (!locked && s.shift) s.worked += gap;
  s.away = away;

  if (s.shift) {
    if (!s.due.move && s.worked >= cfg.moveEvery * MIN) owe(s, "move", now, cfg);
    if (!s.due.water && cfg.water && s.glasses < cfg.glasses && now - s.watered >= cfg.waterEvery * MIN) owe(s, "water", now, cfg);
  }
  if (!cfg.water && s.due.water && !s.due.water.manual) settle(s, "water", now);

  const o = s.open;
  if (o?.stage === "ask") {
    if (now < s.paused) s.open = null;
    else {
      if (present) o.seen += gap;
      if (o.seen >= UNANSWERED) later(s, o.kind, now, COMES_BACK);
    }
  } else if (o?.stage === "doing" && now - o.since >= FORGOTTEN) later(s, o.kind, now, COMES_BACK);

  if (!s.open && present && now >= s.paused && now >= s.quiet) {
    const kind = ["move", "water"].find((k) => s.due[k] && now >= s.due[k].at);
    if (kind) s.open = { kind, stage: "ask", seen: 0, since: now };
  }
  return s;
}

/** Everything a button can do. Anything that doesn't fit the moment changes nothing. */
export function act(old, name, value, now, cfg) {
  const s = structuredClone(old), o = s.open;
  if (name === "start" && o?.kind === "move" && o.stage === "ask") {
    s.open = { ...o, stage: "doing", since: now, short: value === "short" || s.due.move.snoozes >= SHORT_FROM, offline: value === "short" && s.due.move.snoozes < SHORT_FROM };
  } else if (name === "done" && o) {
    if (o.kind === "water") return act(s, "glass", null, now, cfg);
    s.worked = 0;
    s.breaks++;
    settle(s, "move", now);
  } else if (name === "snooze" && o && SNOOZES.includes(value)) later(s, o.kind, now, value);
  else if (name === "glass") {
    s.glasses++;
    s.watered = now;
    settle(s, "water", now);
  } else if (name === "remind") {
    if (!s.due.move) owe(s, "move", now, cfg, true);
    s.due.move.at = now;
    s.paused = 0;
    s.open = { kind: "move", stage: "ask", seen: 0, since: now };
  } else if (name === "pause") {
    s.paused = now + value * MIN;
    s.open = null;
  } else if (name === "resume") s.paused = 0;
  return s;
}

/** What the popup shows, or null when there is nothing to show. */
export function view(s, cfg) {
  const o = s.open, d = o && s.due[o.kind];
  if (!d) return null;
  const short = o.stage === "doing" ? o.short : d.snoozes >= SHORT_FROM;
  const base = { key: `${o.kind}-${o.stage}-${o.since}`, kind: o.kind, stage: o.stage, short, secs: SHORT_SECS };
  if (o.kind === "water") return short
    ? { ...base, title: "Just a few sips?", text: "Whatever is within reach is fine.", yes: "I had some" }
    : { ...base, title: "Time for some water", text: `${s.glasses} of ${cfg.glasses} glasses so far today.`, yes: "I drank a glass" };
  const move = MOVES.find((m) => m.id === d.move) ?? MOVES[0];
  const easy = cfg.seated ? "Drop your shoulders, roll them back slowly and look at something far away." : "Stand up, roll your shoulders back slowly and look at something far away.";
  if (o.stage === "doing") return short
    ? { ...base, title: "Half a minute for you", text: o.offline ? `DeskBloom can't be reached right now, so here's a short one. ${easy}` : easy, yes: "Done" }
    : { ...base, title: "How did it go?", text: `${move.title} is open in DeskBloom. Tick it off there too, to get your XP.`, yes: "Done" };
  const been = Math.floor(s.worked / MIN);
  if (short) return { ...base, title: "Just 30 seconds?", text: easy, yes: "Start" };
  return { ...base, title: "Time to move a little", text: `${been >= 10 ? `You've been at it for ${been} minutes. ` : ""}${move.title}, about ${move.mins} minutes.`, yes: "Start", move: move.id };
}

/** One line for the tray icon. */
export function summary(s, cfg, now) {
  const water = cfg.water ? `, water ${s.glasses}/${cfg.glasses}` : "";
  if (now < s.paused) return `Paused until ${new Date(s.paused).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  if (!s.shift) return "Outside your work hours";
  return s.away ? `On a break${water}` : `${Math.floor(s.worked / MIN)} min since your last break${water}`;
}
