# Wellnest

Work better. Live better. Grow naturally.

## Run it

1. Install Node.js (LTS) from https://nodejs.org. Version 20.9 or newer.
2. Double-click `Start Wellnest.cmd`. The first start installs packages and takes a few minutes.

Or in a terminal: `npm install`, then `npm run dev`, then open http://localhost:3000.

## What is real and what is simulated

| Works now | Simulated or not built |
| --- | --- |
| Onboarding, missions, LifePoints, progress, settings | Digital patterns (sample numbers, no monitoring) |
| Five Brain Gym games, Human First challenges | Coffee matches, team totals and groups (example people) |
| Breathing, mood, journal, water, nature stamps, roadmaps, goals | Reward catalogue (nothing is ordered) |
| Data saved in this browser | Accounts, database, Admin Dashboard |
| Animated guidance for every physical activity | |

## Where things are

- `lib/activities.ts`: every activity, with sources
- `lib/moves.ts`: the animated movements, step by step
- `lib/store.ts`: all state, saving and points. Replace `load` and `save` to move to Supabase
- `lib/recommend.ts`: how missions are chosen
- `lib/rewards.ts`, `lib/brain.ts`, `lib/roadmaps.ts`: rewards, game content, learning content
- `app/`: one folder per page
- `components/`: shared interface and games
