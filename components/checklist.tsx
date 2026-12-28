"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Plus } from "lucide-react";
import type { Task } from "@/lib/checklist";
import { complete, setWater, undoComplete } from "@/lib/store";
import type { Activity } from "@/lib/types";

/** What's still to do today. Ticking an item removes it, so the last one ticked stays below with an Undo. */
export function Checklist({ tasks, max = Infinity, onStart, onGo }: { tasks: Task[]; max?: number; onStart: (a: Activity) => void; onGo?: () => void }) {
  const list = useRef<HTMLDivElement>(null);
  const [last, setLast] = useState<{ id: string; title: string; water?: number } | null>(null);
  const [moved, setMoved] = useState(0);
  // The ticked button is gone, so keyboard users carry on from the next one.
  useEffect(() => { if (moved) (list.current?.querySelector<HTMLElement>("[data-tick]") ?? list.current)?.focus({ preventScroll: true }); }, [moved]);
  const open = tasks.filter((t) => !t.done);
  const shown = open.slice(0, max);
  const undoable = last && tasks.some((t) => t.done && t.activity.id === last.id) ? last : null;
  const tick = (t: Task) => {
    setLast({ id: t.activity.id, title: t.title, water: t.water?.now });
    if (t.water) {
      setWater(t.water.now + 1);
      if (t.water.now + 1 >= t.water.goal) setMoved((n) => n + 1);
    } else {
      complete(t.activity.id);
      setMoved((n) => n + 1);
    }
  };
  return (
    <div ref={list} tabIndex={-1} className="outline-none">
      <ul>
        {shown.map((t) => (
          <li key={t.activity.id} className="flex items-start gap-1">
            <button data-tick onClick={() => tick(t)} aria-label={t.water ? `Add a glass of water. ${t.water.now} of ${t.water.goal} so far` : `Mark "${t.title}" as done`} title={t.water ? "Add a glass" : "Mark as done"} className="group grid h-10 w-10 shrink-0 place-items-center">
              <span className="grid h-6 w-6 place-items-center rounded-full border-2 border-edge bg-white text-secondary group-hover:border-secondary group-hover:bg-tint-mid">{t.water ? <Plus size={15} strokeWidth={2.600} aria-hidden="true" /> : <Check size={14} strokeWidth={3} className="opacity-0 group-hover:opacity-100" aria-hidden="true" />}</span>
            </button>
            {t.water ? <span className="py-2 leading-snug">{t.title} <span className="whitespace-nowrap text-muted tabular-nums">{t.water.now} of {t.water.goal}</span></span>
              : <button onClick={() => { onGo?.(); onStart(t.activity); }} className="min-h-10 min-w-0 grow rounded-ctl py-2 text-left leading-snug hover:underline hover:underline-offset-4">{t.title}{t.missed > 0 && <span className="block text-sm text-primary">Missed {t.missed} times lately</span>}</button>}
          </li>
        ))}
      </ul>
      {!open.length && <p className="px-2 py-1.5">All done for today.</p>}
      {open.length > shown.length && <Link href="/missions" onClick={onGo} className="flex min-h-9 items-center px-2 text-sm font-semibold text-primary underline underline-offset-4">{open.length - shown.length} more in Daily Missions</Link>}
      {undoable && (
        <p className="flex items-center justify-between gap-2 border-t border-line pl-2 text-sm text-muted">
          <span className="min-w-0 truncate line-through">{undoable.title}</span>
          <button className="btn btn-text !min-h-9 shrink-0 !py-1" aria-label={`Undo ${undoable.title}`} onClick={() => { if (undoable.water === undefined) undoComplete(undoable.id); else setWater(undoable.water); setLast(null); setMoved((n) => n + 1); }}>Undo</button>
        </p>
      )}
    </div>
  );
}
