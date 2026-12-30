import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { act, clean, DEFAULTS, FOCUSES, fresh, MOVES, restore, shiftFrom, shiftOf, tick, view } from "./engine.mjs";

const cfg = clean({ ...DEFAULTS });
const at = (h, m = 0, day = 29) => new Date(2026, 11, day, h, m).getTime(); // 29 December 2026 is a Tuesday.

/** Runs the clock in 5-second steps, as if someone were typing unless told otherwise. */
function person(c = cfg, now = at(9)) {
  const p = {
    now, s: fresh(),
    run(minutes, { idle = false, locked = false, until } = {}) {
      const end = p.now + minutes * 60_000;
      let still = 0;
      while (p.now < end) {
        p.now += 5000;
        still = idle ? still + 5 : 0;
        p.s = tick(p.s, { now: p.now, idle: still, locked }, c);
        if (until?.(p.s)) return true;
      }
      return false;
    },
    do(name, value) { p.s = act(p.s, name, value, p.now, c); },
    open: () => p.s.open?.kind ?? null,
  };
  return p;
}
const onlyMoves = clean({ ...DEFAULTS, water: false, focus: false });
const minutesUntil = (p, max = 60) => { const from = p.now; assert.ok(p.run(max, { until: (s) => s.open }), "no popup came"); return Math.round((p.now - from) / 60_000); };

test("shift: day, days off and nights", () => {
  assert.equal(shiftOf(at(8, 59), cfg), null);
  assert.equal(shiftOf(at(9), cfg), "2026-12-29");
  assert.equal(shiftOf(at(17, 30), cfg), null);
  assert.equal(shiftOf(at(12, 0, 27), cfg), null, "Sunday");
  const night = clean({ ...DEFAULTS, start: "22:00", end: "06:00", days: [5] }); // Fridays; the 25th is one.
  assert.equal(shiftOf(at(23, 0, 25), night), "2026-12-25");
  assert.equal(shiftOf(at(5, 59, 26), night), "2026-12-25", "still Friday's shift");
  assert.equal(shiftOf(at(6, 0, 26), night), null);
  assert.equal(shiftOf(at(23, 0, 26), night), null);
  assert.equal(shiftOf(at(5, 0, 25), night), null, "Thursday was off");
});

test("a move is due after 50 minutes of work, and not before", () => {
  const p = person();
  p.run(49.9);
  assert.equal(p.open(), null);
  p.run(0.5);
  assert.equal(p.open(), "move");
});

test("five minutes away is a break and starts the count again", () => {
  const p = person();
  p.run(45);
  p.run(6, { idle: true });
  assert.equal(p.s.worked, 0);
  assert.equal(p.s.breaks, 1);
  p.run(45);
  assert.equal(p.open(), null);
});

test("sleep counts as a break", () => {
  const p = person();
  p.run(45);
  p.now += 40 * 60_000;
  p.run(10);
  assert.equal(p.open(), null);
  assert.equal(p.s.breaks, 1);
});

test("reading without input still counts as work", () => {
  const p = person(onlyMoves);
  for (let i = 0; i < 13; i++) { p.run(3.9, { idle: true }); p.run(0.1); }
  assert.equal(p.open(), "move");
});

test("snoozed reminders keep coming back until done, and get shorter", () => {
  const p = person(onlyMoves);
  p.run(50.1);
  for (const [i, m] of [5, 10, 15, 10, 5].entries()) {
    assert.equal(view(p.s, onlyMoves).short, i >= 3);
    p.do("snooze", m);
    assert.equal(p.open(), null);
    assert.equal(minutesUntil(p), m);
  }
  p.do("start");
  assert.equal(view(p.s, onlyMoves).stage, "doing");
  p.do("done");
  assert.equal(p.open(), null);
  assert.equal(minutesUntil(p), 50);
  assert.equal(view(p.s, onlyMoves).short, false);
});

test("an ignored popup steps aside and returns, but waits for someone who isn't there", () => {
  const p = person(onlyMoves);
  p.run(50.1);
  p.run(1.6);
  assert.equal(p.open(), null);
  assert.equal(minutesUntil(p), 5);
  p.run(4, { idle: true });
  assert.equal(p.open(), "move", "still there after four minutes away");
  p.run(2, { idle: true });
});

test("walking off settles a move that is on screen", () => {
  const p = person(onlyMoves);
  p.run(50.1);
  p.do("start");
  p.run(6, { idle: true });
  assert.equal(p.open(), null);
  assert.equal(p.s.breaks, 1);
  assert.equal(minutesUntil(p), 50);
});

test("nothing pops up on a locked screen", () => {
  const p = person(onlyMoves);
  p.run(49);
  p.run(4, { locked: true });
  assert.equal(p.open(), null);
  p.run(1.1);
  assert.equal(p.open(), "move");
});

test("water: every 90 minutes, one popup at a time, and it stops at the goal", () => {
  const c = clean({ ...DEFAULTS, moveEvery: 240, glasses: 2, focus: false });
  const p = person(c);
  assert.equal(minutesUntil(p, 100), 90);
  assert.equal(p.open(), "water");
  p.do("done");
  assert.equal(p.s.glasses, 1);
  assert.equal(minutesUntil(p, 100), 90);
  p.do("done");
  assert.equal(p.run(140, { until: (s) => s.open?.kind === "water" }), false);
});

test("a move and water due together come one after the other", () => {
  const c = clean({ ...DEFAULTS, moveEvery: 30, waterEvery: 30, focus: false });
  const p = person(c);
  p.run(30.1);
  assert.equal(p.open(), "move");
  p.do("snooze", 15);
  assert.equal(minutesUntil(p), 3);
  assert.equal(p.open(), "water", "a snoozed move does not block water");
});

