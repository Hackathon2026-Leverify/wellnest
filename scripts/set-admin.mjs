// Gives or removes admin access for an account that already exists.
//   node scripts/set-admin.mjs name@company.com
//   node scripts/set-admin.mjs name@company.com --remove
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const email = process.argv[2]?.trim().toLowerCase();
const role = process.argv[3] === "--remove" ? "participant" : "admin";
const file = process.env.WELLNEST_DB || join(dirname(fileURLToPath(import.meta.url)), "..", "data", "wellnest.db");
const stop = (m) => { console.error(m); process.exit(1); };

if (!email) stop("Add the person's email: node scripts/set-admin.mjs name@company.com");
if (!existsSync(file)) stop("There are no accounts yet. Start DeskBloom and create one first.");
const { changes } = new DatabaseSync(file).prepare("UPDATE users SET role = ? WHERE email = ?").run(role, email);
if (!changes) stop(`No account uses ${email}. They need to create one in DeskBloom first.`);
console.log(`${email} is now ${role === "admin" ? "an admin" : "a participant"}.`);
