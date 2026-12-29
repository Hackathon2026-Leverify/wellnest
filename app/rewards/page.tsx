"use client";
import { useState } from "react";
import Link from "next/link";
import { Art } from "@/components/art";
import { Scene } from "@/components/garden/scene";
import { Bar, Modal, PageHead, Sample } from "@/components/ui";
import { fmtDay } from "@/lib/dates";
import { PLANTS, STAGES, viewGarden } from "@/lib/garden";
import { aLevel, badges, levelOf, REWARDS, weekStreak } from "@/lib/rewards";
import { redeem, totals, useApp } from "@/lib/store";

export default function Rewards() {
  const s = useApp();
  const t = totals(s);
  const [ask, setAsk] = useState<(typeof REWARDS)[number] | null>(null);
  const level = levelOf(t.earned), next = level.next;
  const weeks = weekStreak(s);
  const garden = viewGarden(s);
  const sampleBadges = s.ledger.some((l) => l.sample);
  return (
    <>
      <PageHead title="Rewards & Achievements">XP reflects time you gave yourself, never job performance. It sets your place on the leaderboard, and it never expires.</PageHead>
      <section className="grid gap-7 rounded-card dusk bg-primary p-6 text-white sm:p-9 md:grid-cols-2">
        <div><p className="text-tint-soft">Your XP</p><p className="font-display text-6xl font-semibold tabular-nums">{t.earned.toLocaleString("en-GB")}</p>
          <p className="mt-3"><strong>{t.wellbeing}</strong> Wellbeing and <strong>{t.development}</strong> Development.{s.settings.examples && <> You have <strong>{t.balance}</strong> left to spend.</>}</p></div>
        <div><p className="text-tint-soft">Your level</p><p className="font-display text-3xl">{level.name}</p>
          <div className="mt-3"><Bar value={t.earned - level.from} max={next ? next.at - level.from : 1} label="Progress to next stage" /></div>
          <p className="mt-2 text-tint-soft">{next ? `${next.left} XP more to become ${aLevel(next.name)}.${s.settings.examples ? " Spending doesn't set you back." : ""}` : "You've reached the final stage."}</p>
          <p className={weeks ? "badge mt-4" : "mt-4"}>{weeks ? `${weeks} ${weeks === 1 ? "week" : "weeks"} in a row with two or more active days` : "Two active days make an active week."}</p><p className="mt-2 text-tint-soft">Days off don't break it.</p></div>
      </section>
      <section className="mt-9" aria-labelledby="bd"><h2 id="bd" className="mb-4">Achievements</h2>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{badges(s).map((b) => { const ok = b.now >= b.goal; return (
          <li key={b.name} className={`flex flex-col items-center rounded-card border border-line p-4 text-center ${ok ? "bg-tint-soft" : "bg-white"}`}><span className={ok ? "" : "opacity-40 grayscale"}><Art name={b.art} size={60} /></span><h3 className="mt-2">{b.name}</h3><p className="grow text-[.95rem]">{b.how}</p>
            {ok ? <p className="badge mt-2">Earned</p> : <div className="mt-3 w-full"><Bar value={b.now} max={b.goal} label={b.name} /><p className="mt-1 text-muted">{b.now} of {b.goal}</p></div>}</li>); })}</ul>
        {sampleBadges && <p className="mt-3 text-muted">Sample history counts toward these until you remove it.</p>}
      </section>
      <section className="mt-9 overflow-hidden rounded-card border border-line bg-white" aria-labelledby="gd">
        <Scene plants={garden.plants} label={`Your garden. ${PLANTS.map((p) => `${p.name}: ${STAGES[garden.plants[p.id].stage]}`).join(". ")}.`} />
        <div className="p-6 sm:p-8">
          <h2 id="gd" className="scroll-mt-80">Your garden is {garden.percent}% in bloom</h2>
          <p className="mt-1.5 max-w-2xl text-lg">{garden.percent ? "It grows by itself each time you complete an activity, anywhere in the app." : "Complete any activity in the app and the first sprout will appear here."} It never wilts.</p>
          <ul className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">{PLANTS.map((p) => { const v = garden.plants[p.id]; return (
            <li key={p.id}><div className="flex items-baseline justify-between gap-3"><h3>{p.name}</h3><span className="shrink-0 font-semibold text-primary">{STAGES[v.stage]}</span></div>
              <div className="mt-2"><Bar value={v.next ? v.done - v.from : 1} max={v.next ? v.next - v.from : 1} label={`${p.name}, progress to the next stage`} /></div>
              <p className="mt-1.5 text-muted">{v.done} {v.done === 1 ? "activity" : "activities"} done{v.next ? `, ${v.next - v.done} more to ${STAGES[v.stage + 1]}` : ""}</p>
              <p className="mt-0.5">Grows from {p.from.map((f, i) => <span key={f.href}>{i > 0 && " and "}<Link href={f.href} className="font-semibold text-primary underline underline-offset-4">{f.label}</Link></span>)}</p></li>); })}</ul>
          {sampleBadges && <p className="mt-6 text-muted">Sample history counts toward the garden until you remove it.</p>}
        </div>
      </section>
      {s.settings.examples && <section className="mt-9" aria-labelledby="ct"><div className="mb-4 flex flex-wrap items-center gap-3"><h2 id="ct">Spend your XP</h2><Sample>Demo catalogue. Nothing is ordered.</Sample></div>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{REWARDS.map((r) => (
          <li key={r.id} className="card flex flex-col"><div className="flex items-center gap-4"><Art name={r.art} size={52} /><div><h3>{r.title}</h3><p>{r.about}</p></div></div>
            <div className="mt-4 flex items-center justify-between gap-3"><span className="font-semibold tabular-nums">{r.cost} XP</span><button className="btn btn-soft" disabled={t.balance < r.cost} onClick={() => setAsk(r)} aria-label={`Choose ${r.title}`}>{t.balance < r.cost ? `${r.cost - t.balance} to go` : "Choose"}</button></div></li>))}</ul></section>}
      <section className="card mt-9" aria-labelledby="hs"><h2 id="hs">XP history</h2>
        {s.ledger.length || s.redeemed.length ? <div className="mt-3 max-h-96 overflow-y-auto" tabIndex={0} role="region" aria-label="XP history"><ul className="divide-y divide-line">
          {[...s.ledger.map((l) => ({ id: l.id, day: l.day, title: l.title, note: l.type === "wellbeing" ? "Wellbeing" : "Development", n: l.points, sample: l.sample })), ...s.redeemed.map((r) => ({ id: r.id, day: r.day, title: r.title, note: "Reward", n: -r.cost, sample: false }))].reverse().sort((a, b) => b.day.localeCompare(a.day)).slice(0, 60).map((x) => (
            <li key={x.id} className="flex justify-between gap-4 py-2.5"><span><strong>{x.title}</strong><span className="block text-muted">{fmtDay(x.day)}, {x.note}{x.sample ? ", sample" : ""}</span></span><span className="font-semibold tabular-nums">{x.n > 0 ? "+" : "−"}{Math.abs(x.n)}</span></li>))}
        </ul></div> : <p className="mt-2 text-muted">Complete an activity and it will be listed here.</p>}</section>
      {ask && <Modal title={`Choose "${ask.title}"?`} onClose={() => setAsk(null)}><p className="mt-3">This uses {ask.cost} XP and leaves you with {t.balance - ask.cost}. It's a demo, so nothing will be ordered or sent.</p><div className="mt-5 flex gap-2"><button className="btn btn-main" onClick={() => { redeem(ask.id, ask.title, ask.cost); setAsk(null); }}>Use {ask.cost} XP</button><button className="btn btn-text" onClick={() => setAsk(null)}>Not now</button></div></Modal>}
    </>
  );
}
