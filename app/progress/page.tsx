"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Columns, HBars, LineChart, type Row } from "@/components/charts";
import { useToday } from "@/components/shell";
import { Choice, PageHead } from "@/components/ui";
import { CAT_KEYS, CATS } from "@/lib/activities";
import { GAMES } from "@/lib/brain";
import { addDays, fmtDay, lastDays, parseDay, weekStart } from "@/lib/dates";
import { useApp } from "@/lib/store";
import type { Skill } from "@/lib/types";

type Range = "day" | "week" | "month";
export default function Progress() {
  const s = useApp();
  const today = useToday();
  const [range, setRange] = useState<Range>("day");
  const [metric, setMetric] = useState<"n" | "mins" | "points">("n");
  const [skill, setSkill] = useState<Skill>("Memory");
  const { rows, from, inRange } = useMemo(() => {
    const short = { day: "numeric", month: "short" } as const;
    const periods = range === "day" ? lastDays(14, today).map((d) => ({ key: d, label: fmtDay(d, short), tip: fmtDay(d), has: (x: string) => x === d }))
      : range === "week" ? Array.from({ length: 6 }, (_, i) => addDays(weekStart(today), (i - 5) * 7)).map((w) => ({ key: w, label: fmtDay(w, short), tip: `Week of ${fmtDay(w, short)}`, has: (x: string) => weekStart(x) === w }))
      : Array.from({ length: 4 }, (_, i) => { const d = parseDay(today); d.setDate(1); d.setMonth(d.getMonth() + i - 3); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; return { key: k, label: d.toLocaleDateString("en-GB", { month: "short" }), tip: d.toLocaleDateString("en-GB", { month: "long", year: "numeric" }), has: (x: string) => x.startsWith(k) }; });
    const val = (l: (typeof s.ledger)[number]) => (metric === "n" ? 1 : metric === "mins" ? l.mins : l.points);
    const rows: Row[] = periods.map((p) => { const l = s.ledger.filter((x) => p.has(x.day)); const sum = (t: string) => l.filter((x) => x.type === t).reduce((n, x) => n + val(x), 0); return { key: p.key, label: p.label, tip: p.tip, wellbeing: sum("wellbeing"), development: sum("development") }; });
    const inRange = s.ledger.filter((l) => periods.some((p) => p.has(l.day)));
    return { rows, from: periods[0].tip, inRange };
  }, [s.ledger, range, metric, today]);
  const unit = { n: "activities", mins: "minutes", points: "XP" }[metric];
  // One bar per section of the menu, so digital habits count toward Mental Wellness, where they live.
  const cats = CAT_KEYS.filter((c) => c !== "digital").map((c) => ({ label: CATS[c].label, value: inRange.filter((l) => CATS[l.cat].href === CATS[c].href).reduce((n, l) => n + l.mins, 0) })).sort((a, b) => b.value - a.value);
  const skills = s.games.filter((g) => g.skill === skill).slice(-12);
  const moods = [...s.moods].sort((a, b) => a.day.localeCompare(b.day)).slice(-21);
  return (
    <>
      <PageHead title="My Progress">What you've chosen to do over time. Only you can see this page.</PageHead>
      <div className="mb-5 flex flex-wrap gap-x-8 gap-y-3">
        <Choice label="Period" options={[{ value: "day", label: "Daily" }, { value: "week", label: "Weekly" }, { value: "month", label: "Monthly" }]} value={range} onChange={(v) => setRange(v as Range)} />
        <Choice label="Measure" options={[{ value: "n", label: "Activities" }, { value: "mins", label: "Minutes" }, { value: "points", label: "XP" }]} value={metric} onChange={(v) => setMetric(v as typeof metric)} />
      </div>
      <section className="card" aria-labelledby="c1"><h2 id="c1">{range === "day" ? "Last 14 days" : range === "week" ? "Last 6 weeks" : "Last 4 months"}</h2><p className="mb-4 mt-1 text-muted">Completed {unit} by {range}.</p>
        {inRange.length ? <Columns rows={rows} unit={unit} height={220} /> : <Empty>Complete an activity and this chart will start to fill in.</Empty>}</section>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
        <section className="card" aria-labelledby="c2"><h2 id="c2">Where your time went</h2><p className="mb-4 mt-1 text-muted">Minutes since {from.replace("Week of ", "")}.</p>{inRange.length ? <HBars rows={cats} unit="min" /> : <Empty>Nothing in this period yet.</Empty>}</section>
        <section className="card" aria-labelledby="c3"><h2 id="c3">Brain Gym practice</h2><p className="mb-3 mt-1 text-muted">Recent scores, out of 100. Levels vary, so compare loosely.</p>
          <select aria-label="Skill" className="field mb-3" value={skill} onChange={(e) => setSkill(e.target.value as Skill)}>{GAMES.map((g) => <option key={g.skill}>{g.skill}</option>)}</select>
          {skills.length > 1 ? <LineChart key={skill} unit="" max={100} ticks={[{ v: 0, label: "0" }, { v: 50, label: "50" }, { v: 100, label: "100" }]} points={skills.map((g) => ({ label: `${fmtDay(g.day, { day: "numeric", month: "short" })}, level ${g.level}`, value: g.score }))} /> : <Empty>{skills.length ? `One score so far: ${skills[0].score}. Play again another day to see a trend.` : "No scores yet for this skill."} <Link href="/brain" className="underline underline-offset-4">Open Brain Gym</Link></Empty>}</section>
      </div>
      {s.settings.moodCheckins && <section className="card mt-5" aria-labelledby="c4"><h2 id="c4">Your mood check-ins</h2><p className="mb-3 mt-1 text-muted">Private to you. Ups and downs are normal, and this isn't an assessment.</p>
        {moods.length > 1 ? <LineChart unit=" of 5" min={1} max={5} ticks={[{ v: 1, label: "Low" }, { v: 3, label: "Okay" }, { v: 5, label: "Great" }]} points={moods.map((m) => ({ label: fmtDay(m.day), value: m.mood }))} /> : <Empty>Check in on two different days to see a line here. <Link href="/mental" className="underline underline-offset-4">Go to Mental Wellness</Link></Empty>}</section>}
      <section className="mt-5 rounded-card bg-note p-6 sm:p-7"><h2>What this page can't tell you</h2><p className="mt-2 max-w-3xl">These charts count activities you completed. They don't measure your health, and more isn't always better. For changes in how you feel, trust your own experience and talk to a professional if you're concerned.</p></section>
    </>
  );
}
const Empty = ({ children }: { children: React.ReactNode }) => <p className="rounded-card bg-tint-soft p-5">{children}</p>;
