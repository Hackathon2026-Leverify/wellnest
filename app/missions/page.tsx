"use client";
import { useState } from "react";
import { Check, Play, RefreshCw } from "lucide-react";
import { Evidence, FeedbackButtons, useStart } from "@/components/activity";
import { ActivityArt } from "@/components/activity-art";
import { ChangeButtons, MoreButton, SetAside, Tags, type MissionView } from "@/components/mission";
import { useToday } from "@/components/shell";
import { Bar, PageHead } from "@/components/ui";
import { getActivity } from "@/lib/activities";
import { addDays } from "@/lib/dates";
import { hasMove } from "@/lib/moves";
import { missionsFor } from "@/lib/recommend";
import { complete, rebuildMissions, undoComplete, useApp } from "@/lib/store";
import type { Activity } from "@/lib/types";

function Item({ m, a, start }: { m: MissionView; a: Activity; start: (a: Activity) => void }) {
  const [more, setMore] = useState(false);
  const d = m.status === "done";
  return (
    <li className={`grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 rounded-card border border-line p-4 sm:gap-x-5 sm:p-5 ${d ? "bg-tint-soft" : "bg-white"}`}>
      <div className="h-16 w-16 sm:row-span-2 sm:h-28 sm:w-28">
        {hasMove(a.id) ? <button className="block h-full w-full rounded-ctl" onClick={() => start(a)} aria-label={`Watch how to do ${a.title}`}><ActivityArt a={a} playing={!d} className="h-full w-full" /></button> : <ActivityArt a={a} className="h-full w-full" />}
      </div>
      <div className="min-w-0">
        <h2>{a.title}</h2>
        <div className="mt-1.5"><Tags a={a} /></div>
        {m.missed > 0 && !d && <p className="badge mt-2.5 text-sm">Missed {m.missed} times lately</p>}
      </div>
      <div className="col-span-2 mt-2.5 min-w-0 sm:col-span-1 sm:col-start-2 sm:mt-2">
        <p className="max-w-2xl">{a.desc}</p>
        {!d && <p className="mt-1.5 text-sm text-muted">{m.missed ? "It keeps getting left, so it's near the top today. Thumbs down stops it coming back." : `Suggested because: ${m.reason[0].toLowerCase() + m.reason.slice(1)}.`}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {d ? <><span className="btn bg-tint-mid text-primary-deep"><Check size={18} />Done</span><button className="btn btn-text" onClick={() => undoComplete(a.id)}>Undo</button></> : <>
            <button className="btn btn-main" onClick={() => start(a)}><Play size={15} fill="currentColor" aria-hidden="true" />{m.status === "active" ? "Continue" : "Start"}</button>
            <button className="btn btn-soft" aria-label={`Mark ${a.title} as done`} onClick={() => complete(a.id)}><Check size={18} />Done</button>
            <MoreButton a={a} open={more} onClick={() => setMore(!more)} />
          </>}
        </div>
        {more && !d && <div className="mt-2.5 flex flex-wrap border-t border-line pt-2" onClick={() => setMore(false)}><ChangeButtons a={a} /></div>}
        <div className="mt-1 flex items-start justify-between gap-3">
          <details className="min-w-0"><summary className="py-2.5 text-sm font-semibold text-primary">Why it may help</summary><Evidence a={a} /></details>
          <span className="-mr-2 shrink-0"><FeedbackButtons a={a} /></span>
        </div>
      </div>
    </li>
  );
}

export default function Missions() {
  const s = useApp();
  const today = useToday();
  const { start, player } = useStart();
  const list = missionsFor(s, today);
  const open = list.filter((m) => m.status !== "skipped" && m.status !== "postponed");
  const done = list.filter((m) => m.status === "done").length;
  const tomorrow = s.postponed[addDays(today, 1)] ?? [];
  return (
    <>
      <PageHead title="Daily Missions">Do one, all or none. Skipping and postponing never cost you XP.</PageHead>
      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="w-full max-w-sm"><p className="mb-1.5 font-semibold">{done} of {open.length} done</p><Bar value={done} max={open.length} label="Missions done" /></div>
        <button className="btn btn-soft" onClick={rebuildMissions}><RefreshCw size={18} />Suggest a new set</button>
      </div>
      <ul className="space-y-4">
        {list.map((m) => {
          const a = getActivity(m.activityId);
          if (!a) return null;
          if (m.status === "skipped" || m.status === "postponed") return <SetAside key={a.id} m={m} a={a} />;
          return <Item key={a.id} m={m} a={a} start={start} />;
        })}
      </ul>
      {!list.length && <div className="card"><p>No missions yet today.</p><button className="btn btn-main mt-3" onClick={rebuildMissions}>Suggest some</button></div>}
      {tomorrow.length > 0 && <p className="mt-6 text-muted">Waiting for you tomorrow: {tomorrow.map((id) => getActivity(id)?.title).join(", ")}.</p>}
      {player}
    </>
  );
}
