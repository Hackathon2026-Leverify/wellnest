-- Accounts and sign-ins. Netlify runs this once, while deploying. Don't edit it afterwards: add a new file instead.
CREATE SCHEMA IF NOT EXISTS wellnest;
CREATE TABLE IF NOT EXISTS wellnest.users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'participant' CHECK (role IN ('participant', 'admin')),
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS wellnest.sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES wellnest.users(id) ON DELETE CASCADE,
  expires_at BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS wellnest.tries (email TEXT PRIMARY KEY, n INTEGER NOT NULL, until BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS wellnest.sign_ins (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES wellnest.users(id) ON DELETE CASCADE,
  at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sign_ins_by_user ON wellnest.sign_ins (user_id, at);
