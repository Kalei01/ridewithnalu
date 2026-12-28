# Nalu handover (Claude → ChatGPT)

Written Dec 28, 2026 by the outgoing lead (NALU MAIN). **Start here.**

This branch (`chatgpt-handoff`) is a snapshot for reading. **Do the work on `cloudflare`**, which deploys to the live site and will move on after this date.

## 1. In one minute
- **Nalu** (https://ridenalu.com) is an Oʻahu commute app: drive, TheBus or Skyline, and when to leave. Since Dec 27 it also shows live police-reported traffic.
- **Owner:** Josh. Not a developer. Built it first for his family's Kapolei → downtown commute.
- **Repo:** `Kalei01/ridewithnalu`. Work and deploy branch: `cloudflare` (push → Cloudflare builds and publishes in about 2 minutes). `main` is the retired Lovable version: leave it alone.
- **Check what is live:** `https://ridenalu.com/api/public/version` (first letters of the commit) and `/api/public/health`.
- **Josh's focus:** conversion (visitors who actually use Nalu) and, since Dec 27, live traffic as the hook.

## 2. Read in this order
1. This file.
2. `docs/handoff/ROUTINES.md`: the scheduled checks you must set up again.
3. `docs/handoff/OPEN_WORK.md`: what is half done, known flaws, ideas.
4. `CLOUD_CODE_CONTEXT.md` (product intent and engineering rules), `docs/product/direction.md`.
5. `AGENTS.md`, `CLAUDE.md` (project rules; "Claude" and "NALU MAIN" mean whoever leads now).
6. `docs/passdown/` (`main.md`, then `inbox.md` newest first, `lead-memory.md`). Older detail; parts are stale where this file disagrees.

## 3. How to work with Josh
- Plain English, short answers. Never overstate what was verified. Never invent numbers.
- Lead with the answer. Recommend one thing; don't list every option.
- **Show visual changes as a preview first** (a hidden link such as `/?preview=1`), switch only when he says so. A change pushed straight to the main screen has upset him before.
- Riders may glance at the app in a car: big type, little text, nothing that needs study.
- Keep it elegant; no information overload. No robotic or defensive wording.
- He decides: spending money, new accounts or keys, adding or removing features, anything irreversible.
- **Organic growth only.** He won't pitch, do outreach, message friends, submit listings or post on Reddit. Don't ask. Never write fake reviews.
- Keep costs low. No paid services without his yes.

## 4. Engineering rules
- Before every push: `bun run test`, `bun run typecheck` (exit 0), `bun run build`. Run them so a failure stops the push (`set -e`); a type error once slipped through without it.
- Lint only the files you touch (`bunx eslint <files>`, `bunx prettier --write <files>`). The repo has old formatting errors; don't mass-reformat.
- Never rewrite pushed history. Never commit or print secrets. Never skip or weaken a test.
- After a push: confirm the version endpoint shows your commit, then check the affected screen on the live site at phone size (390×844 and 320×640).
- Get a second review for commute logic, server code, database changes and anything riders see. The reviewer briefs are in `.claude/agents/*.md`; they are plain instructions any model can follow. Reviews caught serious mistakes repeatedly (wrong map locations, wrong road direction).
- Reproduce a bug before fixing it.
- Database changes: rules in `.claude/agents/nalu-lead.md` ("Standing database authorization"). Supabase Free plan has **no backups**.

## 5. What Nalu is made of
| Part | Where |
|---|---|
| App | TanStack Start + React + TypeScript, `bun`; `src/routes/`, `src/components/`, `src/lib/` |
| Hosting | Cloudflare Workers (`wrangler.json`), deploy on push |
| Database, sign-in | Supabase project `nsoameosqsnumjivkmyv` (Free; 500 MB); migrations in `drizzle/migrations` |
| Drive times, address lookup | TomTom (free monthly limits; ran out once in October). Guard: `src/lib/drive/tomtom-guard.ts` |
| Maps and live traffic lines | Leaflet + CARTO tiles; Mapbox for navigation and the traffic lines (50k map loads/month free). The public Mapbox key only works on ridenalu.com |
| Police traffic reports | data.honolulu.gov dataset `ykb6-n5th` (updates about every 5 minutes; no severity, no cleared time) |
| Bus and Skyline timetable | TheBus GTFS in the database; valid to Mar 6, 2027 |
| Weather, air, roadwork | NWS, AirNow, HDOT |
| Email, push | Resend, Firebase messaging |
| GitHub Actions (keep running without Claude) | hourly health check, Sunday timetable refresh, IndexNow ping, CI |

### Traffic features (newest work)
- `/traffic` public page: `src/routes/traffic.tsx`; server `src/lib/traffic-now*.ts`, `traffic-spots.ts`, `traffic-view.ts`.
- Browse banner: `src/components/commute/TrafficBanner.tsx`.
- Browse map: `src/components/NearbyTransitMap.tsx`, `traffic-overlay.ts`, `src/lib/road-highlight.ts`.
- Exit locations for police freeway reports: `src/lib/drive/hpd-freeways.ts`. Only `verified` points may trigger a spoken alert; add points only from real map data, never from memory.
- Honesty rules built in: feed failure or a quiet feed never reads as "all clear"; rough locations are never drawn as exact; driver complaints are never mapped; house numbers are stripped.

## 6. Access you will need (Josh must provide it; no values are in the repo)
| Need | Name | Used by |
|---|---|---|
| Push to GitHub | GitHub access to `Kalei01/ridewithnalu` | all work |
| Read the database | `SUPABASE_ACCESS_TOKEN` | weekly users, funnel, `scripts/ops/db-read.mjs` |
| Search Console | `GSC_CLIENT_EMAIL`, `GSC_PRIVATE_KEY` | `scripts/gsc-report.mts` (SEO check) |
| Bay Area (parked) | `BAY511_API_KEY` | not in use |

Server secrets for the live site (TomTom, Mapbox, Supabase service role, Resend, Firebase, OpenAI, AirNow, cron secret) are already stored in Cloudflare and GitHub; you do not need copies. `.env` in the repo holds public values only.

**Network:** the checks reach ridenalu.com, api.supabase.com, the Supabase project, www.google.com (Search Console), data.honolulu.gov, api.mapbox.com, the four `*.basemaps.cartocdn.com` hosts, www.thebus.org, honolulutransit.org, www.honolulu.gov and hidot.hawaii.gov. A real browser (Playwright + Chromium) is needed for live trip checks.

If your tool cannot run code or a browser, say so to Josh rather than reporting a check as done.

## 7. Numbers on Dec 28, 2026 (baseline)
- Weekly visitors: 34 (previous 24; earlier weeks up to ~100 around marathon week). These are browsers that opened the site, not proven users.
- Last 7 days: 1 of 23 new phones came back; 4 trips tried from 55 landings.
- Search: 6,110 impressions, 53 clicks (flat). Guides bring most landings; Skyline park-and-ride leads.
- 4 accounts, 0 paying.
