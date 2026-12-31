# Nalu — main passdown (everyone)

Read first, every session. Rules for keeping it current and small: `docs/passdown/README.md`. Each scheduled agent also has its own file in this folder. Last updated: 2026-12-30 (NYE Skyline advisory; see alerts).

## Owner and ground rules
- Josh, not a developer: plain English, real evidence only, never invent numbers.
- Never ask for, print or commit keys/passwords. Never rewrite pushed history.
- Quality gate before every push, under `set -e`: `bun run typecheck` (exit 0) → `bun run test` → `bun run build` → lint touched files → reviewers (CLAUDE.md) → live check.
- One build at a time; "professional and full, not half-assed". Usage is limited: Sonnet for routine/builds, Haiku for Q&A, Opus only for hard one-offs.
- Database changes: the standing authorization in `.claude/agents/nalu-lead.md` (additive, reviewed, rollback written, off-peak, logged).

## Direction
- `docs/product/direction.md`: one screen, door to door, options with cost, a pick with one reason, plain how-to in rider names. **Hawaiʻi first.** Order: (1) fast and right, (2) cost line, (3) plain how-to, (4) first/last stretch. Out of scope: gas calculators, household features, turn-by-turn.
- Skyline station names (confirmed): English first, Hawaiian second, full names — table in direction.md.

## Conversion and retention (Dec 28 HST)
- Repaired falsely zero answer timing, missing guide quick-check attempts, hidden app-answer counts, and landing/navigation classification; weekly-line now separates app, inline guide and traffic events. No commute or layout changes. See autofix log.
- Latest *recorded* pre-fix SEO week: 55 landing events, 4 trip attempts, 7 answers, 1/23 new phones returning; 41 guide landings. Not matched conversion cohorts. Private read-only credentials unavailable here, no new numbers verified. First seven days after rollout mixed; review Jan 4/18 and ~100 new guide landings before proposing a guide-flow preview. No measured growth claim.

## NYE Skyline (Dec 30 HST)
- City confirmed 1 AM last full-line departures, service until 1:30 AM Jan 1. Official GTFS still omits them. Josh approved a dated advisory + honest incomplete-timetable messaging, not synthetic station times or DB changes. Notice expires automatically; see alerts. Jan 1 check expiration, Jan 3 report feed limitation.

## Top priority (Josh, Dec 27 HST)
- **Live traffic at `/traffic`** (public, indexed): police reports island-wide, tap for map, on-device "near me"; cards on Browse and the welcome page. Josh wants it found by people, Facebook most of all. Code: `src/lib/traffic-*.ts`, `src/routes/traffic.tsx`, `TrafficTile.tsx`. Next (ask Josh first): push alerts for accidents on a saved commute; rider reports; severity (police feed has none).

- Home page (Dec 28): "/" opens the app for everyone; About section for first visits only (`HomeAbout.tsx`). Intro page lives on at /welcome only.

## In progress (who owns it)
| Item | Owner / where | State |
|---|---|---|
| Traffic feed status and map navigation (Dec 28) | ChatGPT lead; `cloudflare` | Shipped `6182eee`; live version matched, all 9 health checks passed. Mobile verified 320×640/390×844 with actual map/router and synthetic feed. Full CI revealed unrelated test lint issue; follow-up test-only fix, see `docs/maintenance/autofix-log.md`. |
| Station names in the app (English + Hawaiian smaller/muted underneath) | Session "NALU — Skyline station names in app (Sonnet)"; branch `wip/station-names` | Shipped to `cloudflare` (see git log "Merge station names"); live since e3a3638; Skyline was closed at check time, so the two-line names still need a look on a daytime Skyline trip. Follow-up: guide/SEO pages use the same names (`docs/seo/backlog.md`). |
| Fix plan (Phases 0–5) | `docs/architecture/fix-plan.md` | Approved Oct 11. Phase 0 DONE Oct 11 (f6f9204: combined search off; 2b0ecfd: Lovable no-ops removed; left for Josh: Lovable fallbacks in `docs/maintenance/autofix-log.md`); Phase 1 DONE Oct 12 (recording, no repro; fold into Phase 2); Phase 2 LIVE Oct 13 (e9daeec, switch ON; result + follow-ups in fix-plan.md). Lovable cleanup DONE Oct 14. Phase 3 started Oct 14: Browse screen + 6 Commute sections moved (pure moves), index.tsx ~4,490 lines; next session moves the hook/state code — see `docs/architecture/index-split.md`. |
| Trust & authority pages (About, How Nalu decides, footer, listings) | After Phase 2 | Moved by Josh's plan approval; Sonnet build + one Opus check of the About page. Brief in `docs/seo/backlog.md`. |

