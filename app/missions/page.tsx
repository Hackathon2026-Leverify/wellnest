"use client";
import { Check, Play, RefreshCw } from "lucide-react";
import { Evidence, FeedbackButtons, useStart } from "@/components/activity";
import { ChangeButtons, Emblem, SetAside, Tags } from "@/components/mission";
import { MovePreview } from "@/components/mover";
import { useToday } from "@/components/shell";
import { Bar, PageHead } from "@/components/ui";
import { getActivity } from "@/lib/activities";
import { addDays } from "@/lib/dates";
import { hasMove } from "@/lib/moves";
import { missionsFor } from "@/lib/recommend";
import { complete, rebuildMissions, undoComplete, useApp } from "@/lib/store";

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
          const d = m.status === "done";
          return (
            <li key={a.id} className={`rounded-card border border-line p-5 sm:p-6 ${d ? "bg-tint-soft" : "bg-white"}`}>
              <div className="flex flex-col gap-4 sm:flex-row sm:gap-5">
                {hasMove(a.id) ? <button className="w-full shrink-0 self-start overflow-hidden rounded-card sm:w-44" onClick={() => start(a)} aria-label={`Watch how to do ${a.title}`}><MovePreview id={a.id} playing={m.status !== "done"} className="aspect-[5/4]" /></button> : <Emblem cat={a.cat} size={60} />}
                <div className="min-w-0 grow">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2>{a.title}</h2>
                      <div className="mt-1.5"><Tags a={a} /></div>
                      {m.missed > 0 && !d && <p className="badge mt-2.5 text-sm">Missed {m.missed} times lately</p>}
                    </div>
                    <FeedbackButtons a={a} />
                  </div>
                  <p className="mt-2.5 max-w-2xl">{a.desc}</p>
                  <div className="mt-2.5 max-w-2xl"><Evidence a={a} /></div>
                  <p className="mt-2 text-muted">{m.missed ? "It keeps getting left, so it's near the top today. Thumbs down stops it coming back." : `Suggested because: ${m.reason[0].toLowerCase() + m.reason.slice(1)}.`}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {d ? <><span className="btn bg-secondary text-white"><Check size={18} />Done</span><button className="btn btn-text" onClick={() => undoComplete(a.id)}>Undo</button></> : <>
                      <button className="btn btn-main" onClick={() => start(a)}><Play size={15} fill="currentColor" aria-hidden="true" />{m.status === "active" ? "Continue" : "Start"}</button>
                      <button className="btn btn-soft" onClick={() => complete(a.id)}><Check size={18} />Mark as done</button>
                      <ChangeButtons a={a} />
                    </>}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {!list.length && <div className="card"><p>No missions yet today.</p><button className="btn btn-main mt-3" onClick={rebuildMissions}>Suggest some</button></div>}
      {tomorrow.length > 0 && <p className="mt-6 text-muted">Waiting for you tomorrow: {tomorrow.map((id) => getActivity(id)?.title).join(", ")}.</p>}
      {player}
    </>
  );
}
