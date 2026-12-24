import "server-only";
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import type { User } from "../types";
import { db } from "./db";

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

/* Too many wrong passwords for one email pauses sign-in for that email. Held in memory. */
const MAX_FAILS = 8, PAUSE = 10 * 60_000;
const fails = new Map<string, { n: number; until: number }>();
function paused(email: string) {
  const now = Date.now();
  for (const [k, f] of fails) if (f.until < now) fails.delete(k);
  return (fails.get(email)?.n ?? 0) >= MAX_FAILS;
}
const countFail = (email: string) => fails.set(email, { n: (fails.get(email)?.n ?? 0) + 1, until: Date.now() + PAUSE });

/* Sessions. The browser holds a random token; the database only holds its hash. */
const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = Date.now() + DAYS * 86_400_000;
  const d = db();
  d.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  d.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(hashToken(token), userId, expires);
  d.prepare("INSERT INTO sign_ins (user_id, at) VALUES (?, ?)").run(userId, new Date().toISOString());
  const https = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: https, sameSite: "lax", path: "/", expires: new Date(expires) });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) db().prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
  jar.delete(COOKIE);
}

/**
 * The signed-in person, or null. Anything that reads or changes server data must call this itself and check
 * the role: the layout only decides what to show, it does not protect data.
 */
export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = db()
    .prepare("SELECT u.id, u.name, u.email, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?")
    .get(hashToken(token), Date.now()) as unknown as User | undefined;
  return row ? { id: row.id, name: row.name, email: row.email, role: row.role } : null;
});

/* Accounts */
export async function createAccount(name: string, email: string, password: string): Promise<"ok" | "taken"> {
  const id = randomUUID();
  const { changes } = db()
    .prepare("INSERT INTO users (id, name, email, password, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (email) DO NOTHING")
    .run(id, name, email, await hashPassword(password), new Date().toISOString());
  if (!changes) return "taken";
  await startSession(id);
  return "ok";
}

export async function checkPassword(email: string, password: string): Promise<"ok" | "wrong" | "paused"> {
  if (paused(email)) return "paused";
  // Counted before the slow check, so many tries at once can't slip past the limit.
  countFail(email);
  const row = db().prepare("SELECT id, password FROM users WHERE email = ?").get(email) as { id: string; password: string } | undefined;
  const right = await matches(password, row?.password ?? NOBODY);
  if (!row || !right) return "wrong";
  fails.delete(email);
  await startSession(row.id);
  return "ok";
}
