"use client";
import { useParams } from "next/navigation";
import NotFound from "@/app/not-found";
import { Game } from "@/components/games/game";
import { HumanFirst } from "@/components/human-first";
import { GAMES } from "@/lib/brain";

export default function BrainGame() {
  const { game } = useParams<{ game: string }>();
  if (game === "human-first") return <HumanFirst />;
  const g = GAMES.find((x) => x.id === game);
  return g ? <Game key={g.id} id={g.id} /> : <NotFound />;
}
