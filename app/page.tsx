"use client";
import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { ActivityCard, useStart } from "@/components/activity";
import { Art } from "@/components/art";
import { Columns } from "@/components/charts";
import { DigitalPatterns } from "@/components/insights";
import { GrowthRings } from "@/components/rings";
import { MovePreview } from "@/components/mover";
import { useToday } from "@/components/shell";
import { Bar } from "@/components/ui";
import { getActivity, pointsFor } from "@/lib/activities";
import { getPlant, PLANTS, STAGES, viewGarden } from "@/lib/garden";
import { fmtDay, lastDays, parseDay } from "@/lib/dates";
import { rank } from "@/lib/recommend";
import { totals, useApp } from "@/lib/store";

export default function Dashboard() {
  const s = useApp();
  const today = useToday();
  const { start, player } = useStart();
  const missions = (s.missions[today] ?? []).filter((m) => m.status !== "postponed");
  const active = missions.filter((m) => m.status !== "skipped");
  const done = active.filter((m) => m.status === "done").length;
  const next = active.find((m) => m.status === "active") ?? active.find((m) => m.status === "todo");
  const nextA = next && getActivity(next.activityId);
  const [moving, setMoving] = useState(true);
  const brk = getActivity(["seated-twist", "desk-stretch", "stand-reset", "wrist-reset", "leg-stretch"][parseDay(today).getDate() % 5])!;
  const t = totals(s);
  const garden = viewGarden(s);
  const h = new Date().getHours();
  const hello = h < 5 ? "Hello" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const week = lastDays(7, today).map((d) => {
    const l = s.ledger.filter((x) => x.day === d);
    return { key: d, label: fmtDay(d, { weekday: "short" }), tip: fmtDay(d), wellbeing: l.filter((x) => x.type === "wellbeing").length, development: l.filter((x) => x.type === "development").length };
  });
  const activeDays = week.filter((d) => d.wellbeing + d.development).length;
  const picks = rank(s, today).filter((p) => !s.missions[today]?.some((m) => m.activityId === p.activity.id)).slice(0, 3);

  return (
    <>
      <section className="grid items-center gap-8 rounded-[32px] bg-forest p-6 text-white sm:p-9 md:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <p className="text-lg text-leaf">{fmtDay(today, { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="mt-1 !text-[clamp(2.2rem,1.6rem+2.4vw,3.4rem)]">{hello}, {s.profile.name}</h1>
          {nextA ? (
            <div className="mt-6 max-w-lg rounded-[22px] bg-white p-5 text-ink">
              <p className="text-soft">{next!.status === "active" ? "In progress" : done ? "Next, if you'd like" : "A good place to start"}</p>
              <p className="mt-0.5 font-display text-2xl leading-tight">{nextA.title}</p>
              <p className="mt-1.5">{nextA.desc}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button className="btn btn-main" onClick={() => start(nextA)}>{next!.status === "active" ? "Continue" : `Start, ${nextA.mins} min`}</button>
                <Link className="btn btn-text" href="/missions">See all missions</Link>
              </div>
            </div>
          ) : (
            <div className="mt-6 max-w-lg rounded-[22px] bg-white p-5 text-ink">
              <p className="font-display text-2xl">{done ? "That's everything for today" : "Nothing planned today"}</p>
              <p className="mt-1.5">{done ? "Close the laptop when you can. There's nothing more to do here." : "Add a mission if you'd like one, or take the day as it comes."}</p>
              <Link className="btn btn-soft mt-4" href="/missions">Open Daily Missions</Link>
            </div>
          )}
          <p className="mt-5 text-leaf">{done} of {active.length} missions done today</p>
          <div className="mt-2 max-w-lg"><Bar value={done} max={active.length} label="Missions done today" color="#8cc07f" /></div>
        </div>
        <GrowthRings s={s} today={today} />
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section className="card" aria-labelledby="tm">
          <div className="flex items-center justify-between"><h2 id="tm">Today's missions</h2><Link href="/missions" className="btn btn-text -mr-2 underline underline-offset-4">Manage</Link></div>
          <ul className="mt-2 divide-y divide-oat">
            {active.map((m) => {
              const a = getActivity(m.activityId)!;
              const d = m.status === "done";
              return (
                <li key={a.id}>
                  <button disabled={d} onClick={() => start(a)} className="flex min-h-15 w-full items-center gap-3.5 rounded-xl py-2.5 text-left enabled:hover:bg-dew">
                    {d ? <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-moss text-white"><Check size={19} aria-label="Done" /></span> : <Art name={a.cat} size={36} />}
                    <span className="min-w-0 grow"><span className={`block font-semibold ${d ? "text-soft" : ""}`}>{a.title}</span><span className="block text-soft">{d ? `${pointsFor(a)} points added` : m.reason}</span></span>
                    <span className="shrink-0 whitespace-nowrap pr-1 text-soft">{a.mins} min</span>
                  </button>
                </li>
              );
            })}
            {!active.length && <li className="py-4 text-soft">No missions left on today's list.</li>}
          </ul>
        </section>
        <div className="grid content-start gap-5">
          <section className="card" aria-labelledby="lp">
            <h2 id="lp">LifePoints</h2>
            <p className="mt-2 font-display text-5xl font-semibold text-forest tabular-nums">{t.balance}</p>
            <div className="mt-3 flex h-3 gap-[2px] overflow-hidden rounded-full bg-oat" aria-hidden="true">
              {t.wellbeing > 0 && <i className="bg-moss" style={{ flex: t.wellbeing }} />}{t.development > 0 && <i className="bg-river" style={{ flex: t.development }} />}
            </div>
            <dl className="mt-3 flex flex-wrap gap-x-7 gap-y-1">
              <div className="flex items-center gap-2"><dt className="flex items-center gap-2"><i className="h-3 w-3 rounded-[4px] bg-moss" />Wellbeing</dt><dd className="font-semibold tabular-nums">{t.wellbeing}</dd></div>
              <div className="flex items-center gap-2"><dt className="flex items-center gap-2"><i className="h-3 w-3 rounded-[4px] bg-river" />Development</dt><dd className="font-semibold tabular-nums">{t.development}</dd></div>
            </dl>
          </section>
          <section className="card" aria-labelledby="wk">
            <h2 id="wk">{activeDays ? `Active on ${activeDays} of the last 7 days` : "Your last 7 days"}</h2>
            <p className="mb-3 mt-1 text-soft">Activities completed each day.</p>
            {activeDays ? <Columns rows={week} unit="activities" height={130} /> : <p>Your first completed activity will show up here.</p>}
          </section>
        </div>
      </div>

      <section className="mt-5 grid items-stretch overflow-hidden rounded-[32px] bg-[#f2c14e] md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]" aria-labelledby="mb">
        <div className="self-center p-6 sm:p-9">
          <h2 id="mb" className="!text-3xl sm:!text-4xl">{brk.title}</h2>
          <p className="mt-3 max-w-md text-lg">{brk.desc} Copy the person on screen, no reading needed.</p>
          <div className="mt-5 flex flex-wrap gap-2"><button className="btn bg-forest text-white hover:bg-[#0f2f22]" onClick={() => start(brk)}>Move for {brk.mins} minutes</button><Link href="/physical" className="btn hover:bg-white/40">See all movements</Link><button className="btn hover:bg-white/40" onClick={() => setMoving(!moving)}>{moving ? "Pause" : "Play"}</button></div>
        </div>
        <MovePreview id={brk.id} playing={moving} className="aspect-[5/4] w-full md:aspect-auto md:h-full md:min-h-80" />
      </section>

      <section className="mt-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-5 rounded-[28px] bg-[#0b2f29] p-6 text-[#f6f0df] sm:p-8" aria-labelledby="gd">
        <div className="max-w-xl">
          <h2 id="gd" className="!text-3xl">{s.garden.name.trim() || "Your garden"}</h2>
          <p className="mt-2 text-lg text-[#cfe0d8]">{garden.waiting ? `New growth is ready for the ${PLANTS.filter((p) => garden.plants[p.id].waiting).map((p) => getPlant(p.id).name).slice(0, 2).join(" and the ")}. It keeps until you visit.` : `At the ${STAGES[garden.stage]} stage, and just as you left it.`}</p>
        </div>
        <Link href="/garden" className="btn bg-[#cdeee4] text-[#0a2f29] hover:bg-white">Step into the garden</Link>
      </section>

      <DigitalPatterns />

      <section className="mt-9" aria-labelledby="pk">
        <h2 id="pk" className="mb-4">You might also like</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{picks.map((p) => <ActivityCard key={p.activity.id} a={p.activity} onStart={start} />)}</div>
      </section>
      {player}
    </>
  );
}
