"use client";
import { useState } from "react";
import { Shuffle } from "lucide-react";
import { Library } from "@/components/activity";
import { Bar, FieldError, PageHead, Sample, Toggle } from "@/components/ui";
import { complete, setSettings, toast, toggleIn, useApp } from "@/lib/store";

const PROMPTS = ["What are you looking forward to this month?", "What's a small thing that made your week better?", "What did you love doing at ten years old?", "Which place would you go back to tomorrow?", "What have you changed your mind about recently?", "Who taught you something you still use?", "What are you good at that nobody at work knows about?", "What would you do with an extra free day each month?"];
const PEOPLE = [
  { id: "amara", name: "Amara", role: "Customer support", shared: "Reading, early walks" },
  { id: "jonas", name: "Jonas", role: "Finance", shared: "Cooking, cycling" },
  { id: "mei", name: "Mei", role: "Product design", shared: "Sketching, houseplants" },
];
const GROUPS = [{ id: "g-walk", name: "Lunchtime walkers", about: "A walk at the same time, wherever you are." }, { id: "g-book", name: "Slow readers", about: "One book every two months. No homework." }, { id: "g-grow", name: "Windowsill growers", about: "Cuttings, seedlings and rescued plants." }, { id: "g-cook", name: "Something new for dinner", about: "Swap one recipe a week." }];
const TEAM = [{ id: "t-out", name: "Outside before noon", about: "The team aims for 40 daylight breaks this week.", now: 23, goal: 40 }, { id: "t-thanks", name: "Thirty thank-yous", about: "Thirty specific thank-yous, sent any way you like.", now: 18, goal: 30 }];

function ThankYou() {
  const [f, setF] = useState({ who: "", what: "", effect: "" });
  const [err, setErr] = useState("");
  const text = `Hi ${f.who.trim() || "…"}, thank you for ${f.what.trim() || "…"}. It meant ${f.effect.trim() || "…"}.`;
  const copy = async () => {
    if (!f.who.trim() || !f.what.trim() || !f.effect.trim()) return setErr("Fill in all three parts so the note is specific.");
    try { await navigator.clipboard.writeText(text); toast("Copied. Paste it wherever you talk to them."); } catch { setErr("Your browser blocked copying. Select the note above and copy it yourself."); }
  };
  const field = (k: keyof typeof f, label: string, ph: string) => <label className="mt-3 block font-semibold">{label}<input className="field mt-1 font-normal" value={f[k]} placeholder={ph} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setErr(""); }} /></label>;
  return (
    <section className="card" aria-labelledby="ty">
      <h2 id="ty">Write a thank-you</h2>
      {field("who", "Who is it for?", "Sam")}{field("what", "Thank you for…", "staying on the call until we fixed it")}{field("effect", "It meant…", "I could log off without worrying")}
      <blockquote className="mt-4 rounded-card bg-tint-soft p-4 text-lg">{text}</blockquote>
      <FieldError id="tye">{err}</FieldError>
      <div className="mt-4 flex flex-wrap gap-2"><button className="btn btn-main" onClick={copy}>Copy note</button><button className="btn btn-soft" onClick={() => complete("appreciate")}>I've sent one</button></div>
      <p className="mt-3 text-muted">DeskBloom doesn't send messages or save this note.</p>
    </section>
  );
}

export default function Connection() {
  const s = useApp();
  const [p, setP] = useState(0);
  const [asked, setAsked] = useState<string[]>([]);
  return (
    <>
      <PageHead title="Human Connection">Reasons to talk to people about something other than work. All of it is voluntary.</PageHead>
      <div className={`grid gap-5 lg:grid-cols-2 ${s.settings.examples ? "items-start" : ""}`}>
        <div className="grid gap-5">
          <section className="flex flex-col items-start justify-center rounded-card dusk bg-primary p-6 text-white sm:p-8" aria-labelledby="cp">
            <h2 id="cp" className="!text-lg text-tint-soft">Something to ask</h2>
            <p className="mt-3 min-h-28 font-display text-3xl leading-tight" aria-live="polite">{PROMPTS[p]}</p>
            <button className="btn bg-white text-primary hover:bg-tint-soft" onClick={() => setP((p + 1 + Math.floor(Math.random() * (PROMPTS.length - 1))) % PROMPTS.length)}><Shuffle size={18} />Another question</button>
          </section>
          {s.settings.examples && <section className="card" aria-labelledby="cm">
            <div className="flex flex-wrap items-center gap-3"><h2 id="cm">Coffee matches</h2><Sample>Example people</Sample></div>
            <Toggle label="Include me in coffee matching" hint="Off unless you turn it on. Only your name, role and shared interests would be visible to matches." checked={s.settings.socialMatching} onChange={(socialMatching) => setSettings({ socialMatching })} />
            {s.settings.socialMatching ? (
              <ul className="divide-y divide-line">{PEOPLE.map((x) => (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><span><strong>{x.name}</strong>, {x.role}<br /><span className="text-muted">{x.shared}</span></span>
                  <button className="btn btn-soft" disabled={asked.includes(x.id)} onClick={() => { setAsked([...asked, x.id]); toast("Demo invite only. Nothing was sent."); }}>{asked.includes(x.id) ? "Demo invite made" : "Invite for coffee"}</button></li>
              ))}</ul>
            ) : <p className="text-muted">Turn this on to see how matching would work.</p>}
          </section>}
        </div>
        <ThankYou />
      </div>
      {s.settings.examples && <section className="mt-9" aria-labelledby="tg">
        <div className="mb-4 flex flex-wrap items-center gap-3"><h2 id="tg">Team challenges and groups</h2><Sample>Example teams and groups</Sample></div>
        <div className="grid gap-4 md:grid-cols-2">
          {TEAM.map((t) => {
            const on = s.challenges.includes(t.id);
            const now = t.now + (on ? s.ledger.filter((l) => !l.sample && l.activityId === (t.id === "t-out" ? "daylight" : "appreciate")).length : 0);
            return (
              <article key={t.id} className="card"><h3>{t.name}</h3><p className="mb-3 mt-1">{t.about}</p><Bar value={now} max={t.goal} label={`${t.name} progress`} />
                <p className="mt-2 text-muted">{now} of {t.goal} together. Individual counts are never shown.</p>
                <button className={`btn mt-3 ${on ? "btn-text" : "btn-soft"}`} onClick={() => toggleIn("challenges", t.id)}>{on ? "Leave challenge" : "Join challenge"}</button></article>
            );
          })}
          {GROUPS.map((g) => {
            const on = s.groups.includes(g.id);
            return <article key={g.id} className="card flex items-center justify-between gap-4"><div><h3>{g.name}</h3><p className="mt-1">{g.about}</p></div><button className={`btn shrink-0 ${on ? "btn-text" : "btn-soft"}`} aria-label={`${on ? "Leave" : "Join"} ${g.name}`} onClick={() => toggleIn("groups", g.id)}>{on ? "Leave" : "Join"}</button></article>;
          })}
        </div>
      </section>}
      <Library cats={["connection"]} title="Ways to connect today" />
    </>
  );
}
