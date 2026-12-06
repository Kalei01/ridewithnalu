# Passdown — Weekly Review (Sun 9:47 AM HST) and Repository Steward
Last updated: 2026-12-06 (weekly review). Keep ≤ 60 lines; see README.md. Gate and cadence: `docs/agents/run-gates.md`.

## Decisions waiting on Josh
- Supabase Pro ($25/mo: backups + more memory) — deferred for budget; don't push it, mention only if a risk appears.

## Open P0/P1
- Cross-major dependency upgrades left (audit 6: zod 3→4 direct dep, minimatch, esbuild via drizzle-kit, vitest mocker). Dec 6 in-range pass done (57deeef, 42→6).
- Mapbox drive time shown as "Confident call"/"Moving steady" with no baseline or incident data (drive.functions.ts:571, VerdictDomain.tsx:143). 🔴 with MAIN since Oct 25; matters only when TomTom is refused.
- Planner database time still the speed limit; slow first tries Nov 30, Dec 2, Dec 4 (queueing/cold cache, not the doubled data); watch Dec 7/9. Arrive By with a car on the phone path.
- ed3ba71 sat undeployed ~36 h (cause unknown; Cloudflare build log needed; lockfile still resolves most packages from Lovable's npm mirror — hypothesis).

## Follow-ups for next Sunday
- Watchman Dec 7/9: first-try speed; a trip dated on/after Dec 6. Check the guide chips lift the guide→app rate (0 trips from 54 guide landings this week; panel live only Dec 6).
- Standing P2 each week until done: overdue removals `/welcome-classic` + `/home-preview` + `components/welcome/*` (46 days late); prune `docs/experience` (23 MB); `main` triggers in quality.yml/nalu-ci.yml; Nalu CI verify fails at Lint on every push since Nov 29.
- HDOT "on your route" matching (hdot-lane-closures.functions.ts:319-325) and Skyline hours/holidays (nalu-ai.server.ts ~609: Dec 24, 25, 31, Jan 1) once code moves.
- BUSINESS SNAPSHOT: weekly users 56 vs 20 (Dec 6; guide landings 54); first openai referral.

## Last cleanup
- 2026-12-06: nothing to trim (passdowns within limits, premium.md 58/60; logs dated within 90 days, oldest Oct 5–7; 8 reports). docs/experience 23 MB (Josh to say if finished screenshots can go).

## Recent runs (newest first: R+ found/fixed, R0 nothing, S skipped)
- 2026-12-06 R+ (5 specialists + pre-push review ran; 1 🟡 fix: dependencies 42→6, 57deeef; 4 escalated; report docs/reviews/2026-12-06.md)
- 2026-11-29 R0 (quiet week; timetable resolved by the new feed; no specialists; own checks only; report docs/reviews/2026-11-29.md)
- 2026-11-22 R0 (quiet week, 0 code commits; no specialists; own checks only; report docs/reviews/2026-11-22.md)
- 2026-11-15 R0 (quiet week again: 0 code commits; no specialists; own checks only; report docs/reviews/2026-11-15.md)
- 2026-11-08 R0 (quiet week: 0 code commits since Oct 25; no specialists; own checks only; report docs/reviews/2026-11-08.md)
- 2026-10-25 R+ (5 specialists ran; 1 🟢 docs fix; 3 escalated; report docs/reviews/2026-10-25.md)
- 2026-10-18 R+ (5 specialists ran; 0 fixes; 2 escalated; report docs/reviews/2026-10-18.md)
- 2026-10-11 R+ (5 specialists ran; no fixes; 4 escalated; report docs/reviews/2026-10-11.md)
