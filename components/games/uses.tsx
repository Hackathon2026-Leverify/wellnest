"use client";
import { useEffect, useState } from "react";
import { Star, X } from "lucide-react";
import { FieldError } from "@/components/ui";
import { USES } from "@/lib/brain";
import type { GameProps } from "./game";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9À-ɏ ]/g, "").replace(/\b(a|an|the|as|to|it|use)\b/g, "").replace(/\s+/g, " ").trim();
export function Uses({ level, onFinish }: GameProps) {
  const [thing] = useState(() => USES[level][Math.floor(Math.random() * USES[level].length)]);
  const [ideas, setIdeas] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [star, setStar] = useState<string | null>(null);
  const [timer, setTimer] = useState<number | null>(null);
  useEffect(() => { if (!timer) return; const t = setTimeout(() => setTimer(timer - 1), 1000); return () => clearTimeout(t); }, [timer]);
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const v = text.trim();
    if (norm(v).length < 3) return setErr("Describe the idea in a word or two.");
    if (ideas.some((x) => norm(x) === norm(v))) return setErr("You already have that one. Try a different direction.");
    setIdeas([v, ...ideas]); setText(""); setErr("");
  };
  return (
    <div className="max-w-3xl">
      <div className="rounded-card dusk bg-primary p-6 text-white sm:p-8"><p className="text-tint-soft">Unusual uses for</p><p className="font-display text-3xl leading-tight sm:text-4xl">{thing}</p></div>
      <form onSubmit={add} noValidate className="mt-5"><label htmlFor="idea" className="font-semibold">Your idea</label>
        <div className="mt-1.5 flex gap-2"><input id="idea" className="field" autoComplete="off" maxLength={120} value={text} onChange={(e) => { setText(e.target.value); setErr(""); }} aria-invalid={!!err} aria-describedby="ie" /><button className="btn btn-main">Add</button></div><FieldError id="ie">{err}</FieldError></form>
      <div className="mt-3 flex flex-wrap items-center gap-3"><strong className="tabular-nums" aria-live="polite">{ideas.length} {ideas.length === 1 ? "idea" : "ideas"}</strong>
        {timer === null ? <button className="btn btn-text" onClick={() => setTimer(120)}>Add a two-minute timer (optional)</button> : <span role="timer" className="tabular-nums">{timer ? `${Math.floor(timer / 60)}:${String(timer % 60).padStart(2, "0")} left` : "Time's up. Finish your thought."}</span>}</div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">{ideas.map((x) => <li key={x} className="flex items-center gap-1 rounded-card border border-line bg-white py-1 pl-4 pr-1"><span className="min-w-0 grow break-words">{x}</span>
        <button className="btn btn-text w-11 !px-0" aria-pressed={star === x} aria-label={`Favourite: ${x}`} onClick={() => setStar(star === x ? null : x)}><Star size={18} fill={star === x ? "var(--color-highlight)" : "none"} /></button><button className="btn btn-text w-11 !px-0" aria-label={`Remove: ${x}`} onClick={() => setIdeas(ideas.filter((y) => y !== x))}><X size={18} /></button></li>)}</ul>
      <button className="btn btn-main mt-5" disabled={ideas.length < 3} onClick={() => onFinish(Math.min(100, ideas.length * 10), `${ideas.length} different ideas for ${thing}.${star ? ` Your favourite: ${star}.` : ""}`)}>{ideas.length < 3 ? "Add three ideas to finish" : "I'm finished"}</button>
    </div>
  );
}
