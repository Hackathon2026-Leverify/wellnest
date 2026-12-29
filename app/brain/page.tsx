"use client";
import Link from "next/link";
import { Art } from "@/components/art";
import { PageHead } from "@/components/ui";
import { GAMES } from "@/lib/brain";
import { useApp } from "@/lib/store";

export default function BrainGym() {
  const s = useApp();
  return (
    <>
      <PageHead title="Brain Gym">Five short games and a daily thinking challenge. They're practice, not a test of intelligence.</PageHead>
      <section className="grid items-center gap-6 rounded-card dusk bg-primary p-6 text-white sm:grid-cols-[minmax(0,1fr)_auto] sm:p-9">
        <div><h2 className="!text-3xl">Human First, AI Second</h2><p className="mt-2 max-w-xl text-lg text-tint-soft">Solve a problem on your own and write down why. Only then see an explanation and other approaches.</p><Link href="/brain/human-first" className="btn btn-main mt-5">Take today's challenge</Link></div>
        <svg viewBox="0 0 200 130" className="hidden w-56 sm:block" aria-hidden="true"><path d="M100 128V70" stroke="var(--color-tint)" strokeWidth="10" strokeLinecap="round" /><path d="M100 84C60 92 30 74 24 34c42-6 72 12 76 50Z" fill="var(--color-highlight)" /><path d="M100 72c2-34 26-54 66-52 2 34-22 56-66 52Z" fill="var(--color-tint-mid)" /><path d="M42 46c20 8 38 18 58 38M150 32c-20 8-36 20-50 40" stroke="var(--color-tint)" strokeWidth="3" fill="none" strokeLinecap="round" /></svg>
      </section>
      <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {GAMES.map((g) => {
          const r = s.games.filter((x) => x.game === g.id);
          return (
            <li key={g.id} className="card flex flex-col">
              <div className="flex items-start gap-3.5"><Art name={g.art} size={52} /><div><h2>{g.title}</h2><p className="font-semibold text-primary">{g.skill}</p></div></div>
              <p className="mt-3 grow">{g.about}</p>
              <p className="mt-2 text-muted">{r.length ? `Last score ${r.at(-1)!.score}, level ${r.at(-1)!.level}${r.at(-1)!.sample ? " (sample)" : ""}` : "Not played yet"}</p>
              <Link href={`/brain/${g.id}`} className="btn btn-main mt-4 self-start" aria-label={`Play ${g.title}`}>Play</Link>
            </li>
          );
        })}
        <li className="flex flex-col justify-center rounded-card bg-note p-6"><h2>How you're doing</h2><p className="mt-2">Scores show practice in each game. They can't tell you about general ability, and no one else sees them.</p><Link href="/progress" className="btn mt-4 self-start bg-white">See skill trends</Link></li>
      </ul>
    </>
  );
}
