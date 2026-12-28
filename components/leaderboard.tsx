"use client";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, Check, Heart } from "lucide-react";
import { BADGES, CHEERS, winText, type Leaderboard, type Standing, type Top } from "@/lib/leaderboard";
import { sendCheer } from "@/lib/leaderboard-actions";
import { fmtDay } from "@/lib/dates";
import { LEVELS } from "@/lib/rewards";
import { hasSample, setBoard, toast, useApp } from "@/lib/store";
import { Art } from "./art";
import { LevelPlant } from "./journey";
import { PageHead } from "./ui";

const DOWN = "The leaderboard can't be reached right now. Try again in a minute.";
const day = (d: string) => fmtDay(d, { day: "numeric", month: "short" });
const num = (n: number) => n.toLocaleString("en-GB");
const nth = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
const who = (r: Standing) => <>{r.name}{r.me && <span className="font-semibold text-primary"> (you)</span>}</>;

function Place({ place }: { place: number | null }) {
  const look = place === 1 ? "bg-highlight" : place === 2 ? "bg-violet-tint" : place === 3 ? "bg-tint" : "bg-page";
  return <span className={`grid h-9 min-w-9 shrink-0 place-items-center rounded-full px-1.5 font-bold tabular-nums ${look}`}>{place ? <><span aria-hidden="true">{place}</span><span className="sr-only">{nth(place)} place</span></> : <><span aria-hidden="true">–</span><span className="sr-only">No place yet</span></>}</span>;
}

/** The home page card: the first three, then fourth, fifth and you. */
export function TopFive({ top }: { top: Top | "down" }) {
  const s = useApp();
  const head = <div className="flex items-center justify-between gap-3"><h2 id="lb">Leaderboard</h2><Link href="/leaderboard" className="btn btn-text -mr-2">See everyone<ArrowRight size={16} aria-hidden="true" /></Link></div>;
  if (top === "down") return <section className="card mt-5" aria-labelledby="lb">{head}<p className="mt-1">{DOWN}</p></section>;
  const { rows, me, ahead, tied } = top;
  const line = !me?.place ? "Complete a mission to get your place."
    : !ahead ? (tied ? "You share 1st place." : "You're in 1st place.")
    : `You're ${tied ? "level in" : "in"} ${nth(me.place)} place, ${num(ahead.by)} XP behind ${ahead.name}.`;
  return (
    <section className="card mt-5" aria-labelledby="lb">
      {head}
      <p className="text-muted"><strong className="text-ink">{line}</strong>{hasSample(s) && " Sample history isn't counted."}</p>
      {rows.length > 0 && <ol className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
        {rows.map((r, i) => i < 3 ? (
          <li key={r.id} className={`flex min-w-0 flex-col items-center gap-2 rounded-ctl p-3 text-center sm:flex-row sm:gap-3.5 sm:p-4 sm:text-left ${i === 0 ? "bg-note" : i === 1 ? "bg-info" : "bg-tint-soft"}`}>
            <Place place={r.place} />
            <span className="hidden md:block"><LevelPlant index={r.level} size={48} /></span>
            <span className="min-w-0 max-w-full"><strong className="line-clamp-2 [overflow-wrap:anywhere]">{who(r)}</strong><span className="block text-sm text-muted">{LEVELS[r.level][1]}</span><span className="block font-semibold tabular-nums">{num(r.xp)} XP</span></span>
          </li>
        ) : (
          <li key={r.id} className={`col-span-3 flex items-center gap-3 rounded-ctl px-3 py-2 sm:px-4 ${r.me ? "bg-tint-soft" : ""}`}>
            <Place place={r.place} /><strong className="min-w-0 grow truncate">{who(r)}</strong><span className="hidden text-muted sm:block">{LEVELS[r.level][1]}</span><span className="shrink-0 font-semibold tabular-nums">{num(r.xp)} XP</span>
          </li>
        ))}
      </ol>}
    </section>
  );
}

function Cheer({ p, sent }: { p: Standing; sent?: string }) {
  const [open, setOpen] = useState(false);
  const [busy, go] = useTransition();
  if (sent) return <p className="flex min-h-11 items-center gap-2 font-semibold text-primary"><Check size={18} aria-hidden="true" /><span className="max-sm:sr-only">{CHEERS[sent]}</span></p>;
  const send = (kind: string) => go(async () => {
    const r = await sendCheer(p.id, kind).catch(() => "down" as const);
    toast(r === "sent" ? `Your cheer is on its way to ${p.name}.` : r === "already" ? `You've already cheered ${p.name} today.` : r === "no" ? "That cheer couldn't be sent. Load the page again." : DOWN);
    if (r !== "down") setOpen(false);
  });
  if (!open) return <button className="btn btn-soft max-sm:w-11 max-sm:!px-0" aria-label={`Send ${p.name} a cheer`} onClick={() => setOpen(true)}><Heart size={17} aria-hidden="true" /><span className="max-sm:hidden">Cheer</span></button>;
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
      <PageHead title="Leaderboard">Everyone with a DeskBloom account, ranked by the XP they've earned. Colleagues see your name, level, XP, achievements and longest run of active weeks.</PageHead>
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
                <div className="min-w-0 flex-1 basis-24"><h3 className="[overflow-wrap:anywhere]">{who(r)}</h3><p className="text-sm text-muted">{r.place ? <><strong className="text-ink tabular-nums">{num(r.xp)} XP</strong>, {LEVELS[r.level][1]}{r.weeks > 0 && `, ${r.weeks} active weeks in a row`}</> : "No XP yet"}</p></div>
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
