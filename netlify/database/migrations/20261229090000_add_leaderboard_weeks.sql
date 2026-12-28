-- How many activities someone did this week and in which areas, for the leaderboard. Mental Wellness is never named.
-- Netlify runs this once, while deploying. Don't edit it afterwards: add a new file instead.
CREATE TABLE IF NOT EXISTS wellnest.leaderboard_weeks (
  user_id TEXT NOT NULL REFERENCES wellnest.users(id) ON DELETE CASCADE,
  device TEXT NOT NULL,
  week TEXT NOT NULL,
  done INTEGER NOT NULL,
  areas TEXT NOT NULL,
  PRIMARY KEY (user_id, device)
);
