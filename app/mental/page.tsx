"use client";
import { useState } from "react";
import { Lock } from "lucide-react";
import { Library } from "@/components/activity";
import { DigitalPatterns } from "@/components/insights";
import { Breathing } from "@/components/breathing";
import { Notes } from "@/components/notes";
import { useToday } from "@/components/shell";
import { Choice, FieldError, PageHead } from "@/components/ui";
import { addNote, complete, toast, uid, update, useApp } from "@/lib/store";

export const MOODS = ["Struggling", "Low", "Okay", "Good", "Great"];
const FACES = ["M9 21q7-7 14 0", "M10 20.500q6-3.500 12 0", "M10 19.500h12", "M10 18.500q6 4.500 12 0", "M9 17.500q7 9 14 0"];
const PROMPTS = ["What is taking up most of your attention?", "What would make tomorrow a little easier?", "What did you handle better than you give yourself credit for?", "What do you need to say no to?", "When did you last feel properly rested?"];

function Mood() {
  const s = useApp();
  const today = useToday();
  const mine = s.moods.find((m) => m.day === today && !m.sample);
  const [note, setNote] = useState("");
  if (!s.settings.moodCheckins) return null;
  const log = (mood: number) => update((x) => ({ ...x, moods: [...x.moods.filter((m) => m.day !== today), { id: uid(), day: today, at: new Date().toISOString(), mood, note: mine?.note ?? "" }] }));
  return (
    <section className="card" aria-labelledby="md">
      <h2 id="md">How are you, honestly?</h2>
      <p className="mt-1 text-muted">Optional, and worth no XP. It's only for you.</p>
      <div className="mt-4 grid grid-cols-5 gap-1.5" role="group" aria-label="Mood">
        {MOODS.map((m, i) => (
          <button key={m} aria-pressed={mine?.mood === i + 1} onClick={() => log(i + 1)} className={`flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-card text-xs font-semibold sm:text-[.8125rem] lg:text-xs ${mine?.mood === i + 1 ? "bg-primary text-white" : "bg-tint-soft hover:bg-tint-mid"}`}>
            <svg viewBox="0 0 32 32" width="38" height="38" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="var(--color-highlight)" /><g stroke="var(--color-ink)" strokeWidth="2.400" strokeLinecap="round" fill="none"><path d="M11.500 11.500v2M20.500 11.500v2" /><path d={FACES[i]} /></g></svg>{m}
          </button>
        ))}
      </div>
      {mine && (
        <form className="mt-4" onSubmit={(e) => { e.preventDefault(); update((x) => ({ ...x, moods: x.moods.map((m) => (m.id === mine.id ? { ...m, note: note.trim() } : m)) })); setNote(""); toast("Note saved privately."); }}>
          <label htmlFor="mn" className="font-semibold">Anything behind it? (optional)</label>
          <div className="mt-1.5 flex gap-2"><input id="mn" className="field" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder={mine.note} /><button className="btn btn-soft" disabled={!note.trim()}>Save</button></div>
          {mine.mood <= 2 && <p className="mt-3">Thanks for being honest. If it helps, try the grounding exercise below, or tell someone you trust how today is going.</p>}
        </form>
      )}
    </section>
  );
}

function Journal() {
  const [kind, setKind] = useState<"journal" | "gratitude">("journal");
  const [text, setText] = useState("");
  const [g, setG] = useState(["", "", ""]);
  const [p, setP] = useState(0);
  const [err, setErr] = useState("");
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const body = kind === "journal" ? text.trim() : g.map((x) => x.trim()).filter(Boolean).join("\n");
    if (!body) return setErr(kind === "journal" ? "Write something first, even one line." : "Add at least one good thing.");
    addNote(kind, body);
    complete(kind);
    setText(""); setG(["", "", ""]); setErr("");
  };
  return (
    <section className="card" aria-labelledby="jr">
      <h2 id="jr">Private journal</h2>
      <p className="mt-1 flex items-start gap-2 text-muted"><Lock size={17} className="mt-1 shrink-0" />Saved only in this browser. Your employer can't read it through this app.</p>
      <div className="mt-4"><Choice label="Entry type" options={[{ value: "journal", label: "Free writing" }, { value: "gratitude", label: "Three good things" }]} value={kind} onChange={(k) => { setKind(k as typeof kind); setErr(""); }} /></div>
      <form onSubmit={save} noValidate className="mt-4">
        {kind === "journal" ? <>
          <div className="flex items-center justify-between gap-2"><label htmlFor="jt" className="font-semibold">{PROMPTS[p]}</label><button type="button" className="btn btn-text shrink-0" onClick={() => setP((p + 1) % PROMPTS.length)}>New prompt</button></div>
          <textarea id="jt" rows={5} className="field mt-1" value={text} onChange={(e) => { setText(e.target.value); setErr(""); }} aria-invalid={!!err} aria-describedby="je" />
        </> : g.map((v, i) => (
          <label key={i} className="mb-2.5 block font-semibold">{["One good thing, and why it happened", "Another", "And one more"][i]}<input className="field mt-1 font-normal" value={v} onChange={(e) => { setG(g.map((x, k) => (k === i ? e.target.value : x))); setErr(""); }} /></label>
        ))}
        <FieldError id="je">{err}</FieldError>
        <button className="btn btn-main mt-3">Save entry</button>
      </form>
      <Notes kinds={["journal", "gratitude"]} title="past entries" />
    </section>
  );
}

export default function Mental() {
  return (
    <>
      <PageHead title="Mental Wellness">Somewhere to slow down, notice how you are and step away from the screen.</PageHead>
      <Breathing />
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2"><Mood /><Journal /></div>
      <Library cats={["mental", "digital"]} title="Mindfulness, resets and time off screens" exclude={["breathing", "journal", "gratitude"]} />
      <DigitalPatterns />
      <section className="mt-9 rounded-card bg-note p-6 sm:p-7">
        <h2>If things feel heavy</h2>
        <p className="mt-2 max-w-3xl">These activities support everyday wellbeing. They don't diagnose or replace care. If you're struggling, a doctor, a counsellor or your workplace's assistance programme can help. <a className="font-semibold underline underline-offset-4" href="https://findahelpline.com" target="_blank" rel="noreferrer">findahelpline.com</a> lists free support lines by country. If you might be in danger, call your local emergency number now.</p>
      </section>
    </>
  );
}
