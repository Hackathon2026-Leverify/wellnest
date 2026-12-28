"use client";
import { useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { Library } from "@/components/activity";
import { Bar, FieldError, PageHead } from "@/components/ui";
import { INTERESTS } from "@/lib/activities";
import { ROADMAPS } from "@/lib/roadmaps";
import { setProfile, toggleIn, uid, update, useApp } from "@/lib/store";

export default function Development() {
  const s = useApp();
  const chosen = s.profile.interests;
  const maps = [...ROADMAPS].sort((a, b) => +chosen.includes(b.interest) - +chosen.includes(a.interest));
  const [open, setOpen] = useState(maps[0].id);
  const [goal, setGoal] = useState("");
  const [area, setArea] = useState(INTERESTS[0]);
  const [err, setErr] = useState("");
  const map = ROADMAPS.find((m) => m.id === open)!;
  const doneIn = (m: (typeof ROADMAPS)[number]) => m.steps.filter((x) => s.roadmap.includes(x.id)).length;
  return (
    <>
      <PageHead title="Personal Development">Pick what you want to get better at, then practise it in small, real situations.</PageHead>
      <section className="card" aria-labelledby="in">
        <h2 id="in">Your interests</h2>
        <div className="mt-3 flex flex-wrap gap-2">{INTERESTS.map((i) => <button key={i} className="chip" aria-pressed={chosen.includes(i)} onClick={() => setProfile({ interests: chosen.includes(i) ? chosen.filter((x) => x !== i) : [...chosen, i] })}>{i}</button>)}</div>
        <label htmlFor="cg" className="mt-5 block font-semibold">Career direction (optional)</label>
        <input id="cg" className="field mt-1.5 max-w-xl" maxLength={120} value={s.profile.careerGoal} onChange={(e) => setProfile({ careerGoal: e.target.value })} placeholder="Lead a small team within two years" />
        <p className="mt-2 text-muted">Saved as you type. Interests shape your daily missions.</p>
      </section>
      <section className="mt-5 grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]" aria-label="Learning roadmaps">
        <ul className="grid content-start gap-2">
          {maps.map((m) => (
            <li key={m.id}><button aria-pressed={open === m.id} onClick={() => setOpen(m.id)} className={`w-full rounded-card border border-line p-4 text-left ${open === m.id ? "bg-primary text-white" : "bg-white hover:bg-tint-soft"}`}>
              <strong className="font-display text-lg font-semibold">{m.title}</strong><span className={`block ${open === m.id ? "text-tint-soft" : "text-muted"}`}>{doneIn(m)} of {m.steps.length} steps</span></button></li>
          ))}
        </ul>
        <div className="card">
          <h2>{map.title}</h2>
          <p className="mb-4 mt-1 text-muted">{map.about}</p>
          <Bar value={doneIn(map)} max={map.steps.length} label={`${map.title} progress`} />
          <ol className="mt-4 divide-y divide-line">
            {map.steps.map((x) => {
              const on = s.roadmap.includes(x.id);
              return <li key={x.id}><button role="checkbox" aria-checked={on} onClick={() => toggleIn("roadmap", x.id)} className="flex min-h-14 w-full items-start gap-3.5 rounded-xl py-3 text-left hover:bg-tint-soft">
                <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${on ? "border-secondary bg-secondary text-white" : "border-edge"}`}>{on && <Check size={16} />}</span>
                <span><strong className="block">{x.title}</strong>{x.how}</span></button></li>;
            })}
          </ol>
        </div>
      </section>
      <section className="card mt-5" aria-labelledby="gl">
        <h2 id="gl">Your goals</h2>
        <form noValidate className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); if (goal.trim().length < 4) return setErr("Describe the goal in a few words."); update((x) => ({ ...x, goals: [{ id: uid(), text: goal.trim(), area, done: false }, ...x.goals] })); setGoal(""); }}>
          <label className="block font-semibold">Goal<input className="field mt-1 font-normal" maxLength={140} value={goal} aria-invalid={!!err} aria-describedby="ge" onChange={(e) => { setGoal(e.target.value); setErr(""); }} placeholder="Run one workshop by March" /></label>
          <label className="block font-semibold">Area<select className="field mt-1 font-normal" value={area} onChange={(e) => setArea(e.target.value)}>{INTERESTS.map((i) => <option key={i}>{i}</option>)}</select></label>
          <button className="btn btn-main">Add goal</button>
        </form>
        <FieldError id="ge">{err}</FieldError>
        {s.goals.length ? (
          <ul className="mt-4 divide-y divide-line">{s.goals.map((g) => (
            <li key={g.id} className="flex items-center gap-3 py-2">
              <button role="checkbox" aria-checked={g.done} aria-label={g.text} className="grid h-11 w-11 shrink-0 place-items-center" onClick={() => update((x) => ({ ...x, goals: x.goals.map((y) => (y.id === g.id ? { ...y, done: !y.done } : y)) }))}><span className={`grid h-7 w-7 place-items-center rounded-full border-2 ${g.done ? "border-secondary bg-secondary text-white" : "border-edge"}`}>{g.done && <Check size={16} />}</span></button>
              <span className="grow"><span className={g.done ? "text-muted line-through" : "font-semibold"}>{g.text}</span><span className="block text-muted">{g.area}</span></span>
              <button className="btn btn-text w-11 !px-0" aria-label={`Delete goal: ${g.text}`} onClick={() => update((x) => ({ ...x, goals: x.goals.filter((y) => y.id !== g.id) }))}><Trash2 size={18} /></button>
            </li>
          ))}</ul>
        ) : <p className="mt-4 text-muted">No goals yet. One is plenty.</p>}
      </section>
      <Library cats={["development"]} title="Practise something today" />
    </>
  );
}
