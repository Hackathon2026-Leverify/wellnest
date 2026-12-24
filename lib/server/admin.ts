import "server-only";
import { getUser } from "./auth";
import { query } from "./db";

export interface Participant { id: string; name: string; email: string; lastSignIn: string | null }

/** Every participant, most recent sign-in first. Null unless the person asking is an admin. */
export async function listParticipants(): Promise<Participant[] | null> {
  if ((await getUser())?.role !== "admin") return null;
  const rows = await query<Participant>(
    `SELECT u.id, u.name, u.email, MAX(s.at) AS "lastSignIn" FROM wn.users u LEFT JOIN wn.sign_ins s ON s.user_id = u.id
     WHERE u.role = 'participant' GROUP BY u.id, u.name, u.email ORDER BY COALESCE(MAX(s.at), '') DESC, u.name`,
  );
  return rows.map(({ id, name, email, lastSignIn }) => ({ id, name, email, lastSignIn }));
}
