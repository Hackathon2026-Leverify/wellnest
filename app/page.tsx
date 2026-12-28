import { Suspense } from "react";
import { Dashboard } from "@/components/dashboard";
import { LeaderPanel } from "@/components/leaderboard";
import { getTop } from "@/lib/server/leaderboard";

async function Leaders() {
  // The rest of the dashboard works without the database, so a failure here stays in this card.
  const top = await getTop().catch((e) => { console.error("Leaderboard error:", e instanceof Error ? e.message : e); return "down" as const; });
  return top && <LeaderPanel top={top} />;
}

export default function Home() {
  return <Dashboard leaders={<Suspense fallback={<div className="card h-80" role="status" aria-label="Loading the leaderboard" />}><Leaders /></Suspense>} />;
}
