"use client";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { fmtDay } from "@/lib/dates";
import { removeNote, useApp } from "@/lib/store";
import type { JournalEntry } from "@/lib/types";

/** Saved private notes. Collapsed by default, because someone may be sharing their screen. */
export function Notes({ kinds, title }: { kinds: JournalEntry["kind"][]; title: string }) {
  const list = useApp().journal.filter((j) => kinds.includes(j.kind));
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState<string | null>(null);
  if (!list.length) return null;
  return (
    <div className="mt-4">
      <button className="btn btn-soft" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide" : "Show"} {title} ({list.length})</button>
      {open && (
        <ul className="mt-3 space-y-3">
          {list.map((j) => (
            <li key={j.id} className="rounded-2xl bg-cream p-4">
              <div className="flex items-center justify-between gap-3">
                <strong>{fmtDay(j.day)}</strong>
                {ask === j.id
                  ? <span className="flex gap-1"><button className="btn btn-danger" onClick={() => removeNote(j.id)}>Delete for good</button><button className="btn btn-text" onClick={() => setAsk(null)}>Keep</button></span>
                  : <button className="btn btn-text w-11 !px-0" aria-label={`Delete note from ${fmtDay(j.day)}`} onClick={() => setAsk(j.id)}><Trash2 size={18} /></button>}
              </div>
              <p className="mt-1 whitespace-pre-wrap break-words">{j.text}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
