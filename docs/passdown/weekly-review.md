# Passdown — Weekly Review (Sun 9:47 AM HST) and Repository Steward
Last updated: 2026-11-29 (weekly review). Keep ≤ 60 lines; see README.md. Gate and cadence: `docs/agents/run-gates.md`.

## Decisions waiting on Josh
- Supabase Pro ($25/mo: backups + more memory) — deferred for budget; don't push it, mention only if a risk appears.

## Open P0/P1
- (none open). Timetable RESOLVED Nov 29: TheBus new feed (Nov 24) loaded by the weekly job (import_log 14, 37,913 trips, last service day 2027-03-06, health green 97 days). Next expiry Mar 6, 2027.
- Mapbox drive time shown as "Confident call"/"Moving steady"/"Easy drive" with no baseline or incident data (drive.functions.ts:571, index.tsx ~3590). 🔴 queued with MAIN, unfixed since Oct 25. Matters only while TomTom is refused (flapped Oct 21–Nov 4).
- Planner database time still the speed limit (0065 parked); Arrive By with a car on the phone path.

## Follow-ups for next Sunday
- Database size 131 → 225 MB (45%) after the new feed (two service periods). Re-read Dec 6 and after the Dec 6 import; WATCH at 70% (350 MB).
- Dec 6 is the first day of the new schedule: Watchman Dec 7 should test a trip on/after Dec 6. First-Sunday monthly slice due Dec 6 (steward, transit-accuracy, security-keys, product ideas).
- Overdue removals: `/welcome-classic` + `/home-preview`; prune `docs/experience` (23 MB); dependency pass (audit 18). Verify Mapbox `depart_at` and HDOT "Full closure" once code moves.
- BUSINESS SNAPSHOT: weekly users 14 vs 23 (Nov 29); no trip tried by real riders in the funnel. Suggest weekly-review goes monthly after Dec 7 if code stays frozen (Josh yes/no).

## Last cleanup
- 2026-11-29: nothing to trim (passdowns/logs within limits, dated within 90 days; 7 reports). docs/experience 23 MB (Josh to say if finished screenshots can go).

## Recent runs (newest first: R+ found/fixed, R0 nothing, S skipped)
- 2026-11-29 R0 (quiet week; timetable resolved by the new feed; no specialists; own checks only; report docs/reviews/2026-11-29.md)
- 2026-11-22 R0 (quiet week, 0 code commits; no specialists; own checks only; report docs/reviews/2026-11-22.md)
- 2026-11-15 R0 (quiet week again: 0 code commits; no specialists; own checks only; report docs/reviews/2026-11-15.md)
- 2026-11-08 R0 (quiet week: 0 code commits since Oct 25; no specialists; own checks only; report docs/reviews/2026-11-08.md)
- 2026-10-25 R+ (5 specialists ran; 1 🟢 docs fix; 3 escalated; report docs/reviews/2026-10-25.md)
- 2026-10-18 R+ (5 specialists ran; 0 fixes; 2 escalated; report docs/reviews/2026-10-18.md)
- 2026-10-11 R+ (5 specialists ran; no fixes; 4 escalated; report docs/reviews/2026-10-11.md)
