# Passdown — Weekly Review (Sun 9:47 AM HST) and Repository Steward
Last updated: 2026-12-28 (conversion telemetry cutover). Keep ≤ 60 lines; see README.md. Gate and cadence: `docs/agents/run-gates.md`.

## Measurement note
- Dec 28: `bun scripts/weekly-line.mts` now reports distinct anonymous app/inline/traffic events and excludes navigation taps from daily entries; speed only for first app answer. First seven days after rollout mix legacy and corrected counts. Use later rolling windows and existing return cohort, never divide event totals as a matched conversion rate. Read-only analytics credentials unavailable in ChatGPT environment; report that limitation rather than guessing.

## Decisions waiting on Josh
- Supabase Pro ($25/mo: backups + more memory) — deferred for budget; don't push it, mention only if a risk appears.

## Open P0/P1
- None.
- NYE Skyline hours: City ran to 1:30 AM last year; Watchman Dec 30 checks for a 2026 notice.
- Open 🔴 for MAIN: anonymous visitors can use up the TomTom caps (per-colo/per-instance limits; WAF rate rule or shared counter); health endpoint can echo raw error text (health.server.ts:30-34, 51); privacy page omits the per-phone device_sources record (0061, ~120 days).
- TomTom budget margin: incidents worst case 2.36k/2.5k — read the dashboard around Jan 1.
- CSP report-only, decision by Jan 15 (report endpoint or enforce; HSTS also missing on static files).

## Follow-ups for next Sunday
- Jan 3 first-Sunday monthly slice: full steward audit, transit-accuracy, security-keys, product ideas; trim logs (oldest entries Oct 5–7 cross 90 days Jan 3–5); vitest patch for 2 dev-only advisories.
- Name the slow planner function (~4.8 s, 351 calls) before any speed migration; planner DB is flat since Dec 6. Spend (Supabase Pro / compute) only if Josh asks.
- Standing: prune `docs/experience` (23 MB, Josh's call); index.tsx 5,192 lines (split stalled); tests for trip-check.server.ts, how-nalu-works.tsx, fresh-drive.server.ts.
- BUSINESS SNAPSHOT (Dec 27): weekly users 33 vs 27; 3 trips tried from 54 landings; 2 of 39 new phones came back.

## Last cleanup
- 2026-12-27: main.md finished items removed, inbox entries up to Dec 12 removed; no log entry older than 90 days; 11 reports. docs/experience 23 MB (Josh to say if finished screenshots can go).

## Recent runs (newest first: R+ found/fixed, R0 nothing, S skipped)
- 2026-12-27 R0 (quiet week, 0 code commits; no specialists; report docs/reviews/2026-12-27.md)
- 2026-12-20 R+ (5 specialists ran; 2 small fixes: vite 8.1.7 deps 8→5 (5c05013) and a clock-pinned test (d1a1d49); 4 escalated; report docs/reviews/2026-12-20.md)
- 2026-12-13 R+ (4 specialists ran, performance skipped; 0 fixes; 4 escalated; docs cleanup; report docs/reviews/2026-12-13.md)
- 2026-12-06 R+ (5 specialists + pre-push review ran; 1 🟡 fix: dependencies 42→6, 57deeef; 4 escalated; report docs/reviews/2026-12-06.md)
- 2026-11-29 R0 (quiet week; timetable resolved by the new feed; no specialists; own checks only; report docs/reviews/2026-11-29.md)
- 2026-11-22 R0 (quiet week, 0 code commits; no specialists; own checks only; report docs/reviews/2026-11-22.md)
- 2026-11-15 R0 (quiet week again: 0 code commits; no specialists; own checks only; report docs/reviews/2026-11-15.md)
- 2026-11-08 R0 (quiet week: 0 code commits since Oct 25; no specialists; own checks only; report docs/reviews/2026-11-08.md)
- 2026-10-25 R+ (5 specialists ran; 1 🟢 docs fix; 3 escalated; report docs/reviews/2026-10-25.md)
