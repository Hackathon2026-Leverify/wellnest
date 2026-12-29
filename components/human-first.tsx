"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { CHALLENGES } from "@/lib/brain";
import { crisis, CRISIS_REPLY } from "@/lib/safety";
import { parseDay } from "@/lib/dates";
import { complete, uid, update, useApp } from "@/lib/store";
import { useToday } from "./shell";
import { FieldError, Sample } from "./ui";

export function HumanFirst() {
  const s = useApp();
  const today = useToday();
  const daily = Math.floor(parseDay(today).getTime() / 864e5) % CHALLENGES.length;
  const [i, setI] = useState(daily);
  const c = CHALLENGES[i];
  const saved = s.humanFirst.findLast((h) => h.challengeId === c.id);
  const [redo, setRedo] = useState(false);
  const [f, setF] = useState({ answer: "", reasoning: "" });
  const [err, setErr] = useState<{ answer?: string; reasoning?: string }>({});
  const [fb, setFb] = useState<{ mode: "check" | "safety"; text: string } | null>(null);
  useEffect(() => { setF({ answer: "", reasoning: "" }); setErr({}); setFb(null); setRedo(false); }, [i]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const x: typeof err = {};
    if (!f.answer.trim()) x.answer = "Write your answer, even if you're unsure.";
    if (f.reasoning.trim().length < 15) x.reasoning = "Explain how you got there in a sentence or two.";
    setErr(x);
    if (x.answer || x.reasoning) return;
    update((st) => ({ ...st, humanFirst: [...st.humanFirst, { id: uid(), challengeId: c.id, day: today, answer: f.answer.trim(), reasoning: f.reasoning.trim() }] }));
    complete("human-first");
    setRedo(false);
  };
  const feedback = () => {
    if (!saved) return;
    if (crisis(`${saved.answer} ${saved.reasoning}`)) return setFb({ mode: "safety", text: CRISIS_REPLY });
    const parts = [c.checks[0].test.test(saved.answer) || (c.id !== "bat" && c.id !== "bridge" && c.checks[0].test.test(saved.reasoning)) ? c.checks[0].hit : c.checks[0].miss, c.checks[1].test.test(`${saved.answer} ${saved.reasoning}`) ? c.checks[1].hit : c.checks[1].miss];
    setFb({ mode: "check", text: parts.join("\n\n") });
  };
  const show = saved && !redo;
  return (
    <>
      <Link href="/brain" className="btn btn-text -ml-3 mb-2"><ChevronLeft size={18} />Brain Gym</Link>
      <h1>Human First, AI Second</h1>
      <p className="mt-2 max-w-2xl text-lg text-muted">Think it through yourself, commit to an answer, and only then compare. {i === daily ? "This is today's challenge." : ""}</p>
      <section className="mt-6 rounded-card dusk bg-primary p-6 text-white sm:p-9"><h2 className="!text-lg text-tint-soft">{c.title}</h2><p className="mt-2 max-w-3xl font-display text-2xl leading-snug sm:text-[1.7rem]">{c.question}</p></section>
      {!show ? (
        <form onSubmit={submit} noValidate className="card mt-5 max-w-3xl">
          <label htmlFor="ha" className="font-semibold">Your answer</label>
          <textarea id="ha" rows={2} className="field mt-1.5" value={f.answer} aria-invalid={!!err.answer} aria-describedby="hae" onChange={(e) => setF({ ...f, answer: e.target.value })} />
          <FieldError id="hae">{err.answer}</FieldError>
          <label htmlFor="hr" className="mt-4 block font-semibold">How you got there</label>
          <textarea id="hr" rows={4} className="field mt-1.5" value={f.reasoning} aria-invalid={!!err.reasoning} aria-describedby="hre" onChange={(e) => setF({ ...f, reasoning: e.target.value })} />
          <FieldError id="hre">{err.reasoning}</FieldError>
          <button className="btn btn-main mt-4">Lock in my answer</button>
          <p className="mt-3 text-muted">The explanation stays hidden until you've answered. Take a walk first if you're stuck.</p>
        </form>
      ) : (
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
          <section className="card"><h2>Your thinking</h2><p className="mt-3 whitespace-pre-wrap break-words font-semibold">{saved.answer}</p><p className="mt-2 whitespace-pre-wrap break-words">{saved.reasoning}</p><button className="btn btn-text -ml-3 mt-2" onClick={() => { setRedo(true); setFb(null); }}>Answer again</button></section>
          <section className="rounded-card bg-tint-soft p-5 sm:p-6"><h2>One explanation</h2><p className="mt-3">{c.answer}</p><h3 className="mt-5">Other ways in</h3><ul className="mt-2 list-disc space-y-1.5 pl-5">{c.alternatives.map((a) => <li key={a}>{a}</li>)}</ul></section>
          <section className="card lg:col-span-2" aria-live="polite">
            <h2>Check your reasoning</h2>
            {fb === null ? <><p className="mt-2">Compare your reasoning with the explanation first. Then see what you covered and what to think about next.</p><button className="btn btn-main mt-4" onClick={feedback}>Check my reasoning</button></>
              : <div className="mt-2">{fb.mode === "check" && <Sample>Written prompts that look for key ideas, not AI</Sample>}<p className="mt-3 max-w-3xl whitespace-pre-line">{fb.text}</p></div>}
          </section>
        </div>
      )}
      <section className="mt-9"><h2 className="mb-3">More challenges</h2><div className="flex flex-wrap gap-2">{CHALLENGES.map((x, k) => <button key={x.id} className="chip" aria-pressed={k === i} onClick={() => setI(k)}>{x.title}{s.humanFirst.some((h) => h.challengeId === x.id) ? " (answered)" : ""}</button>)}</div></section>
    </>
  );
}
