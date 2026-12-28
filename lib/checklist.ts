import { getActivity } from "./activities";
import { missionsFor } from "./recommend";
import type { Activity, AppState } from "./types";

/** Any of these counts as today's walk. The first is suggested when none is among today's missions. */
const WALKS = ["walk-10", "walk-meeting", "green-walk", "rain-walk"];

export interface Task { activity: Activity; title: string; missed: number; done: boolean; water?: { now: number; goal: number } }

/**
 * Today's checklist: water and a walk every day, then today's missions with the most missed first.
 * Nothing extra is saved for it. Anything skipped or moved to tomorrow leaves the list.
 */
export function checklist(s: AppState, day: string): Task[] {
  const missions = missionsFor(s, day);
  const isDone = (id: string) => s.ledger.some((l) => l.id === `${day}:${id}`);
  const left = (id: string) => missions.some((m) => m.activityId === id && (m.status === "skipped" || m.status === "postponed"));
  const missedBy = (id: string) => missions.find((m) => m.activityId === id)?.missed ?? 0;

  const now = s.water[day] ?? 0, goal = s.settings.hydrationTarget;
  const walk = WALKS.find(isDone) ?? missions.find((m) => WALKS.includes(m.activityId) && !left(m.activityId))?.activityId ?? WALKS[0];
  const tasks: Task[] = [];
  if (!left("hydrate")) tasks.push({ activity: getActivity("hydrate")!, title: "Drink water", missed: missedBy("hydrate"), done: now >= goal, water: { now, goal } });
  if (!left(walk)) tasks.push({ activity: getActivity(walk)!, title: "Take a walk", missed: missedBy(walk), done: isDone(walk) });
  for (const m of missions) {
    const activity = getActivity(m.activityId);
    if (activity && activity.id !== "hydrate" && activity.id !== walk && !left(activity.id)) tasks.push({ activity, title: activity.title, missed: m.missed, done: m.status === "done" });
  }
  return tasks;
}
