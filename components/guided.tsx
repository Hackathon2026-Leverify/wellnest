"use client";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Check, Pause, Play } from "lucide-react";
import { MOVES, poseAt, stills } from "@/lib/moves";
import type { Activity } from "@/lib/types";
import { complete } from "@/lib/store";
import { Figure, useCalm, useClock } from "./mover";
import { Modal } from "./ui";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** The person on stage, with what to do right now written underneath. Shows still poses when motion is reduced. */
export function Stage({ id, step: i, playing, className = "" }: { id: string; step: number; playing: boolean; className?: string }) {
  const m = MOVES[id], step = m.steps[i];
  const calm = useCalm();
  const t = useClock(playing && !calm, `${id}${i}`);
  if (calm) return (
    <div className={`grid grid-cols-2 gap-1 overflow-hidden ${className}`}>
      {stills(step).map((x, k) => <div key={k} className="relative"><Figure move={m} step={step} t={x} label={`${step.text} Position ${k + 1}: ${poseAt(step, x).cue}`} /><Cue>{`${k + 1}. ${poseAt(step, x).cue}`}</Cue></div>)}
    </div>
  );
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <Figure move={m} step={step} t={t} label={`Animated person showing: ${step.text}`} />
      <Cue>{poseAt(step, t).cue}</Cue>
    </div>
  );
}
const Cue = ({ children }: { children: string }) => <p aria-hidden="true" className="absolute inset-x-2 bottom-3 mx-auto w-fit rounded-full bg-forest px-4 py-1.5 text-center font-display text-lg leading-tight text-white">{children}</p>;