## Parked / waiting
- Planner speed: Phase 2 cut rows-ready (Kapolei midday 5–10 s → 3.6–4.6 s); the database itself is still the limit at rush hour. Migration 0065 parked (54/60 identical) — `scripts/db-speed/README.md`. Arrive By with a car still on the phone until its Workers CPU time is read (`fix-plan.md`).
- P-2 items 1 and 3 (live "Right now" card, map on guides): need an Opus session; live card waits for planner speed.
- Bay Area ("Nalu · Bay Area"): plan and data size in `docs/cities/`; `BAY511_API_KEY` exists. Waits for budget and Oʻahu being fast and right.
- Answer-first guide format: SEO agent, after the build queue.

## Money and infrastructure
- Supabase **Free** plan (shared CPU, 500 MB RAM, 500 MB DB, 5 GB egress, **no backups**). Pro ($25/mo) deferred by Josh — no spending until he says so.
- Owner items: Cloudflare WAF rate limit on `/_serverFn/`; AirNow key likely wrong; optional `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` for the cost check.

## Agents and sessions
- Routines: recreated in ChatGPT Dec 28: Daily Watchman + Triage (Mon/Wed/Fri 6:13 AM HST), SEO Discovery (Mon 5:58 AM HST), Weekly Review (Sun 9:47 AM HST), monthly AI-visibility reminder (1st 9:51 AM HST); runbooks in `docs/agents/routines/`. Premium UX Review remains paused (cost).
- "NALU — Ask Nalu (Haiku, questions only)": Josh's cheap Q&A session; read-only. It answers from this file and the docs below.
- Main session: **ChatGPT Nalu lead** (owner handoff Dec 28). Read `chatgpt-handoff:HANDOFF.md` and linked files for the transfer context; work only on `cloudflare` (live), never `main` or `chatgpt-handoff`. Decisions, leading the agents, hand-offs; memory in `lead.md` + `lead-memory.md`; agent reports in `inbox.md`.

## Where things are recorded
Alerts `docs/maintenance/alerts.md` · autonomous fixes `docs/maintenance/autofix-log.md` · weekly reports `docs/reviews/` · UX backlog `docs/experience/backlog.md` · SEO backlog/log `docs/seo/` · proposals `docs/product/proposals.md` · service limits `docs/maintenance/service-limits.md` · cities `docs/cities/`.
- Oct 13 ~2:30 PM HST: Phase 2 FINISHED and live (e9daeec; rollback `SERVER_TRIP_PLAN = false` in src/lib/trip-plan-client.ts). SEO routine re-enabled (next Thu 5:58 AM).
- Oct 14: Lovable leftovers removed in one cleanup (sign-in broker, LOVABLE_* fallbacks, previewAuthStorage, `.lovable/`, bunfig excludes). Kept: build wrapper, `VITE_LOVABLE_CONNECTOR_*` env names, AGENTS.md. Business stats grant: Josh is granting EXECUTE on usage_stats()/funnel_stats().
- Oct 13 (lead) build queue after Phase 2, one at a time: (1) Lovable cleanup DONE Oct 14; (2) dependency upgrade pass (Sonnet, security-keys); (3) Phase 3 split of src/routes/index.tsx, one area per session; (4) Arrive By with car: Workers CPU read. SEO pass items 7–11 run in the SEO routine from Thu (1–2 per run). Stats access granted by Josh, verified Oct 13.
- Oct 14 (research): Hawaiʻi traffic sources — no usable travel-time feed (GoAkamai turned travel times off Oct 2021; cameras only, terms forbid reuse). Keep TomTom. Doc: `docs/architecture/hawaii-traffic-sources.md`. Optional: calibration log, zipper schedule note.
- Oct 15 (lead, Josh asked): alerts question now also shows on the first open of the installed Home Screen app (not only after sign-in); "blocked" messages give exact iPhone/Android Settings steps. Already-allowed phones are signed up silently, no question.
- Oct 15 (lead): Google sign-in moved to Google Identity Services on ridenalu.com (falls back to the old Supabase redirect); blocked-alerts help dialog live. security-keys: no critical/high. Waiting on Josh phone test (Safari + Home Screen app); then Josh removes the supabase.co entry and submits Google brand verification.
