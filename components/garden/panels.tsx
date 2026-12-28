"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Droplets, Lock, Moon, Timer, X } from "lucide-react";
import { fmtDay } from "@/lib/dates";
import { BLOOMS, DECORATIONS, DISCOVERIES, foundIds, getMoment, getPlant, ideasFor, LIGHTS, momentFor, SPOTS, STAGES, type GardenView } from "@/lib/garden";
import { crisis, CRISIS_REPLY } from "@/lib/safety";
import { endSession, finishMoment, placeDecoration, setGarden, startSession, toggleRestDay, useApp } from "@/lib/store";
import type { Activity, PlantId } from "@/lib/types";
import { Choice } from "../ui";
import { DECOR_ART, FIND_ART } from "./plants";
import { useSessionMinutes } from "./session";

export function Panel({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { head.current?.focus({ preventScroll: true }); }, [title]);
  return (
    <aside className="g-panel g-glass" aria-label={title} onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
      <div className="flex items-start justify-between gap-3"><h2 ref={head} tabIndex={-1} className="!text-2xl outline-none">{title}</h2><button className="btn btn-text -mr-2 -mt-2 w-11 shrink-0 !px-0" aria-label="Close panel" onClick={onClose}><X size={20} /></button></div>
      {children}
    </aside>
  );
}

const Steps = ({ stage, label }: { stage: number; label: string }) => (
  <ol className="mt-3 grid grid-cols-5 gap-1.5" aria-label={label}>
    {STAGES.map((s, i) => <li key={s} aria-current={i === stage ? "step" : undefined} className="text-center text-sm"><i className="mb-1.5 block h-2 rounded-full" style={{ background: i <= stage ? "#cdeee4" : "#24524a" }} /><span className={i === stage ? "font-semibold" : "g-quiet"}>{s}</span></li>)}
  </ol>
);
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

function SessionBox() {
  const g = useApp().garden;
  const live = useSessionMinutes();
  return (
    <section className="mt-6 rounded-2xl bg-[#0d352f] p-4" aria-labelledby="fs">
      <h3 id="fs" className="flex items-center gap-2"><Timer size={18} aria-hidden="true" />Focus session</h3>
      {live ? <>
        <p className="mt-2 font-display text-3xl tabular-nums" role="timer">{live.mins} min</p>
        <p className="g-quiet">You can leave this page. The timer keeps going.</p>
        <div className="mt-3 flex flex-wrap gap-2"><button className="btn btn-main" onClick={() => endSession(true)}>End with a break</button><button className="btn btn-text" onClick={() => endSession(false)}>Just end it</button></div>
      </> : <>
        <p className="g-quiet mt-1.5">A timer you start yourself. It suggests a pause when the time is up. Longer sessions don't grow the tree any faster.</p>
        <div className="mt-3"><Choice label="Suggest a pause after" options={[25, 50, 90].map((v) => ({ value: v, label: `${v} min` }))} value={g.sessionMins} onChange={(sessionMins) => setGarden({ sessionMins })} /></div>
        <button className="btn btn-main mt-3" onClick={startSession}>Start session</button>
      </>}
    </section>
  );
}
function RestBox({ today }: { today: string }) {
  const on = useApp().garden.restDays.includes(today);
  return (
    <section className="mt-6 rounded-2xl bg-[#0d352f] p-4" aria-labelledby="rd">
      <h3 id="rd" className="flex items-center gap-2"><Moon size={18} aria-hidden="true" />Rest day</h3>
      <p className="g-quiet mt-1.5">{on ? "Enjoy it. Break suggestions are off until tomorrow, and the pond has everything it needs." : "Taking today off? It counts as care for the pond, the same as any activity."}</p>
      <button className={`btn mt-3 ${on ? "btn-text" : "btn-main"}`} aria-pressed={on} onClick={toggleRestDay}>{on ? "Undo rest day" : "Today is a rest day"}</button>
    </section>
  );
}

