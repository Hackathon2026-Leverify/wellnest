"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { ActivityCard, useStart } from "@/components/activity";
import { TodoCard } from "@/components/checklist";
import { GrowthJourney } from "@/components/journey";
import { MissionRow } from "@/components/mission";
import { BrainChallenge, Hero, WellnessCards } from "@/components/overview";
import { useToday } from "@/components/shell";
import { Bar } from "@/components/ui";
import { checklist } from "@/lib/checklist";
import { missionsFor, rank } from "@/lib/recommend";
import { useApp } from "@/lib/store";

export function Dashboard({ leaders }: { leaders: ReactNode }) {
  const s = useApp();
  const today = useToday();
  const { start, player } = useStart();
  const missions = missionsFor(s, today);
  const open = missions.filter((m) => m.status !== "skipped" && m.status !== "postponed");
  const done = open.filter((m) => m.status === "done").length;
  const picks = rank(s, today).filter((p) => !missions.some((m) => m.activityId === p.activity.id)).slice(0, 3);

  return (
    <>
      <div className="rail:grid rail:grid-cols-[minmax(0,1fr)_var(--panel)] rail:grid-rows-[auto_1fr] rail:gap-x-5">
      <div className="min-w-0">
        <Hero s={s} today={today} missions={open} onStart={start} />
        <section className="card mt-5" aria-labelledby="tm">
          <div className="flex items-center justify-between gap-3"><h2 id="tm">Today's missions</h2><Link href="/missions" className="btn btn-text -mr-2">Manage</Link></div>
          <div className="mb-4 mt-1 flex items-center gap-3"><div className="grow"><Bar value={done} max={open.length} label="Today's missions done" /></div><span className="shrink-0 text-sm font-semibold text-muted tabular-nums">{done} of {open.length} done</span></div>
          <ul className="space-y-2.5">
            {missions.map((m) => <MissionRow key={m.activityId} m={m} onStart={start} />)}
            {!open.length && <li className="py-2 text-muted">No missions left on today's list.</li>}
          </ul>
        </section>
      </div>
      {/* Beside everything on a wide screen, and right under today's missions on a small one. It stays in view if it fits. */}
      <aside aria-label="Leaderboard and today" className="mt-5 flex min-w-0 flex-col gap-4 self-start rail:col-start-2 rail:row-span-2 rail:row-start-1 rail:mt-0 rail:tall:sticky rail:tall:top-6 rail:tall:max-h-[calc(100dvh-3rem)]">
        {leaders}
        <div className="hidden shrink-0 rail:block"><TodoCard tasks={checklist(s, today)} onStart={start} /></div>
      </aside>
      <div className="min-w-0">
      <GrowthJourney s={s} />
      <WellnessCards s={s} today={today} />

      <section className="mt-8" aria-labelledby="pk">
        <h2 id="pk" className="mb-4">You might also like</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <BrainChallenge s={s} today={today} missions={open} onStart={start} />
          {picks.map((p) => <ActivityCard key={p.activity.id} a={p.activity} onStart={start} />)}
        </div>
      </section>
      </div>
      </div>
      {player}
    </>
  );
}
