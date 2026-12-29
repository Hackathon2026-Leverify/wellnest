"use client";
import Link from "next/link";
import { ArrowRight, Clock, Play, Zap } from "lucide-react";
import { getActivity, pointsFor } from "@/lib/activities";
import { GAMES } from "@/lib/brain";
import { fmtDay, lastDays, parseDay } from "@/lib/dates";
import { messageFor } from "@/lib/messages";
import { doneToday } from "@/lib/store";
import type { Activity, AppState, Category } from "@/lib/types";
import { Art } from "./art";
import { useUser } from "./auth";
import { ActivityArt } from "./activity-art";
import { Tags, type MissionView } from "./mission";

/** Missions done today, as a ring that fills. */
function DayRing({ done, of }: { done: number; of: number }) {
  const r = 52, round = 2 * Math.PI * r;
  return (
    <div className="relative h-24 w-24 shrink-0 sm:h-36 sm:w-36" role="progressbar" aria-label="Missions done today" aria-valuemin={0} aria-valuemax={of} aria-valuenow={done} aria-valuetext={`${done} of ${of} missions done today`}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgb(255 255 255 / .16)" strokeWidth="11" />
        {done > 0 && <circle cx="60" cy="60" r={r} fill="none" stroke="var(--color-highlight)" strokeWidth="11" strokeLinecap="round" strokeDasharray={`${(done / of) * round} ${round}`} className="transition-[stroke-dasharray] duration-700" />}
      </svg>
      <span className="absolute inset-0 grid place-content-center text-center" aria-hidden="true"><strong className="text-2xl font-bold leading-none tabular-nums sm:text-4xl">{done}<span className="text-base font-medium text-tint-soft sm:text-xl"> / {of}</span></strong><span className="mt-1 text-xs text-tint-soft sm:text-sm">missions</span></span>
    </div>
  );
}

