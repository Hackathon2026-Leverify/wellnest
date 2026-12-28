"use client";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, Check, Heart, Trophy } from "lucide-react";
import { BADGES, CHEERS, weekText, winText, type Leaderboard, type Standing, type Top } from "@/lib/leaderboard";
import { getActivity, pointsFor } from "@/lib/activities";
import { sendCheer } from "@/lib/leaderboard-actions";
import { fmtDay } from "@/lib/dates";
import { missionsFor } from "@/lib/recommend";
import { LEVELS } from "@/lib/rewards";
import { hasSample, setBoard, toast, useApp } from "@/lib/store";
import { Art } from "./art";
import { LevelPlant } from "./journey";
import { useToday } from "./shell";
import { PageHead } from "./ui";

const DOWN = "The leaderboard can't be reached right now. Try again in a minute.";
/** Matches pointsFor in lib/activities.ts. */
const ABOUT_XP = "XP means experience points. Each activity you finish earns 10 to 20, and longer ones earn more.";
const day = (d: string) => fmtDay(d, { day: "numeric", month: "short" });
const num = (n: number) => n.toLocaleString("en-GB");
const nth = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
const who = (r: Standing) => <>{r.name}{r.me && <span className="font-semibold text-primary"> (you)</span>}</>;

function Place({ place, small = false }: { place: number | null; small?: boolean }) {
  const look = place === 1 ? "bg-highlight" : place === 2 ? "bg-violet-tint" : place === 3 ? "bg-tint" : "bg-page";
  return <span className={`grid shrink-0 place-items-center rounded-full font-bold tabular-nums ${small ? "h-7 min-w-7 px-1 text-sm" : "h-9 min-w-9 px-1.5"} ${look}`}>{place ? <><span aria-hidden="true">{place}</span><span className="sr-only">{nth(place)} place</span></> : <><span aria-hidden="true">–</span><span className="sr-only">No place yet</span></>}</span>;
}

/** The home page panel: who is on top and what they're doing, then everyone else in order. */
export function LeaderPanel({ top }: { top: Top | "down" }) {
  const s = useApp();
  const today = useToday();
  const [about, setAbout] = useState(false);
  const head = <div className="flex shrink-0 items-center justify-between gap-2"><h2 id="lb">Leaderboard</h2><Link href="/leaderboard" className="btn btn-text -mr-3">Details<ArrowRight size={16} aria-hidden="true" /></Link></div>;
  if (top === "down") return <section className="card" aria-labelledby="lb">{head}<p className="mt-1">{DOWN}</p></section>;
  const { rows, me, ahead, tied, recent, cheered, more } = top;
  const best = rows[0]?.place ? rows[0] : null;
  const rest = best ? rows.slice(1) : rows;
  const line = !me?.place ? "Finish an activity to get your place."
    : !ahead ? (tied ? "You share 1st place." : "You're in 1st place.")
    : `You're ${tied ? "level in" : "in"} ${nth(me.place)} place, ${num(ahead.by)} XP behind ${ahead.name}.`;
  const left = missionsFor(s, today).filter((m) => m.status === "todo" || m.status === "active").reduce((n, m) => { const a = getActivity(m.activityId); return n + (a ? pointsFor(a) : 0); }, 0);
  // Only said when it's true today, so it's a real next step.
  const tip = ahead && left > ahead.by ? `Finish today's missions for ${left} XP and you'll pass ${ahead.name}.` : null;
  return (
    <section className="card @container flex min-h-0 flex-col" aria-labelledby="lb">
      {head}
      <p className="shrink-0 text-sm text-muted"><strong className="text-ink">{line}</strong>{hasSample(s) && " Sample history isn't counted."}{" "}
        <button className="whitespace-nowrap font-semibold text-primary underline underline-offset-4" aria-expanded={about} aria-controls="xp" onClick={() => setAbout(!about)}>What's XP?</button></p>
      <p id="xp" hidden={!about} className="mt-2 shrink-0 rounded-ctl bg-info px-3 py-2.5 text-sm">{ABOUT_XP}</p>
      <div className="mt-3 flex min-h-0 flex-col gap-3 @xl:grid @xl:grid-cols-2 @xl:items-start">
        {best && (
          <div className="shrink-0 rounded-ctl bg-note p-3">
            <div className="flex items-center gap-3">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-ctl bg-white"><LevelPlant index={best.level} size={46} /></span>
              <div className="min-w-0"><p className="flex items-center gap-1.5 text-sm font-semibold text-primary-deep"><Trophy size={15} aria-hidden="true" />{rows[1]?.place === 1 ? "Joint top performer" : "Top performer"}</p>
                <h3 className="line-clamp-2 [overflow-wrap:anywhere]">{who(best)}</h3><p className="text-sm"><strong className="tabular-nums">{num(best.xp)} XP</strong>, {LEVELS[best.level][1]}</p></div>
            </div>
            {best.week && <p className="mt-2 text-sm">{weekText(best.week)}</p>}
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="min-w-0 flex-1 basis-24">{recent ? `Recently ${winText(recent)}` : best.weeks > 1 && `${best.weeks} active weeks in a row`}</p>
              {!best.me && <Cheer p={best} sent={cheered[best.id]} full />}
            </div>
          </div>
        )}
        {rest.length > 0 && <ol tabIndex={0} aria-label="Everyone else, in order" className="max-h-80 min-h-0 max-sm:max-h-56 overflow-y-auto [scrollbar-width:thin] rail:tall:max-h-none">
          {rest.map((r) => (
            <li key={r.id} className={`flex items-center gap-2.5 rounded-ctl px-1.5 py-1 ${r.me ? "bg-tint-soft" : ""}`}>
              <Place place={r.place} small />
              <strong className="min-w-0 grow truncate font-semibold" title={r.name}>{who(r)}</strong>
              <span className="shrink-0 text-sm text-muted tabular-nums">{r.place ? `${num(r.xp)} XP` : "No XP yet"}</span>
            </li>
          ))}
          {more > 0 && <li className="px-1.5 py-2 text-sm text-muted">And {num(more)} more in Details.</li>}
        </ol>}
      </div>
      {tip && <p className="mt-3 shrink-0 rounded-ctl bg-info px-3 py-2.5 text-sm">{tip}</p>}
    </section>
  );
}