const onlyFocus = clean({ ...DEFAULTS, moveEvery: 240, water: false });
test("focus: every 120 minutes, a different exercise each time", () => {
  const p = person(onlyFocus);
  assert.equal(minutesUntil(p, 130), 120);
  assert.equal(p.open(), "focus");
  const first = view(p.s, onlyFocus).path;
  p.do("start");
  assert.equal(view(p.s, onlyFocus).stage, "doing");
  const worked = p.s.worked;
  p.do("done");
  assert.equal(p.s.worked, worked, "sitting still isn't a break");
  p.do("remind", "focus");
  assert.notEqual(view(p.s, onlyFocus).path, first);
});

test("focus can be snoozed, gets shorter, and can be turned off", () => {
  const p = person(onlyFocus);
  p.run(120.2);
  for (const m of [5, 10, 15]) { p.do("snooze", m); assert.equal(minutesUntil(p), m); }
  assert.equal(view(p.s, onlyFocus).short, true);
  const off = person(clean({ ...onlyFocus, focus: false }));
  assert.equal(off.run(230, { until: (s) => s.open }), false);
});

test("a normal day brings move at 50, water at 90 and focus at 120 minutes", () => {
  const p = person(), first = {}, from = p.now;
  p.run(130, { until: (s) => {
    if (!s.open) return false;
    first[s.open.kind] ??= Math.round((p.now - from) / 60_000);
    return first.focus;
  } });
  // Nobody answers here, so an unanswered move keeps returning and the others fit around it.
  assert.equal(first.move, 50);
  assert.ok(first.water >= 90 && first.water <= 95, String(first.water));
  assert.ok(first.focus >= 120 && first.focus <= 128, String(first.focus));
});

test("a day saved by the version before focus exercises doesn't ask for one at once", () => {
  const p = person();
  p.run(10);
  const { focused, focusTurn, ...old } = p.s;
  p.s = restore(old);
  p.run(5);
  assert.equal(p.open(), null);
  p.do("remind", "focus");
  assert.ok(view(p.s, cfg).path);
});

test("pause hides popups, and they return after it", () => {
  const p = person(onlyMoves);
  p.run(50.1);
  p.do("pause", 60);
  assert.equal(p.open(), null);
  assert.equal(minutesUntil(p, 70), 60);
});

test("the end of the shift clears everything, and the next one starts at zero", () => {
  const p = person(onlyMoves, at(16, 45));
  p.run(44);
  p.run(2);
  assert.equal(p.open(), null);
  assert.equal(p.s.shift, null);
  p.run(120);
  assert.equal(p.open(), null);
  const n = person(cfg, at(8, 50));
  n.do("glass");
  n.run(11);
  assert.equal(n.s.glasses, 0);
});

test("a reminder asked for by hand works outside work hours", () => {
  const p = person(cfg, at(20));
  p.run(1);
  p.do("remind");
  p.run(0.5);
  assert.equal(p.open(), "move");
  p.do("snooze", 5);
  assert.equal(minutesUntil(p), 5);
  assert.equal(p.s.worked, 0, "time off isn't work");
  p.do("done");
  p.run(120);
  assert.equal(p.open(), null);
});

test("buttons that don't fit the moment do nothing", () => {
  const p = person();
  for (const [n, v] of [["done"], ["start"], ["snooze", 5], ["nonsense"]]) { const was = structuredClone(p.s); p.do(n, v); assert.deepEqual(p.s, was); }
  p.run(50.1);
  const was = structuredClone(p.s);
  p.do("snooze", 9999);
  assert.deepEqual(p.s, was);
});

test("bad settings and bad saved state fall back safely", () => {
  assert.deepEqual(clean(null), DEFAULTS);
  const c = clean({ start: "9", end: "25:00", days: [1, 9, "2", 1], moveEvery: "x", glasses: 900 });
  assert.deepEqual([c.start, c.end, c.days, c.moveEvery, c.glasses], ["09:00", "17:30", [1], 50, 20]);
  for (const raw of [null, 3, {}, { due: {} }, { ...fresh(), worked: "a" }]) assert.deepEqual(restore(raw), fresh());
});

test("a shift from the site is used whole or not at all", () => {
  assert.deepEqual(shiftFrom({ start: "14:00", end: "23:00", days: [5, 1, 1], extra: 1 }), { start: "14:00", end: "23:00", days: [1, 5] });
  for (const bad of [null, "x", {}, { start: "14:00", end: "14:00", days: [1] }, { start: "14:00", end: "25:00", days: [1] }, { start: "14:00", end: "23:00", days: [] }, { start: "14:00", end: "23:00", days: [9] }]) assert.equal(shiftFrom(bad), null);
});

test("every focus exercise exists on the website under the same name", () => {
  const src = readFileSync(new URL("../lib/activities.ts", import.meta.url), "utf8");
  for (const f of FOCUSES) assert.ok(src.split("\n").some((l) => l.includes(`{ id: "${f.id}"`) && l.includes(`title: "${f.title}"`) && l.includes(`mins: ${f.mins},`)), f.id);
});

test("every move exists on the website under the same name, and seated ones really are seated", () => {
  const src = readFileSync(new URL("../lib/activities.ts", import.meta.url), "utf8");
  for (const m of MOVES) {
    const line = src.split("\n").find((l) => l.includes(`{ id: "${m.id}"`));
    assert.ok(line?.includes(`title: "${m.title}"`) && line.includes(`mins: ${m.mins},`), m.id);
    assert.equal(line.includes("seated: true"), !!m.seated, m.id);
  }
});
