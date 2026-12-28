"use client";
import { Minus, Plus } from "lucide-react";
import { Library, useStart } from "@/components/activity";
import { MoveWithMe } from "@/components/guided";
import { useToday } from "@/components/shell";
import { PageHead } from "@/components/ui";
import { getActivity } from "@/lib/activities";
import { complete, doneToday, setSettings, update, useApp } from "@/lib/store";

function Water() {
  const s = useApp();
  const today = useToday();
  const n = s.water[today] ?? 0;
  const goal = s.settings.hydrationTarget;
  const set = (v: number) => {
    update((x) => ({ ...x, water: { ...x.water, [today]: Math.max(0, Math.min(20, v)) } }));
    if (v > n && !doneToday(s, "hydrate")) complete("hydrate");
  };
  const fill = Math.min(1, n / goal);
  return (
    <section className="grid items-center gap-6 rounded-card bg-info p-6 sm:grid-cols-[130px_minmax(0,1fr)] sm:p-7" aria-labelledby="wt">
      <svg viewBox="0 0 100 130" className="mx-auto h-36" aria-hidden="true">
        <defs><clipPath id="glass"><path d="M14 8h72l-9 106a9 9 0 0 1-9 8H32a9 9 0 0 1-9-8Z" /></clipPath></defs>
        <g clipPath="url(#glass)"><rect width="100" height="130" fill="#fff" /><rect width="100" height="130" y={122 - fill * 100} fill="var(--color-violet)" style={{ transition: "y .5s" }} /></g>
        <path d="M14 8h72l-9 106a9 9 0 0 1-9 8H32a9 9 0 0 1-9-8Z" fill="none" stroke="var(--color-primary)" strokeWidth="4" strokeLinejoin="round" />
      </svg>
      <div>
        <h2 id="wt">Water today</h2>
        <p className="mt-1 text-lg" aria-live="polite">{n} {n === 1 ? "glass" : "glasses"} so far. Your own target is {goal}.</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button className="btn btn-main" onClick={() => set(n + 1)}><Plus size={18} />Add a glass</button>
          <button className="btn bg-white" disabled={!n} onClick={() => set(n - 1)}><Minus size={18} />Remove one</button>
          <label className="ml-1 flex items-center gap-2" htmlFor="wtt">Target
            <select id="wtt" className="field !w-auto" value={goal} onChange={(e) => setSettings({ hydrationTarget: +e.target.value })}>{[3, 4, 5, 6, 7, 8, 9, 10].map((v) => <option key={v}>{v}</option>)}</select>
          </label>
        </div>
        <p className="mt-3 text-muted">Needs vary with your body, the weather and activity. If you've been told to limit fluids, follow that advice.</p>
      </div>
    </section>
  );
}

export default function Physical() {
  const { start, player } = useStart(true);
  return (
    <>
      <PageHead title="Physical Wellness">Watch, copy and feel better. Choose where you feel stiff and move along with the person on screen.</PageHead>
      <MoveWithMe get={(id) => getActivity(id)!} onStart={start} />
      <Library cats={["physical"]} title="All movements" />
      <div className="mt-9"><Water /></div>
      {player}
      <section className="mt-9 rounded-card bg-note p-6 sm:p-7">
        <h2>Before you start</h2>
        <ul className="mt-3 max-w-3xl list-disc space-y-1.5 pl-5">
          <li>Move within a comfortable range, and stop if you feel pain, dizziness or shortness of breath.</li>
          <li>If you're pregnant, recovering from injury or managing a health condition, check with a clinician first.</li>
          <li>Chest pain, or breathlessness that doesn't settle, needs emergency care right away.</li>
        </ul>
      </section>
    </>
  );
}
