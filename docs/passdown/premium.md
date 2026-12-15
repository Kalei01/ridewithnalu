# Passdown — Premium UX Review (Wed 10:47 AM HST)
Last updated: 2026-12-13 (weekly review cleanup; trimmed from 83 lines — finished builds live in git history and the backlog). Keep ≤ 60 lines; see README.md. Gate and cadence: `docs/agents/run-gates.md`.

## Current focus
- Backlog: `docs/experience/backlog.md`; seasons: `docs/experience/seasonal.md`; direction: `docs/product/direction.md`.
- The Premium UX routine is PAUSED (cost, Oct 24). Builds run as sessions for NALU MAIN.

## Design pass (Dec 15, for MAIN, committed locally, NOT pushed)
- Subtract and consolidate: one **More block** (`MoreBlock.tsx`: rider quote + 4 quiet rows: Share Nalu, Share your experience, How Nalu works, Compare with Google Maps) at the end of /welcome and every guide; each item once per page (`LegalFooter more` and the guide footer drop their copies). /welcome: removed header "Plan my trip", usage line, account pitch, "Put it on your phone" line (now under Plan ahead), WhyNalu compare link. Skyline guides: picker is the one action (no CTA card, no TripCheckPanel), why-Nalu line is the picker's `lead`. App trip screen: removed the extra "Share your experience" (Tell Nalu opens the same form).
- WhyNalu has three custom SVG icons (pick, clock+alert, car/rail/bus dots in map colours). /how-nalu-works redesigned (flow diagram, sg-cards, source list, privacy bullets match privacy.tsx).
- Picker: "Start from where you are" is a quiet button under the start chips; answer caption merged (one line with sources). Skyline guides: "Facts checked: December 2026, against the TheBus timetable valid through Mar 6, 2027" (`SKYLINE_FACTS_CHECKED`); other guides show "October 2026" only until the SEO sweep re-checks them.

## Trust and conversion build (Dec 15, for MAIN, committed locally, NOT pushed)
- "Why Nalu" 3 points (`WhyNalu.tsx`) on /welcome under the headline, one-line version on both Skyline guides; "Facts checked" line from one constant (`FACTS_CHECKED_ON`/`FACTS_FEED` in guides.ts; re-check facts against the Dec 6 TheBus feed, then bump). Sources line under picker answer + app verdict (`SourcesLine`), `/how-nalu-works`, security headers (`src/lib/security-headers.ts`, CSP report-only), account section hidden until an answer or visit 2 (`answer-seen.ts`).
- Rider quotes: `src/content/rider-quotes.ts` only; never write or sample text. Carousel appears at 3+ entries. "Share your experience" opens Tell Nalu.
- **Rider quotes: how a note becomes a quote.** The weekly review looks in feedback notes for the consent marker (last line `[OK to quote`). Only those. Copy the words exactly (no edits, fixes or trimming), attribute as the rider chose (first name, initials or "A Nalu rider"; default "A Nalu rider"), add area only if they said it, `received` = date of the note, `consent` = "Ticked 'You can quote this' in Tell Nalu". Add as a new entry in rider-quotes.ts; never invent or paraphrase.

## Dec 13 weekly-review follow-ups (built for MAIN, committed locally, NOT pushed)
- Link-trip car default now saved with the commitment (`accessFromLink`, only for "vehicle"); restored note + "Based on: … (assumed)". Funnel server fn rate-limited 60/min. Typed "OK to quote" (any case, bracketed or not) stripped before the checkbox marker; nalu-lead.md has the quote rule.
- Trip result: removed the big "Drive route" copy (row has it) and the duplicate "Live driving time" in Drive details when Drive is the pick; spacer holds the answer row's room while checking. Not touched: verdict twice (nalu-voice line) and drive time in Drive details (not exact repeats).
- "H-1 eastbound" wording on the route label only (`roads` keeps "H-1 East" for matching). Tap targets 44 px: home logo, guide breadcrumbs, dialog close, map controls. "Try my location again" chip on the start picker. Save card X already had aria-label "Not now".
- CLS: local backend gives no TomTom data, so the 0.115 was not reproduced; live check on the old build gave 0.026. Re-measure after deploy.

