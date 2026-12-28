"use client";
import { CalendarArrowDown, Check, RefreshCw, SkipForward, Undo2 } from "lucide-react";
import { Evidence, Facts, FeedbackButtons, useStart } from "@/components/activity";
import { Art } from "@/components/art";
import { MovePreview } from "@/components/mover";
import { useToday } from "@/components/shell";
import { Bar, PageHead } from "@/components/ui";
import { CATS, getActivity } from "@/lib/activities";
import { addDays } from "@/lib/dates";
import { hasMove } from "@/lib/moves";
import { complete, rebuildMissions, replaceMission, setMission, undoComplete, useApp } from "@/lib/store";

export default function Missions() {
  const s = useApp();
  const today = useToday();
  const { start, player } = useStart();
  const list = s.missions[today] ?? [];
  const open = list.filter((m) => m.status !== "skipped" && m.status !== "postponed");
  const done = list.filter((m) => m.status === "done").length;
  const tomorrow = s.postponed[addDays(today, 1)] ?? [];
  return (
    <>
      <PageHead title="Daily Missions">Do one, all or none. Skipping and postponing never cost you points.</PageHead>
      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="w-full max-w-sm"><p className="mb-1.5 font-semibold">{done} of {open.length} done</p><Bar value={done} max={open.length} label="Missions done" /></div>
        <button className="btn btn-soft" onClick={rebuildMissions}><RefreshCw size={18} />Suggest a new set</button>
      </div>
      <ul className="space-y-4">
        {list.map((m) => {
          const a = getActivity(m.activityId);
          if (!a) return null;
          if (m.status === "skipped" || m.status === "postponed") return (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-card bg-line px-5 py-2.5">
              <span><strong>{a.title}</strong> {m.status === "skipped" ? "skipped. No points lost." : "moved to tomorrow."}</span>
              <button className="btn btn-text" onClick={() => setMission(a.id, "todo")}><Undo2 size={18} />Bring back</button>
            </li>
          );
          const d = m.status === "done";
          return (
            <li key={a.id} className={`rounded-card border border-line p-5 sm:p-6 ${d ? "bg-tint-soft" : "bg-white"}`}>
              <div className="flex flex-col gap-4 sm:flex-row sm:gap-5">
                {hasMove(a.id) ? <button className="w-full shrink-0 self-start overflow-hidden rounded-card sm:w-44" onClick={() => start(a)} aria-label={`Watch how to do ${a.title}`}><MovePreview id={a.id} playing={m.status !== "done"} className="aspect-[5/4]" /></button> : <Art name={a.cat} size={56} />}
                <div className="min-w-0 grow">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2>{a.title}</h2>
                      <p className="font-semibold text-primary">{CATS[a.cat].label}</p>
                      <Facts a={a} />
                    </div>
                    <FeedbackButtons a={a} />
                  </div>
                  <p className="mt-2.5 max-w-2xl">{a.desc}</p>
                  <div className="mt-2.5 max-w-2xl"><Evidence a={a} /></div>
                  <p className="mt-2 text-muted">Suggested because: {m.reason[0].toLowerCase() + m.reason.slice(1)}.</p>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {d ? <><span className="btn bg-tint-mid"><Check size={18} />Done</span><button className="btn btn-text" onClick={() => undoComplete(a.id)}>Undo</button></> : <>
                      <button className="btn btn-main" onClick={() => start(a)}>{m.status === "active" ? "Continue" : "Start"}</button>
                      <button className="btn btn-soft" onClick={() => complete(a.id)}><Check size={18} />Mark as done</button>
                      <button className="btn btn-text" onClick={() => setMission(a.id, "skipped")}><SkipForward size={18} />Skip</button>
                      <button className="btn btn-text" onClick={() => setMission(a.id, "postponed")}><CalendarArrowDown size={18} />Tomorrow</button>
                      <button className="btn btn-text" onClick={() => replaceMission(a.id)}><RefreshCw size={18} />Replace</button>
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
