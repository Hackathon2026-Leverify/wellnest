import "server-only";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

/** Accounts and sign-ins only. Moods, journals and activity stay in each person's browser (lib/store.ts). */
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'participant' CHECK (role IN ('participant', 'admin')),
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sign_ins (
    id INTEGER PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sign_ins_by_user ON sign_ins (user_id, at);
`;

// Kept on globalThis so reloading code in development doesn't open the file again each time.
const held = globalThis as { wellnestDb?: DatabaseSync };

export function db(): DatabaseSync {
  if (held.wellnestDb) return held.wellnestDb;
  const file = process.env.WELLNEST_DB || join(/* turbopackIgnore: true */ process.cwd(), "data", "wellnest.db");
  mkdirSync(dirname(file), { recursive: true });
  const d = new DatabaseSync(file);
  d.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;");
  d.exec(SCHEMA);
  return (held.wellnestDb = d);
}
