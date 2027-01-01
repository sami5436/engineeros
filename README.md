# EngineerOS

A personal engineering development platform for a SWE I working in C++ and RTOS, growing toward senior embedded, robotics, AI infrastructure and forward deployed engineering roles. Built to run on 5 to 10 hours a week.

## What is in it

| Area | What it does |
| --- | --- |
| Dashboard | Today's focus, streak, XP, week progress, due reviews, heatmap, milestones |
| Today | A deterministic session for 15, 30, 60 or 120 minutes, plus a busy-day mode |
| Morning Drill | A short daily path of quiz cards with XP, a daily goal, streaks and Leitner review |
| Arcade | Levels and titles from XP, three daily quests with a chest, a weekly boss, streak shields and badges |
| Incident Room | One real engineering failure a day: buy clues with time, find the cause, pick the fix, read the true story |
| Ballpark | Five numbers a day to estimate on a log slider, each with the reason it matters |
| Industry | Nine field briefs: real work, stack, rules, vocabulary, interviews, a project to build and a short check |
| Weekly Planner | Drag-and-drop week board, time budget, auto-reschedule, assessment, reflection |
| Roadmap | 52 weeks across 8 weighted tracks, prerequisite aware, milestones at weeks 13, 26, 39, 52 |
| Skill Tree | 141 skills, mastery levels 0 to 5 earned from evidence, prerequisite highlighting |
| Flashcards | SM-2 spaced repetition with Again, Hard, Good and Easy |
| Projects | 16 portfolio projects plus custom ones, milestones, acceptance criteria, repo links |
| Poolside Lab | Prompt library and productivity experiments (estimated vs measured savings) |
| Work Journal | Sanitized impact entries with monthly and quarterly summaries |
| Career Paths | Competency matrices for 7 roles with a self-assessment readiness indicator |
| Resources | 47 curated official docs and references with progress tracking |
| Analytics | Study time, consistency, mastery distribution, retention, assessment trends |
| Settings | Schedule, track weights, theme, JSON export, account deletion |

Mastery is never granted for reading or watching. Level 2 needs a passed quiz, level 3 a finished exercise, level 4 a finished project or challenge, level 5 written evidence.

Never put proprietary code, internal tickets, credentials or confidential work details into the journal or lab. Describe impact in sanitized terms.

Arcade content lives in `src/content/` (`incidents.ts`, `ballpark.ts`, `bosses.ts`, `industry.ts`) and ships with the app, so it needs no seed. Every incident links its postmortem or report. `src/content/arcade.test.ts` checks the content, including that the longest option is not a giveaway. The rules live in `src/lib/core/game.ts` and the server rescores every play.

## Stack

Next.js 16 (App Router), TypeScript, Tailwind v4, shadcn/ui on Base UI, Neon Postgres, Drizzle ORM, Auth.js (GitHub OAuth), Recharts, Lucide, Zod, Vitest.

## Local setup

```bash
pnpm install
cp .env.example .env.local      # fill in DATABASE_URL and AUTH_SECRET
pnpm db:migrate                 # apply drizzle/ migrations
pnpm db:seed                    # load curriculum, lessons, resources, careers (idempotent)
pnpm dev
```

With `DEV_LOGIN="true"` in `.env.local` the login page offers a one-click dev account, so GitHub OAuth is optional locally. Dev login is disabled whenever `NODE_ENV=production`.

## Checks

```bash
pnpm lint
pnpm typecheck
pnpm test               # scheduling, SRS, streak, roadmap, mastery, drill and metric logic
pnpm content:validate   # lesson content integrity (ids, answers, resource refs, no em dashes)
pnpm build
```

## Database

- Schema: `src/db/schema.ts`. Every user-owned table has a `user_id` foreign key with cascade delete, and every query filters by the signed-in user.
- Change the schema, then `pnpm db:generate` to write a migration in `drizzle/`, then `pnpm db:migrate`.
- Curriculum content lives in `src/content/` and is loaded by `pnpm db:seed`. Re-running the seed updates content in place without touching user progress.

## Deploy to Vercel

1. Create a Neon project and copy the pooled connection string.
2. Run `pnpm db:migrate` and `pnpm db:seed` against it (set `DATABASE_URL` in your shell or `.env.local`).
3. Import the GitHub repo in Vercel (framework: Next.js).
4. Create a GitHub OAuth app at github.com/settings/developers:
   - Homepage URL: `https://YOUR_DOMAIN`
   - Callback URL: `https://YOUR_DOMAIN/api/auth/callback/github`
5. Set environment variables for Production in Vercel: `DATABASE_URL`, `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`. Do not set `DEV_LOGIN`.
6. Deploy. Sign in with GitHub; the first sign-in provisions your preferences, track weights and project list.

## Weekly content refresh

A scheduled Claude cloud task opens a pull request once a week that refreshes lessons and drill questions and re-checks resource links. It never pushes to `main`; review and merge the PR, then run `pnpm db:seed` against production to load the new content.

## Data export

Settings, Your data, Export all data downloads every row you own as JSON (`/api/export`).
