import "server-only";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Pool } from "pg";

/**
 * Accounts, sign-ins and the leaderboard. Moods, journals and the activities themselves stay in each person's browser (lib/store.ts).
 * The live site uses Netlify Database (Postgres), which Netlify connects by itself. Any other Postgres works through
 * DATABASE_URL. Without either, it's a file on this computer.
 * Queries are written once, with $1, $2 for values and wn. before each table name.
 */
type Row = Record<string, unknown>;
type Run = (sql: string, values: (string | number)[]) => Promise<Row[]>;

const TABLES = `
  CREATE TABLE IF NOT EXISTS wn.users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'participant' CHECK (role IN ('participant', 'admin')),
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS wn.sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES wn.users(id) ON DELETE CASCADE,
    expires_at BIGINT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS wn.tries (email TEXT PRIMARY KEY, n INTEGER NOT NULL, until BIGINT NOT NULL);
  CREATE TABLE IF NOT EXISTS wn.leaderboard_scores (user_id TEXT NOT NULL REFERENCES wn.users(id) ON DELETE CASCADE, device TEXT NOT NULL, xp INTEGER NOT NULL, PRIMARY KEY (user_id, device));
  CREATE TABLE IF NOT EXISTS wn.leaderboard_weeks (user_id TEXT NOT NULL REFERENCES wn.users(id) ON DELETE CASCADE, device TEXT NOT NULL, week TEXT NOT NULL, done INTEGER NOT NULL, areas TEXT NOT NULL, streak INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, device));
  CREATE TABLE IF NOT EXISTS wn.leaderboard_wins (user_id TEXT NOT NULL REFERENCES wn.users(id) ON DELETE CASCADE, win TEXT NOT NULL, day TEXT NOT NULL, PRIMARY KEY (user_id, win));
  CREATE TABLE IF NOT EXISTS wn.leaderboard_cheers (
    from_user TEXT NOT NULL REFERENCES wn.users(id) ON DELETE CASCADE,
    to_user TEXT NOT NULL REFERENCES wn.users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    day TEXT NOT NULL,
    at TEXT NOT NULL,
    PRIMARY KEY (from_user, to_user, day)
  );
`;
const SIGN_INS = (id: string) => `
  CREATE TABLE IF NOT EXISTS wn.sign_ins (id ${id}, user_id TEXT NOT NULL REFERENCES wn.users(id) ON DELETE CASCADE, at TEXT NOT NULL);
`;

/** Netlify gives the connection to the running site. Its tables come from netlify/database/migrations, run on each deploy. */
async function netlify(): Promise<Run | null> {
  const { getDatabase, MissingDatabaseConnectionError } = await import("@netlify/database");
  try {
    const pool = getDatabase().pool as Pool;
    pool.on("error", (e) => console.error("Database connection lost:", e.message));
    return async (sql, values) => (await pool.query(sql.replaceAll("wn.", "wellnest."), values)).rows;
  } catch (e) {
    if (e instanceof MissingDatabaseConnectionError) return null; // Not running on Netlify, or no database there.
    throw e;
  }
}

async function postgres(url: string): Promise<Run> {
  const { Pool } = await import("pg");
  const local = ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
  // Supabase signs its own certificate, so it has to be supplied. Without it the connection is refused, not left unchecked.
  const ca = process.env.DATABASE_CA?.replace(/\\n/g, "\n");
  const pool = new Pool({ connectionString: url, max: 1, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 8_000, ssl: local ? false : { ca, rejectUnauthorized: true } });
  pool.on("error", (e) => console.error("Database connection lost:", e.message));
  // A schema of its own keeps these tables out of Supabase's public web API. The lock stops two servers setting up at once.
  await pool.query(`
    BEGIN;
    SELECT pg_advisory_xact_lock(724001);
    CREATE SCHEMA IF NOT EXISTS wellnest;
    ${(TABLES + SIGN_INS("BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY")).replaceAll("wn.", "wellnest.")}
    ALTER TABLE wellnest.leaderboard_weeks ADD COLUMN IF NOT EXISTS streak INTEGER NOT NULL DEFAULT 0;
    CREATE INDEX IF NOT EXISTS sign_ins_by_user ON wellnest.sign_ins (user_id, at);
    COMMIT;
  `);
  return async (sql, values) => (await pool.query(sql.replaceAll("wn.", "wellnest."), values)).rows;
}

async function file(): Promise<Run> {
  const { DatabaseSync } = await import("node:sqlite");
  const path = process.env.WELLNEST_DB || join(/* turbopackIgnore: true */ process.cwd(), "data", "wellnest.db");
  mkdirSync(dirname(path), { recursive: true });
  const d = new DatabaseSync(path);
  d.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;");
  d.exec((TABLES + SIGN_INS("INTEGER PRIMARY KEY")).replaceAll("wn.", ""));
  // Files made before this column existed. SQLite has no ADD COLUMN IF NOT EXISTS.
  if (!d.prepare("PRAGMA table_info(leaderboard_weeks)").all().some((c) => c.name === "streak")) d.exec("ALTER TABLE leaderboard_weeks ADD COLUMN streak INTEGER NOT NULL DEFAULT 0");
  d.exec("CREATE INDEX IF NOT EXISTS sign_ins_by_user ON sign_ins (user_id, at);");
  return async (sql, values) => d.prepare(sql.replaceAll("wn.", "").replace(/\$(\d+)/g, "?$1")).all(...values) as Row[];
}

// Kept on globalThis so reloading code in development doesn't connect again each time.
const held = globalThis as { wellnestRun?: Promise<Run> };

async function connect(): Promise<Run> {
  const url = process.env.DATABASE_URL;
  return (await netlify()) ?? (url ? postgres(url) : file());
}

export async function query<T>(sql: string, ...values: (string | number)[]): Promise<T[]> {
  held.wellnestRun ??= connect().catch((e) => {
    held.wellnestRun = undefined; // Try again next time instead of staying broken.
    throw e;
  });
  return (await (await held.wellnestRun)(sql, values)) as T[];
}
