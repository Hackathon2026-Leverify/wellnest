import type { Metadata } from "next";
import { GAMES } from "@/lib/brain";

export async function generateMetadata({ params }: { params: Promise<{ game: string }> }): Promise<Metadata> {
  const { game } = await params;
  return { title: game === "human-first" ? "Human First" : GAMES.find((g) => g.id === game)?.title ?? "Brain Gym" };
}
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
