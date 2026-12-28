"use client";
import { useEffect, useMemo, useState } from "react";
import { ART_KEYS, Art } from "@/components/art";
import { shuffle } from "@/lib/brain";
import type { GameProps } from "./game";

const NAME: Record<string, string> = { physical: "seedling", mental: "sunset sea", brain: "red acorn", nature: "pine tree", connection: "two people", development: "book", digital: "phone", acorn: "acorn", mushroom: "mushroom", bird: "bird", sun: "sun", rain: "rain cloud", snail: "snail" };
export function Pairs({ level, onFinish }: GameProps) {
  const n = [6, 8, 10][level - 1];
  const deck = useMemo(() => shuffle(shuffle(ART_KEYS.filter((k) => k !== "brain")).slice(0, n).flatMap((k) => [k, k])), [n]);
  const [up, setUp] = useState<number[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [turns, setTurns] = useState(0);
  const [say, setSay] = useState("");
  useEffect(() => {
    if (up.length < 2) return;
    const match = deck[up[0]] === deck[up[1]];
    setSay(match ? `Pair found: ${NAME[deck[up[0]]]}` : "Not a pair");
    const t = setTimeout(() => { if (match) setFound((f) => [...f, deck[up[0]]]); setUp([]); }, match ? 350 : 1100);
    return () => clearTimeout(t);
  }, [up, deck]);
  useEffect(() => {
    if (found.length === n) onFinish(Math.max(20, Math.min(100, Math.round(100 - (turns - n * 1.4) * (100 / (n * 3))))), `You found all ${n} pairs in ${turns} turns.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found]);
  return (
    <div>
      <p className="mb-3 text-lg"><strong className="tabular-nums">{found.length}</strong> of {n} pairs, <strong className="tabular-nums">{turns}</strong> turns</p>
      <p className="sr-only" aria-live="polite">{say}</p>
      <div className={`grid max-w-2xl grid-cols-4 gap-2.5 ${n > 6 ? "sm:grid-cols-5" : ""}`}>
        {deck.map((k, i) => {
          const done = found.includes(k), open = done || up.includes(i);
          return (
            <button key={i} aria-label={`Card ${i + 1}, ${open ? NAME[k] : "face down"}${done ? ", matched" : ""}`} aria-disabled={open || up.length === 2}
              onClick={() => { if (open || up.length === 2) return; setUp([...up, i]); if (up.length === 1) setTurns(turns + 1); }}
              className={`flip grid aspect-square place-items-center rounded-card ${done ? "bg-tint-mid" : open ? "bg-white ring-2 ring-primary" : "bg-primary hover:bg-secondary"}`}>
              {open ? <span className="pop"><Art name={k} size={54} /></span> : <svg viewBox="0 0 40 40" width="34" aria-hidden="true"><g fill="none" stroke="var(--color-tint)" strokeWidth="2"><circle cx="20" cy="20" r="16" /><circle cx="19" cy="21" r="10" /><circle cx="18" cy="21.500" r="4" /></g></svg>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
