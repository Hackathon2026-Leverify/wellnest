"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ActivityCard, useStart } from "@/components/activity";
import { Columns } from "@/components/charts";
import { TodoCard } from "@/components/checklist";
import { DigitalPatterns } from "@/components/insights";
import { GrowthJourney } from "@/components/journey";
import { MissionRow } from "@/components/mission";
import { MovePreview } from "@/components/mover";
import { BrainChallenge, Hero, LifePoints, WellnessCards } from "@/components/overview";
import { useToday } from "@/components/shell";
import { Bar } from "@/components/ui";
import { getActivity } from "@/lib/activities";
import { checklist } from "@/lib/checklist";
import { fmtDay, lastDays, parseDay } from "@/lib/dates";
import { missionsFor, rank } from "@/lib/recommend";
import { useApp } from "@/lib/store";

export function Dashboard({ leaders }: { leaders: ReactNode }) {
  const s = useApp();
  const today = useToday();
  const { start, player } = useStart();
  const missions = missionsFor(s, today);
  const open = missions.filter((m) => m.status !== "skipped" && m.status !== "postponed");
  const done = open.filter((m) => m.status === "done").length;
  const [moving, setMoving] = useState(true);
  const brk = getActivity(["seated-twist", "desk-stretch", "stand-reset", "wrist-reset", "leg-stretch"][parseDay(today).getDate() % 5])!;
  const week = lastDays(7, today).map((d) => {
    const l = s.ledger.filter((x) => x.day === d);
    return { key: d, label: fmtDay(d, { weekday: "short" }), tip: fmtDay(d), wellbeing: l.filter((x) => x.type === "wellbeing").length, development: l.filter((x) => x.type === "development").length };
  });
  const activeDays = week.filter((d) => d.wellbeing + d.development).length;
  const picks = rank(s, today).filter((p) => !missions.some((m) => m.activityId === p.activity.id)).slice(0, 3);

  return (
    <>
      <div className="rail:grid rail:grid-cols-[minmax(0,1fr)_var(--panel)] rail:grid-rows-[auto_1fr] rail:gap-x-5">
      <div className="min-w-0"><Hero s={s} today={today} missions={open} onStart={start} /></div>
      {/* Beside everything on a wide screen, and right under the greeting on a small one. It stays in view if it fits. */}
      <aside aria-label="Leaderboard and today" className="mt-5 flex min-w-0 flex-col gap-4 self-start rail:col-start-2 rail:row-span-2 rail:row-start-1 rail:mt-0 rail:tall:sticky rail:tall:top-6 rail:tall:max-h-[calc(100dvh-3rem)]">
        {leaders}
        <div className="hidden shrink-0 rail:block"><TodoCard tasks={checklist(s, today)} onStart={start} /></div>
      </aside>
      <div className="min-w-0">
      <WellnessCards s={s} today={today} />

      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section className="card" aria-labelledby="tm">
          <div className="flex items-center justify-between gap-3"><h2 id="tm">Today's missions</h2><Link href="/missions" className="btn btn-text -mr-2">Manage</Link></div>
          <div className="mb-4 mt-1 flex items-center gap-3"><div className="grow"><Bar value={done} max={open.length} label="Today's missions done" /></div><span className="shrink-0 text-sm font-semibold text-muted tabular-nums">{done} of {open.length} done</span></div>
          <ul className="space-y-2.5">
            {missions.map((m) => <MissionRow key={m.activityId} m={m} onStart={start} />)}
            {!open.length && <li className="py-2 text-muted">No missions left on today's list.</li>}
          </ul>
        </section>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-1">
          <LifePoints s={s} />
          <BrainChallenge s={s} today={today} missions={open} onStart={start} />
        </div>
      </div>

      <GrowthJourney s={s} />

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <section className="card" aria-labelledby="wk">
          <h2 id="wk">{activeDays ? `Active on ${activeDays} of the last 7 days` : "Your last 7 days"}</h2>
          <p className="mb-3 mt-1 text-muted">Activities completed each day.</p>
          {activeDays ? <Columns rows={week} unit="activities" height={170} /> : <p>Your first completed activity will show up here.</p>}
        </section>
        <section className="grid overflow-hidden rounded-card border border-line bg-white sm:grid-cols-2" aria-labelledby="mb">
          <div className="flex flex-col p-5 sm:p-6">
            <p className="text-sm font-semibold text-primary">Movement break</p>
            <h2 id="mb" className="mt-0.5">{brk.title}</h2>
            <p className="mt-2 text-muted">{brk.desc} Copy the person on screen, no reading needed.</p>
            <div className="mt-auto flex flex-wrap items-center gap-1 pt-4"><button className="btn btn-main" onClick={() => start(brk)}>Move for {brk.mins} minutes</button><button className="btn btn-text" onClick={() => setMoving(!moving)}>{moving ? "Pause" : "Play"}</button><Link href="/physical" className="btn btn-text">See all movements</Link></div>
          </div>
          <div className="flex items-end bg-tint-mid"><MovePreview id={brk.id} playing={moving} className="aspect-[5/4] w-full" /></div>
        </section>
      </div>

      <DigitalPatterns />

      <section className="mt-9" aria-labelledby="pk">
        <h2 id="pk" className="mb-4">You might also like</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{picks.map((p) => <ActivityCard key={p.activity.id} a={p.activity} onStart={start} />)}</div>
      </section>
      </div>
      </div>
      {player}
    </>
  );
}
