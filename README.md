# Wellnest

Work better. Live better. Grow naturally.

## Run it

1. Install Node.js (LTS) from https://nodejs.org. Version 22.13 or newer.
2. Double-click `Start Wellnest.cmd`. The first start installs packages and takes a few minutes.

Or in a terminal: `npm install`, then `npm run dev`, then open http://localhost:3000.

## What is real and what is simulated

| Works now | Simulated or not built |
| --- | --- |
| Onboarding, missions, LifePoints, progress, settings | Digital patterns (sample numbers, no monitoring) |
| Five Brain Gym games, Human First challenges | Coffee matches, team totals and groups (example people) |
| Breathing, mood, journal, water, nature stamps, roadmaps, goals | Reward catalogue (nothing is ordered) |
| Accounts, sign in and sign out, a list of participants for admins | Full Admin Dashboard, password reset by email |
| Wellbeing data saved in this browser, separately for each account | |
| Animated guidance for every physical activity | |
| My Garden: five plants, discoveries, decorations, a daily Garden Moment | Any sensing of sessions or breaks. The focus timer is started by hand |

## My Garden

The rules are in `lib/garden.ts`, and the drawing is in `components/garden/`. Keep these true when changing it:

- A plant takes in at most one day of care a day, so doing more never helps.
- Nothing shrinks or expires. New growth waits until the person waters it.
- Points, session length, mood and the simulated digital patterns never affect growth.
- Insights describe what was logged. They never say how someone feels.

## Accounts

Accounts and sign-in times are kept in `data/wellnest.db`, which Git ignores. Passwords are hashed. Moods, journals and activity never leave the browser.

To limit who can create an account, set `ALLOWED_EMAIL_DOMAINS` (for example `company.com,partner.org`). `ALLOWED_EMAILS` adds single addresses. This checks the address as typed and does not confirm the person owns it.

### On a hosted site

Hosts don't keep files, so accounts go in Postgres there.

**On Netlify**, this uses Netlify Database. It needs a credit-based plan. Netlify creates the database and connects it during a deploy, so there is no address or password to set. The tables come from `netlify/database/migrations`. Never edit a migration that has been deployed: add a new file.

**On another host**, set these in its environment variables, never in the code. The tables are created on first use.

- `DATABASE_URL`: a Postgres connection string
- `DATABASE_CA`: the database's certificate, if it signs its own, as Supabase does

`ALLOWED_EMAIL_DOMAINS` and `ALLOWED_EMAILS` are optional on both. Anyone can sign up until one is set.

To make someone an admin, run this on the database: `UPDATE wellnest.users SET role = 'admin' WHERE email = 'their@email.com';`

### On this computer

To make someone an admin, have them create an account first, then run `node scripts/set-admin.mjs their@email.com`. Add `--remove` to undo it.

## Where things are

- `lib/server/`: accounts, passwords and sessions (server only)
- `lib/auth-actions.ts`, `components/auth.tsx`: sign-in forms

- `lib/activities.ts`: every activity, with sources
- `lib/moves.ts`: the animated movements, step by step
- `lib/store.ts`: all state, saving and points. Replace `load` and `save` to move to Supabase
- `lib/recommend.ts`: how missions are chosen
- `lib/rewards.ts`, `lib/brain.ts`, `lib/roadmaps.ts`: rewards, game content, learning content
- `app/`: one folder per page
- `components/`: shared interface and games
