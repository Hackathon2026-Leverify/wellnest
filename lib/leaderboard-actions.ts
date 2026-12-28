"use server";
import { refresh } from "next/cache";
import type { Week } from "./leaderboard";
import { cheer, reset, sync } from "./server/leaderboard";

// Who is asking, and what they sent, is checked in lib/server/leaderboard.ts. "down" means the database didn't answer.
function failed(e: unknown): "down" {
  console.error("Leaderboard error:", e instanceof Error ? e.message : e);
  return "down";
}

/** Returns how many cheers this person has had. The page is redrawn only when something changed. */
export async function syncScore(device: string, xp: number, wins: string[], week: Week) {
  const r = await sync(device, xp, wins, week).catch(failed);
  if (r === "down" || !r) return null;
  if (r.changed) refresh();
  return r.cheers;
}
export async function resetScore() {
  return reset().catch(failed);
}
export async function sendCheer(to: string, kind: string) {
  const r = await cheer(to, kind).catch(failed);
  if (r !== "down") refresh();
  return r;
}
