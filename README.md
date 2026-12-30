# DeskBloom

Less strain. More gain.

## Run it

1. Install Node.js (LTS) from https://nodejs.org. Version 22.13 or newer.
2. Double-click `Start DeskBloom.cmd`. The first start installs packages and takes a few minutes.

Or in a terminal: `npm install`, then `npm run dev`, then open http://localhost:3000.

## What is real and what is simulated

| Works now | Simulated or not built |
| --- | --- |
| Onboarding, missions, XP, progress, settings | Digital patterns (sample numbers, no monitoring) |
| Five Brain Gym games, Human First challenges | Coffee matches, team totals and groups (example people) |
| Breathing, mood, journal, water, nature stamps, roadmaps, goals | Reward catalogue (nothing is ordered) |
| Accounts, sign in and sign out, a list of participants for admins | Full Admin Dashboard, password reset by email |
| Wellbeing data saved in this browser, separately for each account | |
| Animated guidance for every physical activity | |
| A garden on the Rewards page that blooms from completed activities | |
| A leaderboard of everyone with an account, with cheers between colleagues | |

The simulated features are hidden until someone turns on "Show example features" in Settings.

## Missions and the checklist

- An activity suggested on two or more of the last 14 days and left undone moves to the top of the day, up to half of the missions. Doing it once starts its count again. Skipping, postponing and days away do not count as misses, and a thumbs down stops it.
- The checklist on the right (a button on smaller screens) shows water, a walk and the missions still to do. It is worked out from what is already saved.

## The Windows app and its reminders

`desktop/` is a Windows app that opens the live site in its own window. It stays near the clock when that window is closed, and reminds people to move, drink water and do a short focus exercise during their shift.

- The rules are in `desktop/engine.mjs`, with tests: run `npm test` in `desktop/`. `reminders.js` runs them and draws the tray icon and popup.
- Move after 50 minutes of work, water every 90, a focus exercise every 120. All can be changed, along with the shift, in **Reminder settings** (right-click the tray icon). Five minutes away counts as a break.
- A reminder can be snoozed for 5, 10 or 15 minutes and comes back until it is done. After three snoozes it offers a 30-second version. An unanswered one steps aside after 90 seconds and returns 5 minutes later.
- It reads how long the keyboard and mouse have been still, and whether the screen is locked. It doesn't read keys, the screen, or which apps and websites are open, and sends none of this anywhere.
- **Start** opens the exercise in the app with `/physical?start=<id>`. The live site needs to be deployed with that link for the exercise to open by itself.
- The app signs in through the browser: the first time it opens, it sends the person to `/connect-app` on the site, which hands their account and setup answers back with a `deskbloom://` link. The code in it works once, for two minutes, and only for the app that asked. Then the app asks only about shift and reminders.
- The shift comes from sign-up. Changing it in the site's Settings changes it in the app too. One changed in the app's own Reminder settings stays only there.
- Not built yet: the water count is separate from the one on the site, and it can't tell when someone is in a meeting. **Pause for an hour** is there for that.

### Releasing it

Pushing a change in `desktop/` to `main` runs `.github/workflows/desktop.yml`, which tests it, builds the installer and publishes it as a GitHub release with the next version number. The site's **Get the Windows app** button always gives the newest one. Installed apps check every hour, download it, and install it when DeskBloom isn't being used. Changes to the site itself need no release: the app shows the live site.

The installer isn't signed, so Windows warns the first time someone installs it.

To try it, run `npm install` and `npm start` in `desktop/`. `npm run dist` makes the installer. While developing, `DESKBLOOM_SITE` points it at another address, `DESKBLOOM_DATA` keeps its data in another folder, and `DESKBLOOM_SPEED=60` makes a minute pass in a second.

## The garden

It sits on the Rewards & Achievements page. The rules are in `lib/garden.ts` and the drawing is in `components/garden/`.

- It has no activities of its own. Completing any activity in the app grows the plant for that section.
- Each activity counts once a day, like points. Nothing wilts or expires.
- It is worked out from the activity history, so nothing extra is saved.

## The leaderboard

Everyone with an account is on it, ranked by XP. The home page shows who is on top, what they're doing and everyone in order. More detail is at `/leaderboard`.

- It shows a name, level, XP, achievements, active weeks in a row, and this week's activity count with up to two areas. Mental Wellness is counted but never named. `lib/leaderboard.ts` lists everything that can be sent, and the server refuses anything else.
- It never holds moods, notes, or the names of activities someone did or missed. Sample history isn't counted.
- The same XP shares a place. People without XP are listed last, with no place.
- Activity is saved per browser, so for someone who uses two, the higher XP counts.
- Cheers are chosen from a fixed list, one per colleague per day. Only the person who gets a cheer can see it.
- XP is worked out in each person's browser, from activities they tick off themselves. Treat it as encouragement and not as proof.

## Accounts

Accounts and sign-in times are kept in `data/wellnest.db`, which Git ignores. Passwords are hashed. Moods, journals and the list of activities never leave the browser. The leaderboard's XP totals, achievements and cheers are kept there too.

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

- `lib/server/`: accounts, passwords, sessions and the leaderboard (server only)
- `lib/auth-actions.ts`, `components/auth.tsx`: sign-in forms

- `lib/activities.ts`: every activity, with sources
- `components/activity-art.tsx`: one picture per activity
- `lib/moves.ts`: the animated movements, step by step
- `lib/store.ts`: all state, saving and points. Replace `load` and `save` to move to Supabase
- `lib/recommend.ts`, `lib/checklist.ts`: how missions are chosen and ordered, and what the checklist shows
- `lib/rewards.ts`, `lib/brain.ts`, `lib/roadmaps.ts`: rewards, game content, learning content
- `app/`: one folder per page
- `components/`: shared interface and games
