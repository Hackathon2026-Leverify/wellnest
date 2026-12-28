import type { AppState, Category } from "./types";

/**
 * The garden on the Rewards page. It has no activities and no saved state of its own: it is worked out from the
 * activities already completed around the app, so completing one (or undoing it) is all that changes it.
 * An activity counts once a day, like points do. Nothing shrinks because time passed.
 */
export const STAGES = ["Seed", "Sprout", "In bloom", "Flourishing", "Full bloom"] as const;
/** Completed activities each stage starts at. Five plants of 20 make 100, so the total is also a percentage. */
const STEPS = [0, 1, 4, 10, 20];
const FULL = STEPS[STEPS.length - 1];

export type PlantId = "tree" | "flowers" | "calm" | "pond" | "vines";
export const PLANTS: { id: PlantId; name: string; cats: Category[]; from: { label: string; href: string }[] }[] = [
  { id: "flowers", name: "Movement Flowers", cats: ["physical"], from: [{ label: "Physical Wellness", href: "/physical" }] },
  { id: "calm", name: "Calm Plant", cats: ["mental", "digital"], from: [{ label: "Mental Wellness", href: "/mental" }] },
  { id: "tree", name: "Focus Tree", cats: ["brain", "development"], from: [{ label: "Brain Gym", href: "/brain" }, { label: "Personal Development", href: "/development" }] },
  { id: "pond", name: "Nature Pond", cats: ["nature"], from: [{ label: "Nature Passport", href: "/nature" }] },
  { id: "vines", name: "Connection Vines", cats: ["connection"], from: [{ label: "Human Connection", href: "/connection" }] },
];
const plantFor = (cat: Category) => PLANTS.find((p) => p.cats.includes(cat))!;

const stageOf = (done: number) => STEPS.findLastIndex((min) => done >= min);
const countFor = (s: AppState, cats: Category[]) => s.ledger.filter((l) => cats.includes(l.cat)).length;

export interface PlantView { done: number; stage: number; from: number; next: number | null }
export function viewGarden(s: AppState) {
  const plants = Object.fromEntries(PLANTS.map((p) => {
    const done = countFor(s, p.cats), stage = stageOf(done);
    return [p.id, { done, stage, from: STEPS[stage], next: STEPS[stage + 1] ?? null }];
  })) as Record<PlantId, PlantView>;
  return { plants, percent: PLANTS.reduce((n, p) => n + Math.min(plants[p.id].done, FULL), 0) };
}

/** What to say about the garden right after an activity was completed, or nothing if that plant is fully grown. */
export function growthNote(s: AppState, cat: Category) {
  const p = plantFor(cat), n = countFor(s, p.cats);
  if (n > FULL) return "";
  const verb = p.id === "flowers" || p.id === "vines" ? "are" : "is";
  return STEPS.includes(n) ? `. Your ${p.name} ${verb} now at ${STAGES[stageOf(n)]}` : `, and your ${p.name} grew`;
}

export const lightNow = (hour = new Date().getHours()) => (hour < 5 || hour >= 21 ? "night" : hour < 9 ? "dawn" : hour < 17 ? "day" : "dusk");
