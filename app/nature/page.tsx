"use client";
import { useState } from "react";
import { Library } from "@/components/activity";
import { Art, Hills } from "@/components/art";
import { Notes } from "@/components/notes";
import { Bar, FieldError, PageHead } from "@/components/ui";
import { fmtDay } from "@/lib/dates";
import { addNote, toast, useApp } from "@/lib/store";

const STAMPS = [
  { id: "daylight", name: "First light", art: "sun" }, { id: "green-walk", name: "Green walker", art: "nature" }, { id: "tree-friend", name: "Tree friend", art: "acorn" }, { id: "bird-listen", name: "Good listener", art: "bird" },
  { id: "sky-watch", name: "Sky watcher", art: "mental" }, { id: "rain-walk", name: "All weathers", art: "rain" }, { id: "plant-care", name: "Grower", art: "physical" }, { id: "season-photo", name: "Season spotter", art: "mushroom" },
];

export default function Nature() {
  const s = useApp();
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const got = (id: string) => s.ledger.find((l) => l.activityId === id);
  const n = STAMPS.filter((x) => got(x.id)).length;
  return (
    <>
      <PageHead title="Nature Passport">Collect a stamp the first time you try each outdoor activity. Every one has an indoor version that counts just the same.</PageHead>
      <section className="overflow-hidden rounded-card border border-line bg-white" aria-labelledby="st">
        <Hills className="h-32 w-full sm:h-44" />
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4"><h2 id="st">{n} of {STAMPS.length} stamps</h2><div className="w-full max-w-60"><Bar value={n} max={STAMPS.length} label="Stamps collected" /></div></div>
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {STAMPS.map((x, i) => {
              const l = got(x.id);
              return (
                <li key={x.id} className="flex flex-col items-center text-center">
                  <span className={`grid h-24 w-24 place-items-center rounded-full border-[3px] border-dashed ${l ? "border-secondary bg-tint-soft" : "border-line grayscale"}`} style={l ? { transform: `rotate(${[-6, 4, -3, 7][i % 4]}deg)` } : undefined}><span className={l ? "" : "opacity-35"}><Art name={x.art} size={52} /></span></span>
                  <strong className="mt-2">{x.name}</strong><span className="text-muted">{l ? `${fmtDay(l.day, { day: "numeric", month: "short" })}${l.sample ? " (sample)" : ""}` : "Not yet"}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
      <section className="card mt-5" aria-labelledby="fn">
        <h2 id="fn">Field notes</h2>
        <form noValidate onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return setErr("Describe one thing you noticed."); addNote("nature", text.trim()); setText(""); toast("Field note saved."); }}>
          <label htmlFor="fnt" className="mt-1 block text-muted">What did you notice outside, or through the window?</label>
          <textarea id="fnt" rows={2} className="field mt-2" value={text} aria-invalid={!!err} aria-describedby="fne" onChange={(e) => { setText(e.target.value); setErr(""); }} />
          <FieldError id="fne">{err}</FieldError>
          <button className="btn btn-main mt-3">Save note</button>
        </form>
        <Notes kinds={["nature"]} title="field notes" />
        <p className="mt-4 text-muted">Your location is never requested or recorded.</p>
      </section>
      <Library cats={["nature"]} title="Outdoor missions" />
    </>
  );
}
