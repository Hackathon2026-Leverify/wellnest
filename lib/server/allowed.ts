import "server-only";

const list = (v?: string) => (v ?? "").split(",").map((x) => x.trim().toLowerCase().replace(/^@/, "")).filter(Boolean);

/**
 * Who may create an account. ALLOWED_EMAIL_DOMAINS holds domains, ALLOWED_EMAILS holds single addresses, both
 * separated by commas. With neither set, sign-up is closed when a hosted database is in use and open otherwise.
 * This checks what was typed. It does not prove the person owns the address.
 */
export function maySignUp(email: string): boolean {
  const domains = list(process.env.ALLOWED_EMAIL_DOMAINS), emails = list(process.env.ALLOWED_EMAILS);
  if (!domains.length && !emails.length) return !process.env.DATABASE_URL;
  // The whole part after the last @ must match, so sub.company.com and notcompany.com don't pass for company.com.
  return emails.includes(email) || domains.includes(email.slice(email.lastIndexOf("@") + 1));
}
