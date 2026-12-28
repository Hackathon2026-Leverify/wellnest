"use client";
import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Droplets, Palette, Sparkles } from "lucide-react";
import { useStart } from "@/components/activity";
import { FIND_ART } from "@/components/garden/plants";
import { GuidePanel, MomentPanel, PlantPanel, StylePanel } from "@/components/garden/panels";
import { Scene } from "@/components/garden/scene";
import "@/components/garden/garden.css";
import { useToday } from "@/components/shell";
import { Sample } from "@/components/ui";
import { getActivity } from "@/lib/activities";
import { DISCOVERIES, foundIds, GARDEN_STEPS, getPlant, insights, lightNow, PLANTS, STAGES, viewGarden, waitingFinds } from "@/lib/garden";
import { discover, toast, useApp, waterPlants } from "@/lib/store";
import type { PlantId } from "@/lib/types";

type Open = { kind: "plant"; id: PlantId } | { kind: "moment" | "guide" | "style" } | null;
const ORDER: PlantId[] = ["focus", "connection", "balance", "recovery", "awareness"];
const DOT: Record<PlantId, string> = { focus: "#62b996", connection: "#efb8d3", balance: "#8fd6dc", recovery: "#d9c8f5", awareness: "#f3e6a0" };

export default function Garden() {
  const s = useApp();
  const today = useToday();
  const { start, player } = useStart();
  const [open, setOpen] = useState<Open>(null);
  const [spot, setSpot] = useState("path");
  const [pouring, setPouring] = useState<Partial<Record<PlantId, number>>>({});
  const [whisper, setWhisper] = useState<{ id: PlantId; text: string } | null>(null);
  const [card, setCard] = useState<string | null>(null);
  const [hour, setHour] = useState(() => new Date().getHours());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { const t = setInterval(() => setHour(new Date().getHours()), 60_000); return () => { clearInterval(t); clearTimeout(timer.current); }; }, []);

  const g = s.garden, view = viewGarden(s);
  const finds = foundIds(s, view), glimmers = waitingFinds(s, view);
  const fish = Math.min(5, g.restDays.length + g.sessions.filter((x) => x.rested).length + (view.plants.balance.stage >= 3 ? 1 : 0));
  const focus = open?.kind === "plant" ? open.id : null;

  const water = (ids: PlantId[]) => {
    const grew = ids.filter((id) => view.plants[id].waiting > 0);
    setPouring(Object.fromEntries(ids.map((id) => [id, Date.now()])));
    clearTimeout(timer.current);
    // The water lands first, then the plant grows.
    timer.current = setTimeout(() => { waterPlants(ids); if (grew.length) toast(grew.length === 1 ? `The ${getPlant(grew[0]).name} took it in` : "Your garden is growing"); timer.current = setTimeout(() => setPouring({}), 1800); }, 1100);
  };
  const waterOne = (id: PlantId) => {
    water([id]);
    const w = getPlant(id).whispers;
    setWhisper((old) => ({ id, text: w[old?.id === id ? (w.indexOf(old.text) + 1) % w.length : new Date().getDate() % w.length] }));
  };
  const go = (id: PlantId) => { setOpen({ kind: "plant", id }); setCard(null); if (whisper?.id !== id) setWhisper(null); };
  const step = (n: number) => go(ORDER[((focus ? ORDER.indexOf(focus) : n > 0 ? -1 : 0) + n + ORDER.length) % ORDER.length]);
  const find = (id: string) => { discover(id); setCard(id); };
  const found = card ? DISCOVERIES.find((d) => d.id === card) : null;
  const notes = insights(s, today);
  const wait = ORDER.filter((id) => view.plants[id].waiting > 0);

  return (
    <div className="g-page">
      <div className="g-view">
        <Scene g={g} view={view} light={lightNow(g.light, hour)} fish={fish} finds={finds} waiting={glimmers.map((d) => d.id)} focus={focus} pouring={pouring} spot={spot} decorating={open?.kind === "style"} panel={!!open} onPlant={go} onFind={find} onSpot={setSpot} />

        <header className={`${open ? "max-[899px]:hidden" : ""} pointer-events-none absolute left-3 top-3 z-[4] max-w-[min(27rem,calc(100%-1.5rem))] sm:left-5 sm:top-5`}>
          <div className="g-glass pointer-events-auto px-5 py-4">
            <h1 className="!text-[clamp(1.5rem,1.2rem+1.1vw,2.1rem)] break-words">{g.name.trim() || `${s.profile.name}'s garden`}</h1>
            <p className="g-quiet mt-0.5">{STAGES[view.stage]}{view.next !== null ? `, on its way to ${STAGES[view.stage + 1]}` : ", fully grown"}</p>
            <div className="mt-2.5 flex gap-1.5" aria-hidden="true">{STAGES.map((n, i) => { const a = GARDEN_STEPS[i], b = GARDEN_STEPS[i + 1]; const part = i < view.stage || b === undefined ? (i <= view.stage ? 1 : 0) : i === view.stage ? Math.max(0.06, (view.total - a) / (b - a)) : 0; return <i key={n} className="h-2 grow overflow-hidden rounded-full bg-[#24524a]"><i className="block h-full rounded-full bg-[#cdeee4]" style={{ width: `${part * 100}%` }} /></i>; })}</div>
          </div>
          <div className="pointer-events-auto mt-2 flex flex-wrap gap-2">
            <button className="btn g-glass !rounded-full" aria-pressed={open?.kind === "moment"} onClick={() => setOpen({ kind: "moment" })}><Sparkles size={18} aria-hidden="true" />{g.moments.some((m) => m.day === today) ? "Moment enjoyed" : "Garden Moment"}</button>
            <button className="btn g-glass !rounded-full" aria-pressed={open?.kind === "guide"} onClick={() => setOpen({ kind: "guide" })}><BookOpen size={18} aria-hidden="true" />{finds.length}<span className="sr-only"> discoveries, open the field guide</span></button>
            <button className="btn g-glass !rounded-full" aria-pressed={open?.kind === "style"} onClick={() => setOpen({ kind: "style" })}><Palette size={18} aria-hidden="true" /><span className="max-sm:sr-only">Customise</span></button>
          </div>
        </header>

        {found && (
          <section role="status" className="g-glass pop absolute inset-x-3 bottom-24 z-[6] mx-auto flex max-w-md items-center gap-4 p-5 sm:bottom-28">
            <svg viewBox="-34 -34 68 68" width="84" height="84" aria-hidden="true" className="shrink-0">{FIND_ART[found.id]}</svg>
            <div><h2 className="!text-xl">{found.name}</h2><p className="mt-1">{found.note}</p><button className="btn btn-soft mt-3" onClick={() => setCard(null)}>Keep exploring</button></div>
          </section>
        )}

        <nav aria-label="Garden areas" className={`g-dock ${open ? "max-[899px]:hidden min-[900px]:!right-[410px]" : ""}`}>
          <div className="g-glass flex max-w-full items-center gap-0.5 overflow-x-auto !rounded-full p-1.5 [scrollbar-width:none]">
            <button className="btn btn-text w-11 shrink-0 !px-0" aria-label="Previous area" onClick={() => step(-1)}><ChevronLeft size={20} /></button>
            {ORDER.map((id) => <button key={id} aria-pressed={focus === id} aria-label={`${getPlant(id).name}, ${STAGES[view.plants[id].stage]}${view.plants[id].waiting ? ", ready to water" : ""}`} className={`btn shrink-0 !px-3 ${focus === id ? "bg-[#cdeee4] text-[#0a2f29]" : "btn-text"}`} onClick={() => go(id)}>{view.plants[id].waiting ? <Droplets size={16} aria-hidden="true" style={{ color: focus === id ? undefined : "#9fe3e6" }} /> : <i className="h-2.5 w-2.5 rounded-full" style={{ background: DOT[id] }} />}{getPlant(id).name.split(" ")[0]}</button>)}
            <button className="btn btn-text w-11 shrink-0 !px-0" aria-label="Next area" onClick={() => step(1)}><ChevronRight size={20} /></button>
            {wait.length > 0 && !open && <button className="btn btn-main shrink-0" onClick={() => water(wait)}><Droplets size={18} aria-hidden="true" />Water all</button>}
          </div>
        </nav>

        {open?.kind === "plant" && <PlantPanel key={open.id} id={open.id} view={view} today={today} whisper={whisper?.id === open.id ? whisper.text : ""} onWater={() => waterOne(open.id)} onStart={start} onClose={() => setOpen(null)} />}
        {open?.kind === "moment" && <MomentPanel key={today} today={today} onDone={(id) => { toast(`A drop of care for the ${getPlant(id).name}`); go(id); }} onClose={() => setOpen(null)} />}
        {open?.kind === "guide" && <GuidePanel view={view} onClose={() => setOpen(null)} />}
        {open?.kind === "style" && <StylePanel view={view} spot={spot} setSpot={setSpot} onClose={() => setOpen(null)} />}
      </div>

      <div className="mx-auto max-w-[1160px] px-4 pb-32 pt-12 sm:px-6 lg:px-8 lg:pb-16">
        <section aria-labelledby="gi">
          <h2 id="gi" className="!text-3xl">What the garden noticed</h2>
          <p className="g-quiet mt-2 max-w-2xl">Only from what you logged here in the last 14 days. It can't tell how you feel, and doesn't try to.</p>
          {notes.length ? (
            <ul className="mt-6 divide-y divide-[#1c4840]">
              {notes.map((n) => {
                const a = n.tryId ? getActivity(n.tryId) : undefined;
                return (
                  <li key={n.id} className="grid gap-x-8 gap-y-2 py-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
                    <div><p className="font-display text-xl leading-snug">{n.saw}</p>{n.sample && <p className="mt-2"><Sample>{n.id === "signal" ? "Simulated. Your computer isn't monitored" : "Includes sample history"}</Sample></p>}</div>
                    <div><p className="g-quiet">{n.maybe}</p>{a && <button className="btn btn-soft mt-3 text-left" onClick={() => start(a)}>{n.tryText}</button>}</div>
                  </li>
                );
              })}
            </ul>
          ) : <p className="mt-6">Nothing to show yet. A few logged activities are enough, and there's no rush.</p>}
        </section>
        <section className="mt-12 grid gap-x-10 gap-y-6 md:grid-cols-3" aria-label="How the garden works">
          <div><h3>It never wilts</h3><p className="g-quiet mt-1.5">Holidays, sick days and quiet weeks change nothing. Growth waits until you're back.</p></div>
          <div><h3>More isn't better</h3><p className="g-quiet mt-1.5">Each plant takes in one day of care a day. Long hours and extra tasks don't speed it up.</p></div>
          <div><h3>It's only yours</h3><p className="g-quiet mt-1.5">There are no rankings. It's saved in this browser, and your employer can't see it through this app.</p></div>
        </section>
      </div>
      {player}
    </div>
  );
}
