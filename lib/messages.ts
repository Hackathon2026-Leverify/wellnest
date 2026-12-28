import { parseDay } from "./dates";

/** One a day, the same all day. Encouraging without pushing: nothing here says anyone should do more. */
const MESSAGES = [
  "Small steps count. One good pause can change an afternoon.",
  "You don't need a perfect day, just one kind moment in it.",
  "Rest is part of good work, not a reward for it.",
  "Start with the easy one. Momentum does the rest.",
  "Look up, breathe out, drop your shoulders. You've already begun.",
  "Five minutes for yourself is still five minutes.",
  "Progress is quiet. It adds up even when you don't notice.",
  "Be as patient with yourself as you are with your team.",
  "A short walk often solves what another hour of staring can't.",
  "Do one thing today that your evening self will thank you for.",
  "Curiosity is a kind of rest too. Try something new today.",
  "You can always begin again after lunch.",
  "Growth takes seasons. Today only needs a little water.",
  "Say thank you to someone today, and see what it does for you both.",
];
export const messageFor = (day: string) => MESSAGES[Math.floor(parseDay(day).getTime() / 864e5) % MESSAGES.length];
