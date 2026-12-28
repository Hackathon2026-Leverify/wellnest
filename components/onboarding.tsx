"use client";
import { useEffect, useRef, useState } from "react";
import { CAT_KEYS, CATS, INTERESTS } from "@/lib/activities";
import { claimOldData, emptyState, finishOnboarding, oldDataName } from "@/lib/store";
import type { Category, Profile } from "@/lib/types";
import { Art } from "./art";
import { SignOut, useUser, Welcome } from "./auth";
import { Choice, FieldError, Toggle } from "./ui";

const FOCUS: Record<Category, string> = { physical: "Move more", mental: "Feel calmer", brain: "Think for myself", nature: "Get outside", connection: "See more people", development: "Learn and grow", digital: "Less screen time" };
const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function Onboarding() {
  const user = useUser();
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>({ ...emptyState().profile, name: user?.name ?? "" });
  const [old, setOld] = useState(oldDataName);
  const [sample, setSample] = useState(true);
  const [err, setErr] = useState("");
  const head = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => { if (first.current) first.current = false; else head.current?.focus(); }, [step]);
  const set = (x: Partial<Profile>) => { setP({ ...p, ...x }); setErr(""); };

  const next = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 0 && !p.name.trim()) return setErr("Enter the name you'd like to be called.");
    if (step === 1 && !p.focus.length) return setErr("Choose at least one. You can change this at any time.");
    setErr("");
    if (step < 3) setStep(step + 1);
    else finishOnboarding({ ...p, name: p.name.trim() }, sample);
  };
  const titles = ["What should we call you?", "What would you like more of?", "What fits your day?", "Your data stays yours"];

  return (
    <Welcome>
      <div className="mx-auto w-full max-w-xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4"><p className="min-w-0 truncate text-muted">Signed in as {user?.email}</p><SignOut className="btn btn-text -mr-2" /></div>
        {old !== null && <div className="mb-6 rounded-card bg-note p-4">
          <p><strong>This browser already has DeskBloom data{old && ` for ${old}`}.</strong> It was saved before accounts were added. Only use it if it's yours, as it can include moods and journal entries.</p>
          <div className="mt-2 flex flex-wrap gap-2"><button type="button" className="btn btn-main" onClick={claimOldData}>It's mine, use it</button><button type="button" className="btn btn-text" onClick={() => setOld(null)}>Start fresh</button></div>
        </div>}
        <form onSubmit={next} noValidate>
          <p className="text-muted">Step {step + 1} of 4</p>
          <h1 ref={head} tabIndex={-1} className="mt-1 outline-none">{titles[step]}</h1>
          <div className="mt-6 min-h-72">
            {step === 0 && <>
              <label htmlFor="name" className="font-semibold">Name</label>
              <input id="name" className="field mt-1.5" maxLength={40} autoComplete="given-name" value={p.name} onChange={(e) => set({ name: e.target.value })} aria-invalid={!!err} aria-describedby="err" />
              <FieldError id="err">{err}</FieldError>
              <p className="mb-2 mt-6 font-semibold">Where do you usually work?</p>
              <Choice label="Work style" options={(["Remote", "Hybrid", "On-site"] as const).map((v) => ({ value: v, label: v }))} value={p.workStyle} onChange={(workStyle) => set({ workStyle })} />
            </>}
            {step === 1 && <>
              <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Focus areas">
                {CAT_KEYS.map((c) => (
                  <button key={c} type="button" aria-pressed={p.focus.includes(c)} onClick={() => set({ focus: toggle(p.focus, c) })} title={CATS[c].label}
                    className={`flex items-center gap-3 rounded-card p-3 text-left font-semibold ${p.focus.includes(c) ? "bg-tint-mid ring-2 ring-primary" : "bg-white ring-1 ring-line hover:ring-secondary"}`}>
                    <Art name={c} size={36} />{FOCUS[c]}
                  </button>
                ))}
              </div>
              <FieldError id="err">{err}</FieldError>
              <p className="mb-2 mt-6 font-semibold">Anything you'd like to learn? (optional)</p>
              <div className="flex flex-wrap gap-2">{INTERESTS.map((i) => <button key={i} type="button" className="chip" aria-pressed={p.interests.includes(i)} onClick={() => set({ interests: toggle(p.interests, i) })}>{i}</button>)}</div>
            </>}
            {step === 2 && <>
              <p className="mb-2 font-semibold">Longest activity you'd like suggested</p>
              <Choice label="Longest activity" options={[5, 10, 15, 30].map((v) => ({ value: v, label: `${v} minutes` }))} value={p.minutes} onChange={(minutes) => set({ minutes })} />
              <div className="mt-5 divide-y divide-line">
                <Toggle label="Seated or low-impact versions" hint="Only suggest activities that have one." checked={p.seated} onChange={(seated) => set({ seated })} />
                <Toggle label="Keep me indoors" hint="Outdoor activities show their indoor version." checked={p.indoorOnly} onChange={(indoorOnly) => set({ indoorOnly })} />
              </div>
            </>}
            {step === 3 && <>
              <ul className="space-y-2.5">
                {["Your moods, journal and the activities you do are saved only in this browser, so they won't follow you to another device.", "Your account holds your name, email and sign-in times. Your admin can see those.", "Everyone is on the company leaderboard. Colleagues can see your name, level, XP, achievements, active weeks, and how many activities you did this week in which areas. Mental Wellness is never named.", "Moods and journal entries are never shown to anyone else.", "Nothing on your computer is monitored. Digital patterns shown in the app are sample data.", "Every activity is voluntary. Skipping never costs you XP."].map((t) => (
                  <li key={t} className="flex gap-3"><span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-secondary" />{t}</li>
                ))}
              </ul>
              <div className="mt-5 rounded-card bg-note px-4">
                <Toggle label="Add sample history" hint="Fills the last five weeks with example activity so the charts have something to show. You can remove it in one click." checked={sample} onChange={setSample} />
              </div>
            </>}
          </div>
          <div className="mt-7 flex gap-3">
            {step > 0 && <button type="button" className="btn btn-text" onClick={() => { setErr(""); setStep(step - 1); }}>Back</button>}
            <button className="btn btn-main px-7">{step < 3 ? "Continue" : "Open my dashboard"}</button>
          </div>
        </form>
      </div>
    </Welcome>
  );
}
