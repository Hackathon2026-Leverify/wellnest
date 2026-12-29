"use client";
import { useCallback, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Choice } from "@/components/ui";
import { GAMES } from "@/lib/brain";
import { complete, saveGame, useApp } from "@/lib/store";
import type { GameId, Level } from "@/lib/types";
import { Claims } from "./claims";
import { Flanker } from "./flanker";
import { Order } from "./order";
import { Pairs } from "./pairs";
import { Uses } from "./uses";

export interface GameProps { level: Level; onFinish: (score: number, note: string) => void }
const PLAY: Record<GameId, React.ComponentType<GameProps>> = { pairs: Pairs, order: Order, claims: Claims, flanker: Flanker, uses: Uses };

export function Game({ id }: { id: GameId }) {
  const g = GAMES.find((x) => x.id === id)!;
  const s = useApp();
  const mine = s.games.filter((r) => r.game === id && !r.sample);
  const [level, setLevel] = useState<Level>(mine.at(-1)?.level ?? 1);
  const [round, setRound] = useState(0);
  const [res, setRes] = useState<{ score: number; note: string } | null>(null);
  const finish = useCallback((score: number, note: string) => {
    saveGame({ game: id, skill: g.skill, level, score });
    complete(`game-${id}`);
    setRes({ score, note });
  }, [id, g.skill, level]);
  const again = (l: Level = level) => { setLevel(l); setRes(null); setRound((r) => r + 1); };
  const Play = PLAY[id];
  return (
    <>
      <Link href="/brain" className="btn btn-text -ml-3 mb-2"><ChevronLeft size={18} />Brain Gym</Link>
      <h1>{g.title}</h1>
      <p className="mt-2 max-w-2xl text-lg text-muted">{g.about}</p>
      <div className="mb-7 mt-4"><Choice label="Level" options={g.levels.map((l, i) => ({ value: (i + 1) as Level, label: `${i + 1}. ${l}` }))} value={level} onChange={(l) => again(l)} /></div>
      {res ? (
        <section className="pop max-w-2xl rounded-card dusk bg-primary p-6 text-white sm:p-9" aria-live="polite">
          <p className="text-tint-soft">{g.skill}, level {level}</p>
          <p className="font-display text-6xl font-semibold tabular-nums">{res.score}</p>
          <p className="mt-3 text-lg">{res.note}</p>
          {mine.length > 1 && <p className="mt-1 text-tint-soft">Your earlier scores: {mine.slice(-6, -1).map((r) => r.score).join(", ")}.</p>}
          <div className="mt-6 flex flex-wrap gap-2">
            <button className="btn bg-white text-primary" onClick={() => again()}>Play again</button>
            {level < 3 && <button className="btn btn-main" onClick={() => again((level + 1) as Level)}>Try level {level + 1}</button>}
            <Link href="/brain" className="btn text-white underline underline-offset-4">Back to Brain Gym</Link>
          </div>
          <p className="mt-5 text-tint-soft">{g.scoring} XP counts once a day, so there's no need to keep playing.</p>
        </section>
      ) : <Play key={`${id}-${level}-${round}`} level={level} onFinish={finish} />}
    </>
  );
}
