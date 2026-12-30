import "server-only";
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import type { User } from "../types";
import { maySignUp } from "./allowed";
import { query } from "./db";

const COOKIE = "wellnest_session";
const DAYS = 14;

/* Passwords */
const COST = { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((ok, no) => scrypt(password.normalize("NFKC"), salt, 32, COST, (e, key) => (e ? no(e) : ok(key))));

async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}
async function matches(password: string, stored: string) {
  const [salt, key] = stored.split(":").map((x) => Buffer.from(x, "hex"));
  return timingSafeEqual(await derive(password, salt), key);
}
// Checked when no account matches, so a wrong email takes as long as a wrong password.
const NOBODY = `${"0".repeat(32)}:${"0".repeat(64)}`;

/* Too many wrong passwords for one email pauses sign-in for that email. Kept in the database, as a hosted app runs as several copies. */
const MAX_TRIES = 8, PAUSE = 10 * 60_000;
/** Counts one try and returns how many there have been. The pause runs from the last try that was allowed. */
async function countTry(email: string) {
  const now = Date.now();
  await query("DELETE FROM wn.tries WHERE until < $1", now);
  const [row] = await query<{ n: number }>(
    "INSERT INTO wn.tries (email, n, until) VALUES ($1, 1, $2) ON CONFLICT (email) DO UPDATE SET n = tries.n + 1, until = CASE WHEN tries.n < $3 THEN excluded.until ELSE tries.until END RETURNING n",
    email, now + PAUSE, MAX_TRIES,
  );
  return row.n;
}

/* Sessions. The browser holds a random token; the database only holds its hash. */
const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = Date.now() + DAYS * 86_400_000;
  await query("DELETE FROM wn.sessions WHERE expires_at < $1", Date.now());
  await query("INSERT INTO wn.sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)", hashToken(token), userId, expires);
  await query("INSERT INTO wn.sign_ins (user_id, at) VALUES ($1, $2)", userId, new Date().toISOString());
  const https = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: https, sameSite: "lax", path: "/", expires: new Date(expires) });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await query("DELETE FROM wn.sessions WHERE token_hash = $1", hashToken(token));
  jar.delete(COOKIE);
}

/**
 * The signed-in person, or null. Anything that reads or changes server data must call this itself and check
 * the role: the layout only decides what to show, it does not protect data.
 */
export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [row] = await query<User>(
    "SELECT u.id, u.name, u.email, u.role FROM wn.sessions s JOIN wn.users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > $2",
    hashToken(token), Date.now(),
  );
  return row ? { id: row.id, name: row.name, email: row.email, role: row.role } : null;
});

/* Signing in to the Windows app from a browser. The app keeps a secret and sends its hash through the browser, so a code is useless to anything but that app. */
const CODE_MINS = 2;
// The prefix keeps a code from ever working as a session: those are looked up by a plain hash.
const codeKey = (code: string, challenge: string) => `app:${hashToken(`${code}.${challenge}`)}`;

export async function approveApp(challenge: string): Promise<string | null> {
  const user = await getUser();
  if (!user || !/^[\w-]{43}$/.test(challenge)) return null;
  const code = randomBytes(32).toString("base64url");
  await query("INSERT INTO wn.sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)", codeKey(code, challenge), user.id, Date.now() + CODE_MINS * 60_000);
  return code;
}
/** Signs in whoever approved the code. It works once. */
export async function connectApp(code: string, verifier: string): Promise<boolean> {
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const [row] = await query<{ id: string }>("DELETE FROM wn.sessions WHERE token_hash = $1 AND expires_at > $2 RETURNING user_id AS id", codeKey(code, challenge), Date.now());
  if (!row) return false;
  await startSession(row.id);
  return true;
}

/* Accounts */
export async function createAccount(name: string, email: string, password: string): Promise<"ok" | "taken" | "not-allowed"> {
  if (!maySignUp(email)) return "not-allowed";
  const id = randomUUID();
  const added = await query(
    "INSERT INTO wn.users (id, name, email, password, created_at) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (email) DO NOTHING RETURNING id",
    id, name, email, await hashPassword(password), new Date().toISOString(),
  );
  if (!added.length) return "taken";
  await startSession(id);
  return "ok";
}

/** Changes the signed-in person's name everywhere: menu, greeting, leaderboard and the admin's list. */
export async function renameUser(name: string): Promise<boolean> {
  const user = await getUser();
  if (!user) return false;
  await query("UPDATE wn.users SET name = $1 WHERE id = $2", name, user.id);
  return true;
}

export async function checkPassword(email: string, password: string): Promise<"ok" | "wrong" | "paused"> {
  // Counted before the slow check, so many tries at once can't slip past the limit.
  if ((await countTry(email)) > MAX_TRIES) return "paused";
  const [row] = await query<{ id: string; password: string }>("SELECT id, password FROM wn.users WHERE email = $1", email);
  const right = await matches(password, row?.password ?? NOBODY);
  if (!row || !right) return "wrong";
  await query("DELETE FROM wn.tries WHERE email = $1", email);
  await startSession(row.id);
  return "ok";
}