export function PlantPanel({ id, view, today, whisper, onWater, onStart, onClose }: { id: PlantId; view: GardenView; today: string; whisper: string; onWater: () => void; onStart: (a: Activity) => void; onClose: () => void }) {
  const s = useApp();
  const p = getPlant(id), v = view.plants[id];
  const ideas = ideasFor(s, id, today);
  return (
    <Panel title={p.name} onClose={onClose}>
      <p className="g-quiet mt-1 font-semibold">{p.dimension}</p>
      <p className="mt-2">{p.about}</p>
      <Steps stage={v.stage} label={`${p.name} growth`} />
      <p className="mt-3">{v.next === null ? `${days(v.shown)} of care. It's fully grown, and will stay that way.` : `${days(v.shown)} of care so far. ${STAGES[v.stage + 1]} comes after ${v.next} more, whenever that is.`}</p>
      <button className="btn btn-main mt-4 w-full" onClick={onWater}><Droplets size={18} />{p.water}{v.waiting ? `, ${days(v.waiting)} of growth ready` : ""}</button>
      {whisper && <blockquote role="status" className="pop mt-4 rounded-2xl bg-[#d9c8f5] p-4 font-display text-lg leading-snug text-[#221a38]">{whisper}</blockquote>}
      {id === "focus" && <SessionBox />}
      {id === "balance" && <RestBox today={today} />}
      <h3 className="mt-6">Care for it today, if you'd like</h3>
      <ul className="mt-2 space-y-2">
        {ideas.map((a) => <li key={a.id}><button className="btn btn-soft w-full !justify-between !rounded-2xl text-left" onClick={() => onStart(a)}><span>{a.title}</span><span className="g-quiet shrink-0 font-normal">{a.mins} min</span></button></li>)}
        {!ideas.length && <li className="g-quiet">You've done everything here today.</li>}
      </ul>
      <p className="g-quiet mt-4">Grows with: {p.fedBy} One day of care is the most it takes in a day.</p>
    </Panel>
  );
}

/** Breathing or looking away: forty seconds, and it can be ended at any point. */
function Quiet({ kind, onDone }: { kind: "breathe" | "look"; onDone: () => void }) {
  const calm = useApp().settings.reduceMotion;
  const [t, setT] = useState<number | null>(null);
  const total = kind === "breathe" ? 40 : 20;
  const over = t !== null && t >= total;
  useEffect(() => {
    if (t === null || over) return;
    const h = setTimeout(() => setT(t + 1), 1000);
    return () => clearTimeout(h);
  }, [t, over]);
  const word = t === null ? "Ready when you are" : over ? "That's it" : kind === "look" ? "Take your time" : t % 10 < 4 ? "Breathe in" : "Breathe out";
  return (
    <div className="mt-5 text-center">
      <div className="relative mx-auto grid h-44 w-44 place-items-center" aria-hidden="true">
        <i className={`absolute inset-0 rounded-full bg-[#2b7b74] ${t !== null && !over && kind === "breathe" && !calm ? "g-breath" : ""}`} /><i className="absolute inset-9 rounded-full bg-[#0d352f]" />
        <span className="relative font-display text-2xl tabular-nums">{t === null || over ? "" : kind === "breathe" ? (t % 10 < 4 ? 4 - (t % 10) : 10 - (t % 10)) : total - t}</span>
      </div>
      <p className="mt-3 font-display text-xl" aria-live="polite">{word}</p>
      {t === null ? <button className="btn btn-main mt-4" onClick={() => setT(0)}>Begin, {total} seconds</button> : <button className="btn btn-main mt-4" onClick={onDone}>{over ? "Finish" : "That's enough for me"}</button>}
    </div>
  );
}
export function MomentPanel({ today, onDone, onClose }: { today: string; onDone: (plant: PlantId) => void; onClose: () => void }) {
  const s = useApp();
  const [skip, setSkip] = useState(0);
  const [text, setText] = useState("");
  const [help, setHelp] = useState(false);
  const had = s.garden.moments.find((m) => m.day === today);
  const m = had ? getMoment(had.momentId) ?? momentFor(today) : momentFor(today, skip);
  const finish = (note = "") => {
    const heavy = crisis(note);
    finishMoment(m.id, note);
    setText("");
    if (heavy) setHelp(true); else onDone(m.plant);
  };
  if (help) return <Panel title="Before anything else" onClose={onClose}><p className="mt-3 whitespace-pre-line">{CRISIS_REPLY}</p><a className="btn btn-main mt-4" href="https://findahelpline.com" target="_blank" rel="noreferrer">Open findahelpline.com</a></Panel>;
  if (had) return <Panel title="Garden Moment" onClose={onClose}><p className="mt-3 flex items-center gap-2 font-semibold"><Check size={18} aria-hidden="true" />Enjoyed today: {m.title.toLowerCase()}</p><p className="g-quiet mt-2">That's all there is until tomorrow, and tomorrow's is optional too.</p></Panel>;
  return (
    <Panel title="Garden Moment" onClose={onClose}>
      <p className="g-quiet mt-1">One small thing, if you want it. Skipping changes nothing.</p>
      <h3 className="mt-5 !text-xl">{m.title}</h3>
      <p className="mt-1.5">{m.text}</p>
      {m.kind === "reflect" ? (
        <form className="mt-4" onSubmit={(e) => { e.preventDefault(); finish(text); }}>
          <label htmlFor="gm" className="font-semibold">Your words (optional)</label>
          <textarea id="gm" rows={3} maxLength={1000} className="field mt-1.5" value={text} onChange={(e) => setText(e.target.value)} />
          <p className="g-quiet mt-2 flex items-start gap-2"><Lock size={16} className="mt-1 shrink-0" aria-hidden="true" />Anything you write goes to your private journal in this browser.</p>
          <button className="btn btn-main mt-4">{text.trim() ? "Save and finish" : "I've thought about it"}</button>
        </form>
      ) : <Quiet key={m.id} kind={m.kind} onDone={() => finish()} />}
      <div className="mt-4 flex flex-wrap gap-1 border-t border-[#24524a] pt-3"><button className="btn btn-text" onClick={() => { setSkip(skip + 1); setText(""); }}>Show me another</button><button className="btn btn-text" onClick={onClose}>Not today</button></div>
    </Panel>
  );
}

const Tile = ({ children, dim }: { children: ReactNode; dim?: boolean }) => <svg viewBox="-34 -34 68 68" width="56" height="56" aria-hidden="true" className="g-swatch shrink-0" style={dim ? { filter: "brightness(0)", opacity: 0.45 } : undefined}>{children}</svg>;
export function GuidePanel({ view, onClose }: { view: GardenView; onClose: () => void }) {
  const s = useApp();
  const found = foundIds(s, view);
  return (
    <Panel title="Field guide" onClose={onClose}>
      <p className="mt-1">{found.length} of {DISCOVERIES.length} found. New finds glimmer in the garden and wait until you click them.</p>
      <ul className="mt-4 space-y-4">
        {DISCOVERIES.map((d) => {
          const got = found.includes(d.id), here = !got && d.ready(s, view);
          return (
            <li key={d.id} className="flex items-start gap-3"><Tile dim={!got}>{FIND_ART[d.id]}</Tile>
              <div><h3>{got ? d.name : here ? "Glimmering in the garden now" : "Not found yet"}</h3><p className="g-quiet">{got ? `${d.note} Found ${fmtDay(s.garden.found[d.id], { day: "numeric", month: "short" })}.` : here ? `Look near the ${getPlant(d.plant).name}.` : `${d.how}.`}</p></div></li>
          );
        })}
      </ul>
    </Panel>
  );
}

export function StylePanel({ view, spot, setSpot, onClose }: { view: GardenView; spot: string; setSpot: (id: string) => void; onClose: () => void }) {
  const s = useApp();
  const g = s.garden, found = foundIds(s, view).length;
  return (
    <Panel title="Make it yours" onClose={onClose}>
      <label htmlFor="gn" className="mt-4 block font-semibold">Garden name</label>
      <input id="gn" className="field mt-1.5" maxLength={32} value={g.name} placeholder={`${s.profile.name}'s garden`} onChange={(e) => setGarden({ name: e.target.value })} />
      <h3 className="mb-2 mt-5">Light</h3><Choice label="Light" options={[...LIGHTS]} value={g.light} onChange={(light) => setGarden({ light })} />
      <h3 className="mb-2 mt-5">Blossom colour</h3><Choice label="Blossom colour" options={[...BLOOMS]} value={g.bloom} onChange={(bloom) => setGarden({ bloom })} />
      <h3 className="mb-2 mt-5">Butterflies and fireflies</h3><Choice label="Butterflies and fireflies" options={[{ value: "on", label: "Show" }, { value: "off", label: "Hide" }]} value={g.wildlife ? "on" : "off"} onChange={(v) => setGarden({ wildlife: v === "on" })} />
      <h3 className="mb-2 mt-6">Decorations</h3>
      <p className="g-quiet mb-3">Pick a spot here or in the garden, then choose what goes there.</p>
      <Choice label="Spot" options={SPOTS.map((x) => ({ value: x.id, label: x.name }))} value={spot} onChange={setSpot} />
      <ul className="mt-4 grid grid-cols-2 gap-2">
        {DECORATIONS.map((d) => {
          const ok = d.ready(found, view), here = g.decor[spot] === d.id;
          const at = SPOTS.find((x) => g.decor[x.id] === d.id);
          return (
            <li key={d.id}><button disabled={!ok} aria-pressed={here} onClick={() => placeDecoration(spot, here ? null : d.id)} className={`flex h-full w-full flex-col items-center rounded-2xl p-3 text-center ${here ? "bg-[#d9c8f5] text-[#221a38]" : "bg-[#0d352f] enabled:hover:bg-[#1a4b42]"}`}>
              <svg viewBox="-90 -150 180 165" width="96" height="88" aria-hidden="true" className="g-swatch" style={{ "--water1": "#7fc9c9", ...(ok ? {} : { filter: "brightness(0)", opacity: 0.4 }) } as React.CSSProperties}>{DECOR_ART[d.id]}</svg>
              <strong className="mt-1">{d.name}</strong><span className={`text-sm ${here ? "" : "g-quiet"}`}>{!ok ? d.how : here ? "Here. Click to remove" : at ? `Now ${at.name.toLowerCase()}` : "Place here"}</span>
            </button></li>
          );
        })}
      </ul>
    </Panel>
  );
}
