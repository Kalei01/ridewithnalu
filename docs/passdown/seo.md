# Passdown — SEO Discovery (Mon/Thu 5:58 AM HST)
Last updated: 2026-10-11 (main session, seeded). Keep ≤ 60 lines; see README.md. Gate and cadence: `docs/agents/run-gates.md`.

## Current focus
- Oct 14: strategy written, docs/seo/strategy.md; run order is the RUN ORDER section of backlog.md. Evidence: 374 impressions, 4 clicks, pos 10.3; skyline-park-and-ride is the winner (157 impr, pos 7). Research only, no code changed.
- Backlog: `docs/seo/backlog.md`; log: `docs/seo/search-review-log.md`.
- Evidence so far (Oct 8): 18 impressions, 0 clicks, 18/19 pages indexed (/disclaimer unknown). Too thin to act on.
- Rush-hour section is live on /oahu-commute (Oct 22, TomTom 2025 City view).

## Waiting / follow-ups
- STANDING WEEKLY (Josh, Dec 5): run the guide-to-app check in .claude/agents/nalu-seo.md every Monday, and keep going after it works. GUIDE-TO-APP (Dec 5, Josh asked): baseline 1 guide tap in 118 guide landings. New TripCheckPanel (one-tap destinations) on the parking and hours guides with tags guide-parking and guide-hours. Re-read funnel_counts by ref about Dec 19 and Jan 2 (trip_tried, answer_shown for those tags). If still near zero: live answer on the page, not more buttons.
- Oct 15 (NALU MAIN): guide redesign FINISHED and live (28ed3f4); guide bodies are editable again. Titles, descriptions, FAQ, JSON-LD and section ids unchanged. Reuse the shared pieces in src/components/guides/GuideBlocks.tsx (StatTiles, OptionCards, GuideMap, GuideDetails, FactList, CompareCards) and GuideLayout's `strip` prop for answer-first work. Nov 11 CTR/position read must factor in the Oct 15 redesign. Answer-first still to do: ʻEwa, Mililani, airport, UH.
- Oct 15 (MAIN): ALL guides + hub redesigned and LIVE (last 28ed3f4); guide bodies open for edits again; reuse GuideBlocks.tsx pieces. Earlier: both Skyline guides redesigned and LIVE (parking 954df78, rail 281036d): map, lot/area cards, What-to-know strip; titles, descriptions, FAQ and section ids unchanged. Note this when reading the Nov 11 CTR/position check.
- Oct 14: titles/snippets and station names shipped for rail, parking, late-night guides. Next: station names on remaining guides; recheck rail table at 390px; compare CTR Nov 11.
- Skyline station names changed in the app (English first, Hawaiian second; table in `docs/product/direction.md`). Update guide pages to match once the app change is live — check main.md.
- Marathon guide (race Dec 13): Nov 23 added the City's permit preview (honolulu.gov/dts/2026-events/, status "submitted", roads close ~2:30 AM, reopen ~4:00 PM). Weekly until the marathon's own 2026 advisory appears: replace the preview with its times and closures, re-read the City entry (status may become approved). honolulumarathon.org is blocked from the cloud environment (403); use web search and the City page.
- DEC 7 TO-DO (new TheBus schedule starts Dec 6, loaded Nov 29): Skyline, A/U/W lines and most routes have identical weekday trip counts; routes E (82 to 78), 40 (119 to 115), 42 (91 to 96), 52 (76 to 74), 13, 4, 6 changed. Re-verify the quoted ride times and frequencies for those routes in the ʻEwa, Mililani, Kapolei, airport, UH Mānoa and late-night guides against the new period (calendar start 20261206), then update the text, "October 2026" labels, LAST_UPDATED and LAST_MODIFIED_ISO. Read-only DB query pattern is in the Nov 30 log entry.
- Trust & authority pages are built by a separate Opus session (Tue Oct 13); don't duplicate.

- App station names live since e3a3638; guides can now be updated (English name first, Hawaiian second; table in docs/product/direction.md).

## Recent runs (newest first: R+ found/fixed, R0 nothing, S skipped)
- R0 (Nov 30)
- R+ (Nov 23)
- R0 (Nov 16)
- S (Nov 2, Nov 9: not run, session idle)
- R0 (Oct 26)
- R+ (Oct 22)
- R+ (Oct 19)
- R+ (Oct 15)
- R0 (Oct 8)

## Last run
- Mon Nov 30: RUN OK, review only, no site changes. 3,637 impressions, 26 clicks. Compared the Dec 6 schedule: Skyline unchanged; bus routes E, 40, 42, 52, 13, 4, 6 changed trip counts. Next: Dec 7 re-verify those routes in the guides; marathon advisory check.
