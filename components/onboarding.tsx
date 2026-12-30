"use client";
import { useEffect, useRef, useState } from "react";
import { CAT_KEYS, CATS, INTERESTS } from "@/lib/activities";
import { claimOldData, emptyState, finishOnboarding, oldDataName } from "@/lib/store";
import type { Category, Profile } from "@/lib/types";
import { Art } from "./art";
import { SignOut, useUser } from "./auth";
import { Eclipse } from "./eclipse";
import { Logo } from "./shell";
import { ShiftFields, shiftProblem } from "./shift";
import { Choice, FieldError, Toggle } from "./ui";

const FOCUS: Record<Category, string> = { physical: "Move more", mental: "Feel calmer", brain: "Think for myself", nature: "Get outside", connection: "See more people", development: "Learn and grow", digital: "Less screen time" };
const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function Onboarding() {
  const user = useUser();
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>({ ...emptyState().profile, name: user?.name ?? "", workDays: [1, 2, 3, 4, 5] });
  const [old, setOld] = useState(oldDataName);
  const [sample, setSample] = useState(false);
  const [err, setErr] = useState("");
  const [misses, setMisses] = useState(0);
  const head = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => { if (first.current) first.current = false; else head.current?.focus(); }, [step]);
  const set = (x: Partial<Profile>) => { setP({ ...p, ...x }); setErr(""); };

  const next = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 0 && !p.focus.length) { setMisses(misses + 1); return setErr("Choose at least one. You can change this at any time."); }
    if (step === 1 && shiftProblem(p)) { setMisses(misses + 1); return setErr(shiftProblem(p)); }
    setErr("");
    if (step < 2) setStep(step + 1);
    else finishOnboarding(p, sample);
  };
  const titles = ["What would you like more of?", "What fits your day?", "What others can and can't see"];

  return (
    // Carries on from sign-up, where the petals are open and the sun is at the lower left.
    <Eclipse roomy open side={step + 1} filled={(step + (step || p.focus.length ? 1 : 0)) / 3} shut={false} pending={false} misses={misses} logo={<Logo light />}
      corner={<><span className="hidden max-w-72 truncate sm:block">Signed in as {user?.email}</span><SignOut className="btn btn-text" /></>}>
        {old !== null && <div className="mb-6 rounded-[16px] bg-note p-4">
          <p><strong>This browser already has DeskBloom data{old && ` for ${old}`}.</strong> It was saved before accounts were added. Only use it if it's yours, as it can include moods and journal entries.</p>
          <div className="mt-2 flex flex-wrap gap-2"><button type="button" className="btn btn-main" onClick={claimOldData}>It's mine, use it</button><button type="button" className="btn btn-text" onClick={() => setOld(null)}>Start fresh</button></div>
        </div>}
        <form onSubmit={next} noValidate>
          <p className="eclipse-steps">{[0, 1, 2].map((i) => <i key={i} className={i <= step ? "on" : ""} aria-hidden="true" />)}<span className="ml-1">Step {step + 1} of 3</span></p>
          <h1 ref={head} tabIndex={-1} className="eclipse-title mt-3 text-center outline-none">{titles[step]}</h1>
          <div key={step} className="eclipse-step mt-6">
            {step === 0 && <>
              <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Focus areas">
                {CAT_KEYS.map((c) => (
                  <button key={c} type="button" aria-pressed={p.focus.includes(c)} onClick={() => set({ focus: toggle(p.focus, c) })} title={CATS[c].label}
                    className="eclipse-pick last:col-span-2">
                    <Art name={c} size={32} />{FOCUS[c]}
                  </button>
                ))}
              </div>
              <FieldError id="err">{err}</FieldError>
              <p className="mb-2 mt-6 font-semibold">Anything you'd like to learn? (optional)</p>
              <div className="flex flex-wrap gap-2">{INTERESTS.map((i) => <button key={i} type="button" className="chip" aria-pressed={p.interests.includes(i)} onClick={() => set({ interests: toggle(p.interests, i) })}>{i}</button>)}</div>
            </>}
            {step === 1 && <>
              <ShiftFields dark value={p} onChange={set} error={err} />
              <p className="mb-2 mt-6 font-semibold">Where do you usually work?</p>
              <Choice label="Work style" options={(["Remote", "Hybrid", "On-site"] as const).map((v) => ({ value: v, label: v }))} value={p.workStyle} onChange={(workStyle) => set({ workStyle })} />
              <p className="mb-2 mt-6 font-semibold">Longest activity you'd like suggested</p>
              <Choice label="Longest activity" options={[5, 10, 15, 30].map((v) => ({ value: v, label: `${v} minutes` }))} value={p.minutes} onChange={(minutes) => set({ minutes })} />
              <div className="mt-5 divide-y divide-line">
                <Toggle label="Seated or low-impact versions" hint="Only suggest activities that have one." checked={p.seated} onChange={(seated) => set({ seated })} />
                <Toggle label="Keep me indoors" hint="Outdoor activities show their indoor version." checked={p.indoorOnly} onChange={(indoorOnly) => set({ indoorOnly })} />
              </div>
            </>}
            {step === 2 && <>
              <div className="space-y-5">
                {([
                  ["Colleagues can see", ["Your name, level, XP and achievements on the company leaderboard. Everyone is on it.", "Your active weeks in a row, how many activities you did this week, and up to two areas. Mental Wellness is never named."]],
                  ["Your admin can also see", ["Your email and when you sign in."]],
                  ["Only you can see", ["Your moods, journal and the activities you did. They're saved in this browser, so they won't follow you to another device."]],
                ] as const).map(([title, items]) => (
                  <div key={title}><h2 className="!text-lg">{title}</h2>
                    <ul className="mt-1.5 space-y-1.5">{items.map((t) => <li key={t} className="flex gap-3"><span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-secondary" />{t}</li>)}</ul></div>
                ))}
                <p>Every activity is voluntary, and nothing on your computer is monitored.</p>
              </div>
              <div className="eclipse-box-quiet mt-5 px-4">
                <Toggle label="Add sample history" hint="Fills the charts with five made-up weeks so you can look around. It never counts on the leaderboard, and one click removes it." checked={sample} onChange={setSample} />
              </div>
            </>}
          </div>
          <div className="mt-7 flex gap-3">
            {step > 0 && <button type="button" className="btn btn-text" onClick={() => { setErr(""); setStep(step - 1); }}>Back</button>}
            <button className="btn btn-main eclipse-go grow">{step < 2 ? "Continue" : "Open my dashboard"}</button>
          </div>
        </form>
    </Eclipse>
  );
}