## Two-tap commute picker (Dec 13, built for MAIN, committed locally, NOT pushed or live)
- `CommutePicker` ("Your commute, right now") replaces the Kapolei→Downtown LiveSampleCard on home (`picker-home`) and both Skyline guides (`picker-guide-hours`, `picker-guide-parking`; Downtown chip suggested). LiveSampleCard and /api/public/home-sample removed; `liveSample()` kept (it serves the Kapolei→Downtown pair).
- Lists + sources: `src/lib/home/commute-picker.ts` (7 areas: Nalu's Kapolei point + GTFS stops 4202, 4420, 4418, 10053, 4523, 2288; 5 destinations = destinations.ts constants). Endpoint `/api/public/commute-now?from&to` (`commute-now.server.ts`, 400 on unknown ids, 15-min pair cache, 120-s miss cache, 5 AM–9 PM HST).
- Links now accept `from=lat,lon&fromname=` (`parseSharedStart`, handled in index.tsx link effect) so the trip opens from the picked start with no location. "Use my location" sends no start.
- No Save button in the picker: every area is a generic spot. The app's own KeepCommuteCard still offers a named start as Home after the answer (existing reviewer note).
- Review fixes (same day): stand-in start/destination flags (`startStandIn`/`destStandIn`) block Save; disclosure line; chip labels name the real spot; picker replaces the home "Try it live" block ("Somewhere else…" chip opens WhereToSearch); solid Open button; only idle height reserved.
- Funnel: counted only through the ref tags on Open in Nalu (trip_tried/answer_shown); chip taps themselves are not counted (no new step).

## Conversion push (Dec 12–13, Sonnet builds for MAIN) — LIVE (build 8b3e563)
- Home "Right now: Kapolei → Downtown" live sample card; live answer cards on /guides/skyline-rail-guide and /guides/skyline-park-and-ride (pick only from `createNaluVerdict`; hidden when stale, expired timetable or Mapbox/unchecked mode). Funnel: newest link tag per visit (`visitRef()`).
- Link-opened trips answer first: no trip question, car included by default with "Planned with a car. No car?" one-tap switch, "Where are you starting?" picker when location is denied (`src/lib/link-trip.ts`, `LinkTripStart.tsx`).
- "Save this trip as your commute?" card after the answer (`KeepCommuteCard`, `src/lib/keep-prompts.ts`): never overwrites Home/Work, GPS start only ≤ 50 m, not for reversed trips or tapped stops; Add to Home Screen on visit 2+.
- "Is Skyline running right now?" card (timetable, cached per service date, no TomTom). Home usage line (funnel `answer_shown`, hidden under 50). Tell Nalu "You can quote this on ridenalu.com" box (consent = last note line `[OK to quote`). Share link = destination + Leave now + `ref=share`.
- Open reviewer notes (Dec 13 weekly review): save card can store a generic START_PICKS point or guide-chip destination as exact Home/Work (`keep-prompts.ts:51-57`, `:117-145`); car default is recorded as if chosen (`index.tsx` ~470, 701, 4490); Skyline guide card says "about 4:00 AM to 10:30 PM, every day" (real: 3:57 AM–10:35 PM; no weekday service Dec 24, 25, 31, Jan 1); link-trip CLS 0.115; trip result repeats the same facts; "Home: where you are now" wording on link trips.

## Browse redesign (sheet) — PREVIEW ONLY at /browse-preview (noindex, not linked)
- Phases 1–3 + rounds 5–6 built (PEEK/HALF/FULL sheet, layers, traffic/incident pins, station card, drive times on place chips). Real Browse on "/" untouched; waiting on Josh's "switch it" (see main.md). Code: `src/components/commute/browse/`.

## Home / Browse / Commute redesigns — LIVE since Oct 14 (8e78842, 31648e8). Guides redesign complete Oct 15.
- Overdue removal DONE Dec 13 (cloudflare): `/welcome-classic`, `/home-preview`, `src/components/welcome/*`, their PUBLIC_PAGES / `public-paths.test.ts` entries, routeTree regenerated, `scripts/diag` defaults now `/welcome`. `/welcome` and "/" use only `components/home/*`.
- Known, not ours: "ala moana" search ranks shops above the mall (shared geocoder). Re-run `scripts/home/bake-island.mts` when TheBus changes Skyline run times (new feed ends 2027-03-06).

## Don't touch
- Planner/verdict logic, timeouts, database (main session). Guide pages' focus (SEO agent).

## Recent runs (newest first: R+ found/fixed, R0 nothing, S skipped)
- R+ (Oct 21), R+ (Oct 14); paused since Oct 24.

## Last run
- 2026-10-21 ran: greeting pill server-rendered, no 52 px jump (CLS 0), off-switch by head script (273833b). Halloween window Oct 24–31 passed.
