# Passdown — Weekly Review (Sun 9:47 AM HST) and Repository Steward
Last updated: 2026-12-13 (weekly review). Keep ≤ 60 lines; see README.md. Gate and cadence: `docs/agents/run-gates.md`.

## Decisions waiting on Josh
- Supabase Pro ($25/mo: backups + more memory) — deferred for budget; don't push it, mention only if a risk appears.

## Open P0/P1
- zod 3.x runtime dep has a memory-exhaustion advisory (GHSA-mrhx-c7xc-m3w5; fix = zod 4, cross-major). `bun audit` 6 (1 high, 5 mod; 5 are dev tooling).
- Mapbox drive time shown as "Confident call"/"Moving steady" with no baseline or incident data (drive.functions.ts:571, VerdictDomain.tsx:143). 🔴 with MAIN since Oct 25; matters only when TomTom is refused.
- Save-commute card can store a generic quick-pick/guide-chip point as exact Home/Work (keep-prompts.ts:51-57, 117-145); car default stored as if chosen (index.tsx ~470, 701, 4490). 🔴 with MAIN (Dec 13).

## Follow-ups for next Sunday
- Before Dec 24: Skyline hours text/holidays (nalu-ai.server.ts:613; SkylineNowCard "every day"). Funnel rate limit; quote-consent rule in nalu-lead.md. HDOT "on your route" matching.
- Standing P2 each week until done: overdue removals `/welcome-classic` + `/home-preview` + `components/welcome/*` (53 days late); prune `docs/experience` (23 MB); `main` triggers in quality.yml/nalu-ci.yml; index.tsx 5,030 lines (split stalled).
- Check Dec 14 / Dec 21 Monday SEO guide→app read: this week 102 guide landings → 5 `guide-hours` app landings, 6 trips total. Confirm this Sunday's timetable import (import_log id 16) ran; valid to 2027-03-06.
- First-Sunday monthly slice due Jan 3 (steward full, transit-accuracy, security-keys, product ideas).

## Last cleanup
- 2026-12-13: premium.md 83→29 lines and inbox.md 72→25 trimmed (finished builds condensed, entries before Nov 29 removed); other passdowns within limits; logs dated within 90 days (oldest Oct 5–7); 9 reports. docs/experience 23 MB (Josh to say if finished screenshots can go).

## Recent runs (newest first: R+ found/fixed, R0 nothing, S skipped)
- 2026-12-13 R+ (4 specialists ran, performance skipped; 0 fixes; 4 escalated; docs cleanup; report docs/reviews/2026-12-13.md)
- 2026-12-06 R+ (5 specialists + pre-push review ran; 1 🟡 fix: dependencies 42→6, 57deeef; 4 escalated; report docs/reviews/2026-12-06.md)
- 2026-11-29 R0 (quiet week; timetable resolved by the new feed; no specialists; own checks only; report docs/reviews/2026-11-29.md)
- 2026-11-22 R0 (quiet week, 0 code commits; no specialists; own checks only; report docs/reviews/2026-11-22.md)
- 2026-11-15 R0 (quiet week again: 0 code commits; no specialists; own checks only; report docs/reviews/2026-11-15.md)
- 2026-11-08 R0 (quiet week: 0 code commits since Oct 25; no specialists; own checks only; report docs/reviews/2026-11-08.md)
- 2026-10-25 R+ (5 specialists ran; 1 🟢 docs fix; 3 escalated; report docs/reviews/2026-10-25.md)
- 2026-10-18 R+ (5 specialists ran; 0 fixes; 2 escalated; report docs/reviews/2026-10-18.md)
- 2026-10-11 R+ (5 specialists ran; no fixes; 4 escalated; report docs/reviews/2026-10-11.md)
