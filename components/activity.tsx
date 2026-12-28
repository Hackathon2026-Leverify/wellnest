"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, Pause, Play, ThumbsDown, ThumbsUp } from "lucide-react";
import { ACTIVITIES, CATS, pointsFor } from "@/lib/activities";
import { addMission, complete, doneToday, setFeedback, setMission, undoComplete, useApp } from "@/lib/store";
import { dayKey } from "@/lib/dates";
import type { Activity, Category } from "@/lib/types";
import { hasMove } from "@/lib/moves";
import { Art } from "./art";
import { GuidedPlayer } from "./guided";
import { MovePreview } from "./mover";
import { Choice, Modal } from "./ui";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Step-by-step player. The timer is only a guide: nobody has to finish it to complete the activity. */
export function Player({ a, onClose }: { a: Activity; onClose: () => void }) {
  const s = useApp();
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(a.mins * 60);
  const [run, setRun] = useState(false);
  const end = useRef(0);
  useEffect(() => {
    if (!run) return;
    end.current = Date.now() + left * 1000;
    const t = setInterval(() => {
      const n = Math.max(0, Math.round((end.current - Date.now()) / 1000));
      setLeft(n);
      if (!n) setRun(false);
    }, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);
  const last = i === a.steps.length - 1;
  return (
    <Modal title={a.title} onClose={onClose}>
      <p className="mt-1 text-muted">{a.desc}</p>
      {s.profile.indoorOnly && a.indoor ? <p className="mt-3 rounded-card bg-info p-3"><strong>Indoor version:</strong> {a.indoor}</p> : null}
      <div className="mt-5 rounded-card bg-tint-soft p-5">
        <p className="text-muted">Step {i + 1} of {a.steps.length}</p>
        <p className="mt-1 min-h-20 font-display text-xl leading-snug" aria-live="polite">{a.steps[i]}</p>
        <div className="mt-3 flex gap-2">
          <button className="btn btn-text" disabled={!i} style={{ opacity: i ? 1 : 0.4 }} onClick={() => setI(i - 1)}>Back</button>
          {!last && <button className="btn bg-white" onClick={() => setI(i + 1)}>Next step</button>}
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button className="btn btn-soft" onClick={() => { if (!left) setLeft(a.mins * 60); setRun(!run); }}>{run ? <Pause size={18} /> : <Play size={18} />}{run ? "Pause timer" : left ? "Start timer" : "Restart timer"}</button>
        <span className="font-display text-2xl tabular-nums" role="timer">{clock(left)}</span>
        {!left && <span role="status">Time's up, if you're ready.</span>}
      </div>
      {(a.alt || a.indoor) && (
        <div className="mt-5 space-y-1.5">
          {a.alt && <p><strong>Another way:</strong> {a.alt}</p>}
          {a.indoor && !s.profile.indoorOnly && <p><strong>Indoors:</strong> {a.indoor}</p>}
        </div>
      )}
      {a.safety && <p className="mt-3 rounded-card bg-note p-3"><strong>Take care:</strong> {a.safety}</p>}
      <button className="btn btn-main mt-6 w-full" onClick={() => { complete(a.id); onClose(); }}><Check size={18} />I've done this</button>
    </Modal>
  );
}

export const Facts = ({ a }: { a: Activity }) => (
  <p className="text-muted">{a.mins} min, {a.difficulty.toLowerCase()}, <span className="font-semibold text-primary">{pointsFor(a)} XP</span></p>
);

export const Evidence = ({ a }: { a: Activity }) => (
  <p className="text-[.95rem]"><strong>Why it may help:</strong> {a.benefit}.{a.evidence && <span className="text-muted"> Source: {a.evidence}</span>}</p>
);

/** Starts an activity: opens the page where it happens, or the step-by-step player. */
export function useStart(stay = false) {
  const router = useRouter();
  const path = usePathname();
  const s = useApp();
  const [open, setOpen] = useState<Activity | null>(null);
  const start = (a: Activity) => {
    if (s.missions[dayKey()]?.some((m) => m.activityId === a.id && m.status === "todo")) setMission(a.id, "active");
    if (!stay && a.href && a.href !== path) router.push(a.href);
    else setOpen(a);
  };
  return { start, player: open && hasMove(open.id) ? <GuidedPlayer a={open} indoorOnly={s.profile.indoorOnly} onClose={() => setOpen(null)} /> : open && <Player a={open} onClose={() => setOpen(null)} /> };
}

export function FeedbackButtons({ a }: { a: Activity }) {
  const f = useApp().feedback[a.id];
  return (
    <span className="flex">
      <button className={`btn btn-text w-11 !px-0 ${f === "up" ? "bg-tint-mid" : ""}`} aria-pressed={f === "up"} aria-label={`More like ${a.title}`} title="More like this" onClick={() => setFeedback(a.id, "up")}><ThumbsUp size={18} /></button>
      <button className={`btn btn-text w-11 !px-0 ${f === "down" ? "bg-note" : ""}`} aria-pressed={f === "down"} aria-label={`Fewer like ${a.title}`} title="Not for me" onClick={() => setFeedback(a.id, "down")}><ThumbsDown size={18} /></button>
    </span>
  );
}

const TINT: Record<Category, string> = { physical: "bg-tint-mid", mental: "bg-info", brain: "bg-note", nature: "bg-tint-mid", connection: "bg-note", development: "bg-info", digital: "bg-info" };

export function ActivityCard({ a, onStart }: { a: Activity; onStart: (a: Activity) => void }) {
  const s = useApp();
  const done = doneToday(s, a.id);
  const [live, setLive] = useState(false);
  const move = hasMove(a.id);
  return (
    <article className="flex flex-col overflow-hidden rounded-card border border-line bg-white" onPointerEnter={(e) => e.pointerType === "mouse" && setLive(true)} onPointerLeave={(e) => e.pointerType === "mouse" && setLive(false)}>
      {move ? (
        <button className="relative block w-full" onClick={() => onStart(a)} onFocus={() => setLive(true)} onBlur={() => setLive(false)} aria-label={`Watch how to do ${a.title}`}>
          <MovePreview id={a.id} playing={live} className="aspect-[16/11] w-full overflow-hidden" />
          <span className={`absolute bottom-3 right-3 grid h-12 w-12 place-items-center rounded-full bg-white text-primary transition-opacity ${live ? "opacity-0" : ""}`}><Play size={20} fill="currentColor" /></span>
        </button>
      ) : <div className={`relative flex h-24 items-end overflow-hidden px-5 ${TINT[a.cat]}`}><span className="absolute -right-4 -top-5 opacity-25"><Art name={a.cat} size={150} /></span><Art name={a.cat} size={68} /></div>}
      <div className="flex grow flex-col p-5">
      <div className="flex items-start justify-between gap-2"><div><h3 className="!text-xl">{a.title}</h3><Facts a={a} /></div><span className="-mr-3 -mt-2"><FeedbackButtons a={a} /></span></div>
      <p className="mt-3">{a.desc}</p>
      <details className="mt-2 grow">
        <summary className="py-1.5 font-semibold text-primary">Benefits and other ways to do it</summary>
        <div className="space-y-2 pb-1">
          <Evidence a={a} />
          {a.alt && <p className="text-[.95rem]"><strong>Another way:</strong> {a.alt}</p>}
          {a.indoor && <p className="text-[.95rem]"><strong>Indoors:</strong> {a.indoor}</p>}
          {a.safety && <p className="text-[.95rem]"><strong>Take care:</strong> {a.safety}</p>}
        </div>
      </details>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {done ? <><span className="btn bg-tint-mid"><Check size={18} />Done today</span><button className="btn btn-text" onClick={() => undoComplete(a.id)}>Undo</button></>
          : <><button className="btn btn-main" onClick={() => onStart(a)}>Start</button><button className="btn btn-text" onClick={() => addMission(a.id)}>Add to today</button></>}
      </div>
      </div>
    </article>
  );
}

/** A filterable set of activities. Used by every module page. */
export function Library({ cats, title, exclude = [] }: { cats: Category[]; title: string; exclude?: string[] }) {
  const { start, player } = useStart();
  const s = useApp();
  const all = ACTIVITIES.filter((a) => cats.includes(a.cat) && !exclude.includes(a.id));
  const kinds = ["All", ...new Set(all.map((a) => a.kind!))];
  const [kind, setKind] = useState("All");
  const [seated, setSeated] = useState(s.profile.seated);
  const list = all.filter((a) => (kind === "All" || a.kind === kind) && (!seated || a.seated || a.alt));
  const canFilterSeated = cats.includes("physical") || cats.includes("nature");
  return (
    <section className="mt-9">
      <h2 className="mb-4">{title}</h2>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Choice label={`Filter ${CATS[cats[0]].label} activities`} options={kinds.map((k) => ({ value: k, label: k }))} value={kind} onChange={setKind} />
        {canFilterSeated && <button className="chip" aria-pressed={seated} onClick={() => setSeated(!seated)}>Has a seated or gentler version</button>}
      </div>
      {list.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((a) => <ActivityCard key={a.id} a={a} onStart={start} />)}</div>
      ) : (
        <div className="card"><p>Nothing matches both filters.</p><button className="btn btn-soft mt-3" onClick={() => { setKind("All"); setSeated(false); }}>Clear filters</button></div>
      )}
      {player}
    </section>
  );
}
