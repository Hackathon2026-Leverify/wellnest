import { ACTIVITIES, pointType, pointsFor } from "./activities";
import { lastDays, parseDay } from "./dates";
import type { AppState, GameId, Level, Skill } from "./types";

export const GAME_SKILL: Record<GameId, Skill> = { pairs: "Memory", order: "Logic", claims: "Critical thinking", flanker: "Attention", uses: "Creativity" };

/** Five weeks of clearly flagged sample history (`sample: true`), so charts have something to show. Today is left empty. */
export function sampleHistory(today: string): Pick<AppState, "ledger" | "games" | "moods"> {
  let seed = 41;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ledger: AppState["ledger"] = [];
  const games: AppState["games"] = [];
  const moods: AppState["moods"] = [];
  const ids = Object.keys(GAME_SKILL) as GameId[];
  lastDays(36, today).slice(0, -1).forEach((day, i) => {
    const weekend = [0, 6].includes(parseDay(day).getDay());
    const n = weekend ? Math.floor(rnd() * 2.4) : Math.floor(rnd() * 3.2 + (i > 14 ? 1 : 0));
    const pool = [...ACTIVITIES];
    for (let k = 0; k < n; k++) {
      const a = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
      ledger.push({ id: `${day}:${a.id}`, day, activityId: a.id, title: a.title, cat: a.cat, type: pointType(a), points: pointsFor(a), mins: a.mins, sample: true });
    }
    if (i % 2 === 0) {
      const g = ids[(i / 2) % 5];
      const score = Math.round(Math.min(96, 52 + i * 0.8 + rnd() * 18));
      games.push({ id: `sample-g${i}`, game: g, skill: GAME_SKILL[g], level: (i > 24 ? 2 : 1) as Level, score, day, sample: true });
    }
    if (i > 14 && rnd() > 0.4) moods.push({ id: `sample-m${i}`, day, at: `${day}T12:00:00`, mood: 2 + Math.floor(rnd() * 4), note: "", sample: true });
  });
  return { ledger, games, moods };
}
