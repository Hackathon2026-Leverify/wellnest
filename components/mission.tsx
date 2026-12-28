"use client";
import { useState } from "react";
import { CalendarArrowDown, Check, Clock, Ellipsis, Play, RefreshCw, SkipForward, Undo2, Zap } from "lucide-react";
import { CATS, getActivity, pointsFor } from "@/lib/activities";
import type { missionsFor } from "@/lib/recommend";
import { complete, replaceMission, setMission, undoComplete } from "@/lib/store";
import type { Activity, Category } from "@/lib/types";
import { Art } from "./art";

export type MissionView = ReturnType<typeof missionsFor>[number];
const TINT: Record<Category, string> = { physical: "bg-tint-mid", mental: "bg-info", brain: "bg-note", nature: "bg-tint-mid", connection: "bg-note", development: "bg-note", digital: "bg-info" };

export const Emblem = ({ cat, size = 48 }: { cat: Category; size?: number }) => <span className={`grid shrink-0 place-items-center rounded-ctl ${TINT[cat]}`} style={{ width: size, height: size }}><Art name={cat} size={size * 0.64} /></span>;

/** Category, time and XP, always in this order. */
export const Tags = ({ a, light = false }: { a: Activity; light?: boolean }) => (
  <p className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[.8125rem] sm:gap-x-3.5 sm:text-sm ${light ? "text-tint-soft" : "text-muted"}`}>
    <span className={`font-semibold ${light ? "" : "text-primary"}`}>{CATS[a.cat].label}</span>
    <span className="inline-flex items-center gap-1"><Clock size={14} aria-hidden="true" />{a.mins} min</span>
    <span className="inline-flex items-center gap-1"><Zap size={14} aria-hidden="true" />{pointsFor(a)} XP</span>
  </p>
);

/** What a skipped or postponed mission turns into. */
export function SetAside({ m, a }: { m: MissionView; a: Activity }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-2 rounded-ctl bg-page px-4 py-1.5 text-muted">
      <span><strong className="text-ink">{a.title}</strong> {m.status === "skipped" ? "skipped. No XP lost." : "moved to tomorrow."}</span>
      <button className="btn btn-text" onClick={() => setMission(a.id, "todo")}><Undo2 size={18} />Bring back</button>
    </li>
  );
}

export const ChangeButtons = ({ a }: { a: Activity }) => <>
  <button className="btn btn-text" onClick={() => setMission(a.id, "skipped")}><SkipForward size={18} />Skip</button>
  <button className="btn btn-text" onClick={() => setMission(a.id, "postponed")}><CalendarArrowDown size={18} />Tomorrow</button>
  <button className="btn btn-text" onClick={() => replaceMission(a.id)}><RefreshCw size={18} />Replace</button>
</>;

/** One mission on the dashboard. Everything the Daily Missions page can do is available here too. */
export function MissionRow({ m, onStart }: { m: MissionView; onStart: (a: Activity) => void }) {
  const [more, setMore] = useState(false);
  const a = getActivity(m.activityId);
  if (!a) return null;
  if (m.status === "skipped" || m.status === "postponed") return <SetAside m={m} a={a} />;
  const done = m.status === "done", active = m.status === "active";
  return (
    <li className={`rounded-ctl border p-3.5 ${done ? "border-transparent bg-tint-soft" : active ? "border-tint bg-white" : "border-line bg-white"}`}>
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-3">
        {done ? <span className="grid h-12 w-12 shrink-0 place-items-center rounded-ctl bg-secondary text-white"><Check size={24} aria-hidden="true" /></span> : <Emblem cat={a.cat} />}
        <div className="min-w-0 flex-1 basis-36">
          <h3 className={done ? "!text-muted" : ""}>{a.title}</h3>
          <div className="mt-1"><Tags a={a} /></div>
          {!done && <p className="mt-1 text-sm text-muted">{m.missed ? <span className="font-semibold text-primary-deep">Missed {m.missed} times lately, so it's near the top</span> : m.reason}</p>}
        </div>
        <div className="ml-auto flex items-center gap-1">
          {done ? <><span className="px-1 font-semibold text-primary">Done</span><button className="btn btn-text" aria-label={`Undo ${a.title}`} onClick={() => undoComplete(a.id)}>Undo</button></> : <>
            <button className={`btn ${active ? "btn-main" : "btn-soft"}`} aria-label={`${active ? "Continue" : "Start"} ${a.title}`} onClick={() => onStart(a)}><Play size={15} fill="currentColor" aria-hidden="true" />{active ? "Continue" : "Start"}</button>
            <button className="btn btn-text w-11 !px-0" title="Mark as done" aria-label={`Mark ${a.title} as done`} onClick={() => complete(a.id)}><Check size={20} /></button>
            <button className="btn btn-text w-11 !px-0" title="More options" aria-label={`More options for ${a.title}`} aria-expanded={more} onClick={() => setMore(!more)}><Ellipsis size={20} /></button>
          </>}
        </div>
      </div>
      {more && !done && <div className="mt-2.5 flex flex-wrap border-t border-line pt-2" onClick={() => setMore(false)}><ChangeButtons a={a} /></div>}
    </li>
  );
}