/** On a phone the full list shows only a heart. `full` keeps the words. */
function Cheer({ p, sent, full = false }: { p: Standing; sent?: string; full?: boolean }) {
  const [open, setOpen] = useState(false);
  const [busy, go] = useTransition();
  if (sent) return <p className="flex min-h-11 items-center gap-2 font-semibold text-primary"><Check size={18} aria-hidden="true" /><span className={full ? "" : "max-sm:sr-only"}>{CHEERS[sent]}</span></p>;
  const send = (kind: string) => go(async () => {
    const r = await sendCheer(p.id, kind).catch(() => "down" as const);
    toast(r === "sent" ? `Your cheer is on its way to ${p.name}.` : r === "already" ? `You've already cheered ${p.name} today.` : r === "no" ? "That cheer couldn't be sent. Load the page again." : DOWN);
    if (r !== "down") setOpen(false);
  });
  if (!open) return <button className={`btn btn-soft ${full ? "" : "max-sm:w-11 max-sm:!px-0"}`} aria-label={`Send ${p.name} a cheer`} onClick={() => setOpen(true)}><Heart size={17} aria-hidden="true" /><span className={full ? "" : "max-sm:hidden"}>Cheer</span></button>;
  return (
    <div role="group" aria-label={`Choose a cheer for ${p.name}`} className="flex basis-full flex-wrap gap-2">
      {Object.entries(CHEERS).map(([k, text], i) => <button key={k} className="chip" autoFocus={!i} disabled={busy} onClick={() => send(k)}>{text}</button>)}
      <button className="btn btn-text" disabled={busy} onClick={() => setOpen(false)}>Cancel</button>
    </div>
  );
}

