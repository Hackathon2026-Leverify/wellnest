import "server-only";
import { ALL_WINS, CHEERS, summary, type Leaderboard, type Standing, type Top } from "../leaderboard";
import { levelOf } from "../rewards";
import { getUser } from "./auth";
import { query } from "./db";

/**
 * The leaderboard: everyone with an account, ranked by XP. Every function works out who is asking for itself.
 * XP comes from each person's browser, so it can be checked for shape but not proved.
 */
const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
const MAX_XP = 1_000_000;

/** Everyone in order. The same XP shares a place, and people without XP come last with no place. */
async function standings(me: string) {
  const people = await query<{ id: string; name: string; xp: number | null }>(
    "SELECT u.id, u.name, MAX(s.xp) AS xp FROM wn.users u LEFT JOIN wn.leaderboard_scores s ON s.user_id = u.id GROUP BY u.id, u.name");
  const wins = await query<{ user_id: string; win: string; day: string }>("SELECT user_id, win, day FROM wn.leaderboard_wins");
  const by = Map.groupBy(wins, (w) => w.user_id);
  const rows: Standing[] = people.map((p) => {
    const xp = Number(p.xp ?? 0);
    const { badges, weeks } = summary((by.get(p.id) ?? []).map((w) => w.win));
    return { id: p.id, name: p.name, me: p.id === me, place: null, xp, level: levelOf(xp).index, badges, weeks };
  }).sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name));
  rows.forEach((r, i) => { r.place = r.xp ? (rows[i - 1]?.xp === r.xp ? rows[i - 1].place : i + 1) : null; });
  return { rows, wins };
}

/** For the home page: the first five, and the person asking if they aren't among them. */
export async function getTop(): Promise<Top | null> {
  const user = await getUser();
  if (!user) return null;
  const { rows } = await standings(user.id);
  const at = rows.findIndex((r) => r.me), mine = rows[at];
  const above = rows.filter((r) => mine && r.xp > mine.xp).at(-1);
  return {
    me: mine ?? null, tied: rows.filter((r) => mine?.place && r.place === mine.place).length > 1,
    ahead: above ? { name: above.name, by: above.xp - mine.xp } : null,
    rows: [...rows.slice(0, 5).filter((r) => r.place), ...(at >= 5 && mine.place ? [mine] : [])],
  };
}

export async function getLeaderboard(): Promise<Leaderboard | null> {
  const user = await getUser();
  if (!user) return null;
  const { rows, wins } = await standings(user.id);
  const sent = await query<{ to_user: string; kind: string }>("SELECT to_user, kind FROM wn.leaderboard_cheers WHERE from_user = $1 AND day = $2", user.id, today());
  const got = await query<{ name: string; kind: string; day: string }>("SELECT u.name, c.kind, c.day FROM wn.leaderboard_cheers c JOIN wn.users u ON u.id = c.from_user WHERE c.to_user = $1 ORDER BY c.at DESC", user.id);
  const names = new Map(rows.map((r) => [r.id, r.name]));
  return {
    rows, cheered: Object.fromEntries(sent.map((c) => [c.to_user, c.kind])),
    // What someone had already earned when they first appeared has no day, so it doesn't flood the list.
    moments: wins.filter((w) => w.day >= daysAgo(14)).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 8)
      .map((w) => ({ id: w.user_id, name: names.get(w.user_id) ?? "", win: w.win, day: w.day, mine: w.user_id === user.id })),
    cheers: got.slice(0, 20).map((c) => ({ from: c.name, kind: c.kind, day: c.day })),
    cheerCount: got.length,
  };
}

/** Saves this browser's XP and anything newly earned. Null if nobody is signed in or the values make no sense. */
export async function sync(device: unknown, xp: unknown, wins: unknown): Promise<{ cheers: number; changed: boolean } | null> {
  const user = await getUser();
  if (!user || typeof device !== "string" || !/^[a-z0-9]{8,40}$/.test(device) || typeof xp !== "number" || !Number.isInteger(xp) || xp < 0 || xp > MAX_XP) return null;
  const known = await query<{ device: string }>("SELECT device FROM wn.leaderboard_scores WHERE user_id = $1", user.id);
  if (known.length >= 20 && !known.some((k) => k.device === device)) return null; // Nobody uses this many browsers.
  const saved = await query("INSERT INTO wn.leaderboard_scores AS b (user_id, device, xp) VALUES ($1, $2, $3) ON CONFLICT (user_id, device) DO UPDATE SET xp = excluded.xp WHERE b.xp <> excluded.xp RETURNING xp", user.id, device, xp);
  const ok = Array.isArray(wins) ? [...new Set(wins)].filter((w): w is string => typeof w === "string" && ALL_WINS.has(w)) : [];
  const added = ok.length ? await query(`INSERT INTO wn.leaderboard_wins (user_id, win, day) VALUES ${ok.map((_, i) => `($1, $${i + 3}, $2)`).join(", ")} ON CONFLICT (user_id, win) DO NOTHING RETURNING win`, user.id, known.length ? today() : "", ...ok) : [];
  const [row] = await query<{ n: number | string }>("SELECT COUNT(*) AS n FROM wn.leaderboard_cheers WHERE to_user = $1", user.id);
  return { cheers: Number(row.n), changed: saved.length + added.length > 0 };
}

/** Back to no XP, achievements or cheers, for someone deleting their data. Their name stays listed. */
export async function reset(): Promise<boolean> {
  const user = await getUser();
  if (!user) return false;
  await query("DELETE FROM wn.leaderboard_scores WHERE user_id = $1", user.id);
  await query("DELETE FROM wn.leaderboard_wins WHERE user_id = $1", user.id);
  await query("DELETE FROM wn.leaderboard_cheers WHERE from_user = $1 OR to_user = $1", user.id);
  return true;
}

/** One cheer per colleague per day. */
export async function cheer(to: unknown, kind: unknown): Promise<"sent" | "already" | "no"> {
  const user = await getUser();
  if (!user || typeof to !== "string" || typeof kind !== "string" || !Object.hasOwn(CHEERS, kind) || to === user.id) return "no";
  if (!(await query("SELECT id FROM wn.users WHERE id = $1", to)).length) return "no";
  const now = new Date().toISOString();
  const added = await query("INSERT INTO wn.leaderboard_cheers (from_user, to_user, kind, day, at) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (from_user, to_user, day) DO NOTHING RETURNING day", user.id, to, kind, now.slice(0, 10), now);
  return added.length ? "sent" : "already";
}
