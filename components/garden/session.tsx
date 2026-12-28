"use client";
import { useEffect, useState } from "react";
import { Coffee, X } from "lucide-react";
import { getActivity } from "@/lib/activities";
import { dayKey } from "@/lib/dates";
import { breakIdea } from "@/lib/garden";
import { endSession, snoozeSession, useApp } from "@/lib/store";
import { useStart } from "../activity";

/** Minutes since the person started their own timer, or null. Ticks while it runs. */
export function useSessionMinutes() {
  const x = useApp().garden.session;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!x) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(t);
  }, [x]);
  return x ? { mins: Math.max(0, Math.floor((now - x.start) / 60_000)), due: now >= x.remindAt } : null;
}

/** The gentle nudge after a long stretch. Lives in the shell, so it reaches someone on any page. Every choice is fine, including ignoring it. */
export function SessionNudge() {
  const s = useApp();
  const live = useSessionMinutes();
  const { start, player } = useStart(true);
  const show = !!live?.due && !s.garden.restDays.includes(dayKey());
  const idea = getActivity(breakIdea(s, dayKey()).id)!;
  const long = (live?.mins ?? 0) >= 240;
  return (
    <>
      {show && (
        <section role="status" aria-label="Break suggestion" className="pop fixed inset-x-3 bottom-24 z-40 mx-auto max-w-md rounded-[24px] bg-forest p-5 text-white shadow-2xl lg:inset-x-auto lg:bottom-6 lg:right-6">
          <div className="flex items-start justify-between gap-3">
            <p className="font-display text-xl leading-snug">{long ? "Is your session timer still wanted?" : `${live!.mins} minutes on your timer`}</p>
            <button className="btn -mr-2 -mt-2 w-11 shrink-0 !px-0 hover:bg-white/10" aria-label="Dismiss, and remind me in an hour" onClick={() => snoozeSession(60)}><X size={20} /></button>
          </div>
          <p className="mt-1.5 text-leaf">{long ? "It's been on for over four hours, so it may have been left running." : `If this is a good place to pause, you could try “${idea.title}”, ${idea.mins} min. If you're enjoying it, carry on.`}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {long ? <button className="btn bg-white text-forest" onClick={() => endSession(false)}>End the session</button> : <>
              <button className="btn bg-white text-forest" onClick={() => { endSession(true); start(idea); }}><Coffee size={18} />Take a break</button>
              <button className="btn hover:bg-white/10" onClick={() => snoozeSession(15)}>15 more minutes</button>
              <button className="btn hover:bg-white/10" onClick={() => endSession(false)}>I've finished</button></>}
          </div>
        </section>
      )}
      {player}
    </>
  );
}
