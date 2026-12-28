import type { Metadata } from "next";
import { LeaderboardPage } from "@/components/leaderboard";
import { getLeaderboard } from "@/lib/server/leaderboard";

export const metadata: Metadata = { title: "Leaderboard" };

export default async function Page() {
  const board = await getLeaderboard();
  // Without an account the layout shows the sign-in form instead of this page.
  return board && <LeaderboardPage board={board} />;
}
