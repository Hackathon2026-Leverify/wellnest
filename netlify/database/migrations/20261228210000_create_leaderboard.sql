-- The leaderboard. Netlify runs this once, while deploying. Don't edit it afterwards: add a new file instead.
-- Activity is saved per browser, so each browser reports its own XP and a person's highest one counts.
CREATE TABLE IF NOT EXISTS wellnest.leaderboard_scores (
  user_id TEXT NOT NULL REFERENCES wellnest.users(id) ON DELETE CASCADE,
  device TEXT NOT NULL,
  xp INTEGER NOT NULL,
  PRIMARY KEY (user_id, device)
);
CREATE TABLE IF NOT EXISTS wellnest.leaderboard_wins (
  user_id TEXT NOT NULL REFERENCES wellnest.users(id) ON DELETE CASCADE,
  win TEXT NOT NULL,
  day TEXT NOT NULL,
  PRIMARY KEY (user_id, win)
);
CREATE TABLE IF NOT EXISTS wellnest.leaderboard_cheers (
  from_user TEXT NOT NULL REFERENCES wellnest.users(id) ON DELETE CASCADE,
  to_user TEXT NOT NULL REFERENCES wellnest.users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  day TEXT NOT NULL,
  at TEXT NOT NULL,
  PRIMARY KEY (from_user, to_user, day)
);
CREATE INDEX IF NOT EXISTS leaderboard_cheers_to ON wellnest.leaderboard_cheers (to_user, at);
