"use server";
import { approveApp } from "./server/auth";

/** A code that lets the Windows app that asked sign in as this person, or null if that isn't possible right now. */
export async function approveWindowsApp(challenge: string): Promise<string | null> {
  if (typeof challenge !== "string") return null;
  return approveApp(challenge).catch((e) => { console.error("App sign-in error:", e instanceof Error ? e.message : e); return null; });
}
