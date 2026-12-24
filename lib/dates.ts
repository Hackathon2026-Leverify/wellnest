const pad = (n: number) => String(n).padStart(2, "0");

/** Local calendar day as YYYY-MM-DD. Never use toISOString for this: it shifts days across time zones. */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDay = (k: string) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
};
export const addDays = (k: string, n: number) => {
  const d = parseDay(k);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};
export const lastDays = (n: number, end = dayKey()) => Array.from({ length: n }, (_, i) => addDays(end, i - n + 1));
export const weekStart = (k: string) => addDays(k, -((parseDay(k).getDay() + 6) % 7));
export const fmtDay = (k: string, o: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) =>
  parseDay(k).toLocaleDateString("en-GB", o);
