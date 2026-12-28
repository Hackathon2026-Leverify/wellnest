export type Category = "physical" | "mental" | "brain" | "nature" | "connection" | "development" | "digital";
export type PointType = "wellbeing" | "development";
export type Skill = "Memory" | "Logic" | "Critical thinking" | "Attention" | "Creativity";
export type GameId = "pairs" | "order" | "claims" | "flanker" | "uses";
export type Level = 1 | 2 | 3;

export interface Activity {
  id: string;
  cat: Category;
  title: string;
  desc: string;
  mins: number;
  difficulty: "Easy" | "Medium" | "Hard";
  benefit: string;
  evidence?: string;
  steps: string[];
  /** Seated, low-impact or otherwise more accessible version. */
  alt?: string;
  outdoor?: boolean;
  indoor?: string;
  seated?: boolean;
  kind?: string;
  /** In-app page where the activity actually happens. */
  href?: string;
  safety?: string;
  interests?: string[];
}

/** One row per thing that earned points. `id` is `${day}:${activityId}`, which is what makes duplicates impossible. */
export interface LedgerEntry {
  id: string;
  day: string;
  activityId: string;
  title: string;
  cat: Category;
  type: PointType;
  points: number;
  mins: number;
  sample?: boolean;
}

export interface Mission {
  activityId: string;
  reason: string;
  status: "todo" | "active" | "done" | "skipped" | "postponed";
}

export interface GameResult {
  id: string;
  game: GameId;
  skill: Skill;
  level: Level;
  score: number;
  day: string;
  sample?: boolean;
}

export interface MoodEntry { id: string; day: string; at: string; mood: number; note: string; sample?: boolean }
export interface JournalEntry { id: string; day: string; at: string; kind: "journal" | "gratitude" | "nature"; text: string }
export interface Goal { id: string; text: string; area: string; done: boolean }
export interface HumanFirstEntry { id: string; challengeId: string; day: string; answer: string; reasoning: string }
export interface Redemption { id: string; rewardId: string; title: string; cost: number; day: string }

/** Someone with an account. Kept on the server, separate from AppState. */
export interface User { id: string; name: string; email: string; role: "participant" | "admin" }

export interface Profile {
  name: string;
  workStyle: "Remote" | "Hybrid" | "On-site";
  focus: Category[];
  interests: string[];
  careerGoal: string;
  minutes: number;
  workStart: string;
  workEnd: string;
  seated: boolean;
  indoorOnly: boolean;
}

export interface Settings {
  missionsPerDay: number;
  hydrationTarget: number;
  moodCheckins: boolean;
  digitalInsights: boolean;
  reduceMotion: boolean;
  socialMatching: boolean;
}

export type PlantId = "focus" | "recovery" | "balance" | "awareness" | "connection";
export interface GardenState {
  name: string;
  light: "auto" | "dawn" | "day" | "dusk" | "night";
  bloom: "lavender" | "ivory" | "rose" | "sky";
  wildlife: boolean;
  /** How many days of care have been watered in, per plant. */
  watered: Record<PlantId, number>;
  /** Discovery id to the day it was found. */
  found: Record<string, string>;
  /** Spot id to decoration id. */
  decor: Record<string, string>;
  moments: { day: string; momentId: string }[];
  /** Sessions the person timed themselves. Nothing here is detected. */
  sessions: { id: string; day: string; mins: number; rested: boolean }[];
  session: { start: number; remindAt: number } | null;
  restDays: string[];
  sessionMins: number;
}

export interface AppState {
  version: 1;
  onboarded: boolean;
  profile: Profile;
  settings: Settings;
  ledger: LedgerEntry[];
  missions: Record<string, Mission[]>;
  postponed: Record<string, string[]>;
  games: GameResult[];
  moods: MoodEntry[];
  journal: JournalEntry[];
  goals: Goal[];
  roadmap: string[];
  humanFirst: HumanFirstEntry[];
  redeemed: Redemption[];
  feedback: Record<string, "up" | "down">;
  water: Record<string, number>;
  groups: string[];
  challenges: string[];
  garden: GardenState;
}