const FIRST = 25;
export function LeaderboardPage({ board }: { board: Leaderboard }) {
  const s = useApp();
  const [find, setFind] = useState("");
  const [all, setAll] = useState(false);
  // Cheers shown on this page count as seen.
  useEffect(() => setBoard({ seen: board.cheerCount }), [board.cheerCount]);
  const found = board.rows.filter((r) => r.name.toLowerCase().includes(find.trim().toLowerCase()));
  const shown = all || find.trim() ? found : found.filter((r, i) => i < FIRST || r.me);
  return (
    <>
      <PageHead title="Leaderboard">Everyone with a DeskBloom account, ranked by XP.</PageHead>
      <details className="-mt-4 mb-6 max-w-2xl"><summary className="py-1.5 font-semibold text-primary">How XP works, and what colleagues can see</summary>
        <p className="mt-1">{ABOUT_XP}</p><p className="mt-2">Colleagues see your name, level, XP, achievements, active weeks in a row, and this week's activity count with up to two areas. Mental Wellness is never named.</p></details>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <section className="card" aria-labelledby="rk">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 id="rk">Standings</h2>
            {board.rows.length > 10 && <label className="flex min-w-0 max-w-full items-center gap-2 font-semibold">Find someone<input type="search" className="field min-w-0 !w-48 shrink font-normal" value={find} onChange={(e) => setFind(e.target.value)} /></label>}</div>
          {hasSample(s) && <p className="mb-3 text-muted">Sample history isn't counted.</p>}
          <ol className="divide-y divide-line">
            {shown.map((r) => (
              <li key={r.id} className={`flex flex-wrap items-center gap-x-3 gap-y-2 py-3 ${r.me ? "-mx-3 rounded-ctl bg-tint-soft px-3" : ""}`}>
                <Place place={r.place} />
                <LevelPlant index={r.level} size={44} />
                <div className="min-w-0 flex-1 basis-24"><h3 className="[overflow-wrap:anywhere]">{who(r)}</h3><p className="text-sm text-muted">{r.place ? <><strong className="text-ink tabular-nums">{num(r.xp)} XP</strong>, {LEVELS[r.level][1]}{r.weeks > 1 && `, ${r.weeks} active weeks in a row`}{r.week && <span className="block">{weekText(r.week)}</span>}</> : "No XP yet"}</p></div>
                {r.badges.length > 0 && <ul className="order-last flex basis-full flex-wrap gap-1 pl-12 sm:order-none sm:basis-auto sm:pl-0" aria-label="Achievements">{BADGES.filter((b) => r.badges.includes(b.name)).map((b) => <li key={b.name} title={`${b.name}: ${b.how}`} className="grid h-8 w-8 place-items-center rounded-full border border-highlight bg-note"><Art name={b.art} size={19} /><span className="sr-only">{b.name}</span></li>)}</ul>}
                {!r.me && <Cheer p={r} sent={board.cheered[r.id]} />}
              </li>
            ))}
          </ol>
          {!shown.length && <p className="text-muted">Nobody has that name.</p>}
          {shown.length < found.length && <button className="btn btn-soft mt-4" onClick={() => setAll(true)}>Show all {found.length}</button>}
        </section>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-1">
          <section className="rounded-card border border-line bg-info p-5 sm:p-6" aria-labelledby="ch">
            <h2 id="ch">Cheers for you</h2>
            {board.cheers.length ? (
              <ul className="mt-3 flex flex-wrap gap-2">{board.cheers.map((c, i) => <li key={i} className="rounded-ctl bg-white px-3.5 py-2.5"><strong className="block">{CHEERS[c.kind] ?? "Well done!"}</strong><span className="text-sm text-muted">{c.from}, {day(c.day)}</span></li>)}</ul>
            ) : <p className="mt-2">When a colleague sends you a cheer, you'll find it here. Only you can see them.</p>}
          </section>
          <section className="rounded-card border border-line bg-note p-5 sm:p-6" aria-labelledby="mo">
            <h2 id="mo">Worth celebrating</h2>
            {board.moments.length ? (
              <ul className="mt-3 space-y-2">{board.moments.map((m) => (
                <li key={m.id + m.win} className="flex items-center gap-3 rounded-ctl bg-white px-3 py-2.5">
                  {m.win.startsWith("level") ? <LevelPlant index={+m.win.slice(6)} size={34} /> : <Art name={BADGES.find((b) => m.win === `badge:${b.name}`)?.art ?? "sun"} size={34} />}
                  <span className="min-w-0 grow [overflow-wrap:anywhere]"><strong>{m.mine ? "You" : m.name}</strong> {m.mine ? winText(m.win).replace(/^was/, "were") : winText(m.win)}<span className="block text-sm text-muted">{day(m.day)}</span></span>
                </li>
              ))}</ul>
            ) : <p className="mt-2">New levels and achievements show up here for two weeks.</p>}
          </section>
        </div>
      </div>
    </>
  );
}
