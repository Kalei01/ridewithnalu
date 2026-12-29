# Passdown — SEO Discovery (Mon/Thu 5:58 AM HST)
Last updated: 2026-12-28 (conversion telemetry cutover). Keep ≤ 60 lines; see README.md. Gate and cadence: `docs/agents/run-gates.md`.

## Current focus
- Oct 14: strategy written, docs/seo/strategy.md; run order is the RUN ORDER section of backlog.md. Evidence: 374 impressions, 4 clicks, pos 10.3; skyline-park-and-ride is the winner (157 impr, pos 7). Research only, no code changed.
- Backlog: `docs/seo/backlog.md`; log: `docs/seo/search-review-log.md`.
- Evidence so far (Oct 8): 18 impressions, 0 clicks, 18/19 pages indexed (/disclaimer unknown). Too thin to act on.
- Rush-hour section is live on /oahu-commute (Oct 22, TomTom 2025 City view).

## Waiting / follow-ups
- Dec 28 telemetry cutover: use the corrected weekly-line; distinguish non-traffic guide daily entries, guide-link app trips, inline quick-check attempts/answers, traffic entries and traffic navigation taps. Anonymous event aggregates are not matched conversions. First rolling seven days mixed with legacy events; no direct before/after comparison. Jan 4/18 recheck; wait ~100 corrected guide entries before recommending layout changes. Missing secure read-only credentials here; do not invent fresh results.
- WEEKLY LINE (Josh, Dec 15): run `bun scripts/weekly-line.mts` every Monday (came back + trips tried) and log it. First reading Dec 15: came back 5 of 61 new phones (8%); trips tried 3, answers shown 3 from 121 landings (2%); guide landings 111, guide-link trips 1.
- Dec 13 (NALU MAIN step 4, built locally, awaiting push): SkylineNowCard on /guides/skyline-rail-guide ("Is Skyline running right now?", timetable only, API /api/public/skyline-now, code in src/lib/skyline/). Needs: push, live check at 390 px, mobile-design review, then read funnel tag `skyline-now` about Dec 27. H-1 traffic page skipped (no search demand; see backlog). The rail guide's live sample card (tag guide-hours-live) was added by another session the same day; the new card sits above it.
- STANDING WEEKLY (Josh, Dec 5): run the guide-to-app check in .claude/agents/nalu-seo.md every Monday, and keep going after it works. GUIDE-TO-APP (Dec 5, Josh asked): baseline 1 guide tap in 118 guide landings. New TripCheckPanel (one-tap destinations) on the parking and hours guides with tags guide-parking and guide-hours. As of Dec 7: 59 guide landings in 8 days, 0 taps on the new panel yet (live since Dec 5-6, ~20 landings). Re-read funnel_counts by ref about Dec 19 and Jan 2 (trip_tried, answer_shown for those tags). If still near zero: live answer on the page, not more buttons.
- Oct 15 (NALU MAIN): guide redesign FINISHED and live (28ed3f4); guide bodies are editable again. Titles, descriptions, FAQ, JSON-LD and section ids unchanged. Reuse the shared pieces in src/components/guides/GuideBlocks.tsx (StatTiles, OptionCards, GuideMap, GuideDetails, FactList, CompareCards) and GuideLayout's `strip` prop for answer-first work. Nov 11 CTR/position read must factor in the Oct 15 redesign. Answer-first still to do: ʻEwa, Mililani, airport, UH.
- Oct 15 (MAIN): ALL guides + hub redesigned and LIVE (last 28ed3f4); guide bodies open for edits again; reuse GuideBlocks.tsx pieces. Earlier: both Skyline guides redesigned and LIVE (parking 954df78, rail 281036d): map, lot/area cards, What-to-know strip; titles, descriptions, FAQ and section ids unchanged. Note this when reading the Nov 11 CTR/position check.
- Oct 14: titles/snippets and station names shipped for rail, parking, late-night guides. Next: station names on remaining guides; recheck rail table at 390px; compare CTR Nov 11.
- Skyline station names changed in the app (English first, Hawaiian second; table in `docs/product/direction.md`). Update guide pages to match once the app change is live — check main.md.
- Marathon guide: race held Dec 13; guide is now past tense with the 2027 weekend (Dec 11-12, 2027, per the marathon FAQ). Next: when the 2027 advisory appears (likely Nov 2027), rewrite for 2027. No weekly check needed.
- Dec 7 DONE: new TheBus schedule checked against the guides; ʻEwa guide Route 42 figures fixed (see the Dec 7 log entry). Not re-measured: A and U Line ride times. Next schedule change: feed valid to 2027-03-06.
- Trust & authority pages are built by a separate Opus session (Tue Oct 13); don't duplicate.

- App station names live since e3a3638; guides can now be updated (English name first, Hawaiian second; table in docs/product/direction.md).

## Recent runs (newest first: R+ found/fixed, R0 nothing, S skipped)
- R+ (Dec 28)
- R0 (Dec 21)
- R+ (Dec 14)
- R+ (Dec 7)
- R0 (Nov 30)
- R+ (Nov 23)
- R0 (Nov 16)
- S (Nov 2, Nov 9: not run, session idle)
- R0 (Oct 26)
- R+ (Oct 22)
- R+ (Oct 19)
- R+ (Oct 15)

## Last run
- Mon Dec 28: RUN OK. 6,110 impressions, 53 clicks (flat). Added "Traffic now" to guide footers; marathon snippet to past tense; weekly line now counts picker-guide trips. Weekly line: back 1/23 (4%), trips 4 of 55 landings, guide-link trips 1.
- Jan 4: /traffic index status (unknown to Google on Dec 28); hours guide position/clicks (9.6, 12); re-check non-Skyline guide facts against the current feed (valid to 2027-03-06).