export function Hero({ s, today, missions, onStart }: { s: AppState; today: string; missions: MissionView[]; onStart: (a: Activity) => void }) {
  const done = missions.filter((m) => m.status === "done").length;
  const next = missions.find((m) => m.status === "active") ?? missions.find((m) => m.status === "todo");
  const a = next && getActivity(next.activityId);
  const h = new Date().getHours();
  const hello = h < 5 ? "Hello" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return (
    <section className="rounded-card dusk bg-primary p-5 text-white sm:p-7">
      <div className="flex items-center justify-between gap-5">
        <div className="min-w-0">
          <p className="text-sm text-tint-soft">{fmtDay(today, { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="mt-1 break-words">{hello}, {useUser()?.name}</h1>
          <p className="mt-2 max-w-xl text-tint-soft sm:text-base">{messageFor(today)}</p>
        </div>
        <DayRing done={done} of={missions.length} />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3.5 rounded-ctl bg-white p-4 text-ink">
        {a ? <>
          <ActivityArt a={a} className="h-14 w-14" />
          <div className="min-w-0 flex-1 basis-36">
            <p className="text-sm font-semibold text-muted">{next!.status === "active" ? "In progress" : done ? "Next, if you'd like" : "A good place to start"}</p>
            <h2 className="!text-lg">{a.title}</h2>
            <div className="mt-1"><Tags a={a} /></div>
          </div>
          <div className="flex w-full flex-wrap items-center gap-1 sm:w-auto">
            <button className="btn btn-main min-h-12 grow !px-7 sm:grow-0" onClick={() => onStart(a)}><Play size={16} fill="currentColor" aria-hidden="true" />{next!.status === "active" ? "Continue" : "Start"}</button>
            <Link className="btn btn-text" href="/missions">See all</Link>
          </div>
        </> : <>
          <div className="min-w-0 flex-1 basis-60"><h2 className="!text-lg">{done ? "That's everything for today" : "Nothing planned today"}</h2><p className="mt-1 text-muted">{done ? "Close the laptop when you can. There's nothing more to do here." : "Add a mission if you'd like one, or take the day as it comes."}</p></div>
          <Link className="btn btn-soft" href="/missions">Open Daily Missions</Link>
        </>}
      </div>
    </section>
  );
}

const AREAS: { title: string; href: string; cats: Category[]; look: string }[] = [
  { title: "Physical Wellness", href: "/physical", cats: ["physical"], look: "bg-tint-soft" },
  { title: "Mental Wellness", href: "/mental", cats: ["mental", "digital"], look: "bg-info" },
  { title: "Personal Development", href: "/development", cats: ["development"], look: "bg-note" },
];
/** The last seven days in three areas, counted from completed activities. */
export function WellnessCards({ s, today }: { s: AppState; today: string }) {
  const days = lastDays(7, today);
  return (
    <section className="mt-5" aria-labelledby="wo">
      <h2 id="wo" className="sr-only">Wellness overview, last 7 days</h2>
      <ul className="grid gap-4 md:grid-cols-3">
        {AREAS.map((x) => {
          const mine = s.ledger.filter((l) => x.cats.includes(l.cat) && l.day >= days[0] && l.day <= today);
          const mins = mine.reduce((n, l) => n + l.mins, 0);
          const on = new Set(mine.map((l) => l.day));
          return (
            <li key={x.href}>
              <Link href={x.href} className={`group flex h-full flex-col rounded-card border border-line p-4 transition-shadow sm:p-5 hover:shadow-card ${x.look}`}>
                <span className="flex items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-ctl bg-white"><Art name={x.cats[0]} size={28} /></span><h3 className="grow">{x.title}</h3><ArrowRight size={18} className="shrink-0 text-muted md:hidden xl:block transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span>
                <span className="mt-2 flex flex-wrap items-baseline sm:mt-4 gap-x-2"><strong className="text-2xl font-bold tabular-nums">{mine.length}</strong><span className="text-muted">{mine.length === 1 ? "activity" : "activities"}, {mins} min in 7 days</span></span>
                <span className="mt-auto flex gap-1.5 pt-3" role="img" aria-label={`Active on ${on.size} of the last 7 days`}>
                  {days.map((d) => <span key={d} className="flex-1 text-center text-xs text-muted" aria-hidden="true"><i className={`mb-1 block h-2 rounded-full ${on.has(d) ? "bg-secondary" : "bg-white"}`} />{fmtDay(d, { weekday: "narrow" })}</span>)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** A Brain Gym game that isn't among today's missions, different each day. */
export function BrainChallenge({ s, today, missions, onStart }: { s: AppState; today: string; missions: MissionView[]; onStart: (a: Activity) => void }) {
  const others = GAMES.filter((x) => !missions.some((m) => m.activityId === `game-${x.id}`));
  const games = others.length ? others : GAMES;
  const g = games[Math.floor(parseDay(today).getTime() / 864e5) % games.length];
  const a = getActivity(`game-${g.id}`)!;
  const last = s.games.filter((x) => x.game === g.id).at(-1);
  const played = doneToday(s, a.id);
  return (
    <section className="flex flex-col rounded-card border border-line bg-info p-5 sm:p-6" aria-labelledby="bc">
      <div className="flex items-start justify-between gap-4">
        <div><p className="text-sm font-semibold text-primary">Today's brain challenge</p><h3 id="bc" className="mt-0.5 !text-xl">{g.title}</h3></div>
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-ctl bg-white"><Art name={g.art} size={38} /></span>
      </div>
      <p className="mt-2">{g.about}</p>
      <p className="mt-3 flex flex-wrap gap-x-3.5 gap-y-1 text-sm text-muted"><span className="font-semibold text-ink">{g.skill}</span><span className="inline-flex items-center gap-1"><Clock size={14} aria-hidden="true" />{a.mins} min</span><span className="inline-flex items-center gap-1"><Zap size={14} aria-hidden="true" />{pointsFor(a)} XP</span></p>
      <p className="mt-1 text-sm text-muted">{last ? `Last score ${last.score}, level ${last.level}${last.sample ? " (sample)" : ""}` : `Three levels, from ${g.levels[0].toLowerCase()} to ${g.levels[2].toLowerCase()}`}{played && ". XP counted today"}</p>
      <div className="mt-auto flex flex-wrap items-center gap-1 pt-4"><button className="btn btn-main" onClick={() => onStart(a)}><Play size={15} fill="currentColor" aria-hidden="true" />{played ? "Play again" : "Play now"}</button><Link href="/brain" className="btn btn-text hover:!bg-white">All games</Link></div>
    </section>
  );
}