/** Follow-along player: each step runs for its own time, then moves on by itself. */
export function GuidedPlayer({ a, indoorOnly, onClose }: { a: Activity; indoorOnly: boolean; onClose: () => void }) {
  const m = MOVES[a.id];
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(m.steps[0].secs);
  const [on, setOn] = useState(true);
  const [end, setEnd] = useState(false);
  const step = m.steps[i];
  const go = (n: number) => { setI(n); setLeft(m.steps[n].secs); setEnd(false); setOn(true); };
  useEffect(() => {
    if (!on || end) return;
    const h = setTimeout(() => {
      if (left > 1) setLeft(left - 1);
      else if (i < m.steps.length - 1) go(i + 1);
      else { setLeft(0); setEnd(true); setOn(false); }
    }, 1000);
    return () => clearTimeout(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, left, i, end]);
  return (
    <Modal title={a.title} onClose={onClose} wide>
      <Stage id={a.id} step={i} playing={on} className="mt-3 aspect-[5/4] max-h-[46dvh] w-full rounded-[24px]" />
      <div className="mt-3 flex gap-1.5" role="group" aria-label="Steps">
        {m.steps.map((s, k) => (
          <button key={k} aria-label={`Step ${k + 1}: ${s.text}`} aria-current={k === i ? "step" : undefined} onClick={() => go(k)} className="flex h-8 flex-1 items-center">
            <span className="h-2 w-full overflow-hidden rounded-full bg-oat"><i className="block h-full rounded-full bg-moss" style={{ width: `${k < i || end ? 100 : k > i ? 0 : (1 - left / s.secs) * 100}%` }} /></span>
          </button>
        ))}
      </div>
      <p className="font-display text-xl leading-snug" aria-live="polite">{step.text}</p>
      {step.feel && <p className="mt-1.5 flex items-center gap-2 text-soft"><i className="h-3 w-3 shrink-0 rounded-full bg-[#ff4d2e]/70" />You should feel it here: {step.feel.label.toLowerCase()}</p>}
      <div className="mt-4 flex items-center gap-2">
        <button className="btn btn-soft w-12 !px-0" aria-label="Previous step" disabled={!i} onClick={() => go(i - 1)}><ChevronLeft size={20} /></button>
        <button className="btn btn-soft min-w-32" onClick={() => (end ? go(0) : setOn(!on))}>{on ? <Pause size={18} /> : <Play size={18} />}{on ? "Pause" : end ? "Start over" : "Play"}</button>
        <button className="btn btn-soft w-12 !px-0" aria-label="Next step" disabled={i === m.steps.length - 1} onClick={() => go(i + 1)}><ChevronRight size={20} /></button>
        <span role="timer" className="ml-auto font-display text-2xl tabular-nums">{clock(left)}</span>
      </div>
      <button className="btn btn-main mt-4 w-full" onClick={() => { complete(a.id); onClose(); }}><Check size={18} />I've done this</button>
      <div className="mt-4 space-y-2">
        {indoorOnly && a.indoor && <p className="rounded-2xl bg-mist p-3"><strong>Indoor version:</strong> {a.indoor}</p>}
        {a.alt && <p><strong>Another way:</strong> {a.alt}</p>}
        {a.indoor && !indoorOnly && <p><strong>Indoors:</strong> {a.indoor}</p>}
        <p className="rounded-2xl bg-sand p-3"><strong>Take care:</strong> {a.safety ?? "Move within a comfortable range and stop if anything hurts."}</p>
      </div>
    </Modal>
  );
}

const AREAS = [
  { label: "Neck and shoulders", id: "desk-stretch", hint: "Tight from leaning toward a screen?" }, { label: "Back", id: "seated-twist", hint: "Been in one position too long?" }, { label: "Wrists", id: "wrist-reset", hint: "Lots of typing today?" },
  { label: "Legs", id: "leg-stretch", hint: "Legs gone stiff under the desk?" }, { label: "Eyes", id: "eye-rest", hint: "Eyes tired from close-up work?" }, { label: "Whole body", id: "stand-reset", hint: "Just need to get moving?" }, { label: "Strength", id: "chair-strength", hint: "Got eight minutes and a chair?" },
];
/** Large picker at the top of Physical Wellness: choose a body area and watch what to do. */
export function MoveWithMe({ get, onStart }: { get: (id: string) => Activity; onStart: (a: Activity) => void }) {
  const [k, setK] = useState(0);
  const [i, setI] = useState(0);
  const [on, setOn] = useState(true);
  const calm = useCalm();
  const area = AREAS[k], a = get(area.id), m = MOVES[area.id];
  // Stay on each step for a couple of full cycles, then show the next one.
  const dwell = useMemo(() => { const f = m.steps[i].frames; return f ? Math.max(6, f.reduce((n, x) => n + (x.move ?? 1.5) + (x.hold ?? 0), 0)) : 6; }, [m, i]);
  useEffect(() => {
    if (!on || calm) return;
    const h = setTimeout(() => setI((i + 1) % m.steps.length), dwell * 1000);
    return () => clearTimeout(h);
  }, [on, calm, i, dwell, m]);
  return (
    <section className="overflow-hidden rounded-[32px] bg-forest text-white" aria-labelledby="mw">
      <div className="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Stage id={area.id} step={i} playing={on} className="aspect-[5/4] w-full lg:aspect-auto lg:min-h-[430px]" />
        <div className="flex flex-col p-6 sm:p-8">
          <h2 id="mw" className="!text-3xl">Where do you feel it?</h2>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Body area">{AREAS.map((x, n) => <button key={x.id} aria-pressed={n === k} onClick={() => { setK(n); setI(0); setOn(true); }} className={`min-h-11 rounded-full px-4 font-semibold ${n === k ? "bg-[#f2c14e] text-ink" : "bg-white/12 text-white hover:bg-white/25"}`}>{x.label}</button>)}</div>
          <p className="mt-6 text-leaf">{area.hint}</p>
          <p className="font-display text-2xl leading-tight">{a.title}</p>
          <p className="mt-2 min-h-20" >{m.steps[i].text}</p>
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
            <button className="btn bg-white text-forest hover:bg-dew" onClick={() => onStart(a)}><Play size={18} />Follow along, {a.mins} min</button>
            {!calm && <button className="btn text-white hover:bg-white/15" onClick={() => setOn(!on)}>{on ? <Pause size={18} /> : <Play size={18} />}{on ? "Pause" : "Play"}</button>}
            <span className="ml-auto flex gap-1">{m.steps.map((s, n) => <button key={n} aria-label={`Show step ${n + 1}: ${s.text}`} aria-current={n === i ? "step" : undefined} onClick={() => setI(n)} className="grid h-11 w-7 place-items-center"><i className={`h-2.5 rounded-full ${n === i ? "w-6 bg-[#f2c14e]" : "w-2.5 bg-white/45"}`} /></button>)}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
