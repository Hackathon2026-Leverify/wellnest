-- The exact number of active weeks in a row, so the leaderboard and the Rewards page agree.
-- Netlify runs this once, while deploying. Don't edit it afterwards: add a new file instead.
ALTER TABLE wellnest.leaderboard_weeks ADD COLUMN IF NOT EXISTS streak INTEGER NOT NULL DEFAULT 0;
