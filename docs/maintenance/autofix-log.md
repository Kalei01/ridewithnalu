# Autonomous fix log

Every fix an agent makes without Josh's approval, under the Autonomous Fix Safety Gate in `.claude/agents/nalu-lead.md`. Newest first. Escalated (🔴) issues are not logged here; they go in the weekly report in `docs/reviews/`.

### 2026-12-28 HST — Correct first-trip, answer-speed and landing telemetry
- Class: 🟡 — existing anonymous analytics and reporting only; no commute/verdict, provider, privacy/consent, database or layout changes.
- Root causes: two destination effects in `use-funnel-trip` reset the clock immediately after starting it; speed buckets could be emitted on later answers without another app-answer event. Background trip results could count before the rider saw them. On guide quick checks, answers had an inline tag but valid attempts did not. The new app home was still classified as intro, traffic page taps bypassed the first-daily landing gate, and the top traffic CTA was not recorded. Weekly totals mixed traffic navigation and guide inline answers with app entries and trips.
- Fix: one ordered visible-trip state transition; app speed bucket only for the first attempted daily answer event; separate tagged guide quick-check attempts/answers; first daily entry classification and distinct traffic navigation/taps; weekly report separates aggregate event counts (not matched people or individual conversions). Existing local once/day, owner/bot exclusions and coarse tags retained; no extra data-source calls or stored personal data.
- Reproduction: real React hook in headless Chromium, simulated 7.5 s lookup previously reported 0 s and duplicate attempt calls; corrected fixture records 7.5 s with one attempt and one answer. Guide picker fixture records a paired inline attempt/answer, GPS handoff no premature attempt. Synthetic data and blocked provider requests; not a live speed benchmark. Independent transit/mobile static and diff security clearance: no new critical/high issues. Full gate: typecheck exit 0, 140 files / 1,184 tests passed, build exit 0, configured touched-file lint clean; weekly-line script has no ESLint configuration and safely exits without its read-only token. Exact CI lint in disposable copy: 0 errors / 72 unchanged warnings. Production check still required after push.
- Evidence boundary: Dec 28 SEO log recorded 55 landing events, 4 trip attempts, 7 answers, 1/23 new phones returning, 41 guide landings, 1 guide-link app trip and 4 guide answers (including inline). These are pre-fix event aggregates, not a conversion rate. No new private analytics or Search Console read (read-only credentials unavailable). First rolling seven-day window after deployment mixes old and corrected definitions; timing/attempts/landings are not directly comparable. Review Jan 4 and Jan 18, ideally after ~100 newly measured guide entries; no measured retention increase claimed.
- Rollback: revert the commit containing this entry.

### 2026-12-28 HST — Repair pre-existing CI lint error in Cloudflare fetch receiver test
- Class: 🟢 — test-only; no runtime or rule change.
- Issue: Nalu CI for `6182eee` failed the full repo lint step at `src/lib/drive/hpd-geolocate.test.ts:550` (`@typescript-eslint/no-this-alias`). Verified identical code in baseline `52b19b4`.
- Fix: record the original receiver predicate directly inside the test stub instead of aliasing `this`. Default false still detects zero calls; accepted receiver values remain `undefined` or `globalThis`, exactly as before. Real fetch restored in `finally`; no assertions weakened, no suppression.
- Validation: 36 focused tests and 1,177 full tests passed, typecheck/build passed, touched lint clean, exact CI `bun run lint -- --fix` ran in a disposable copy (0 errors / 72 existing warnings). Raw lint without auto-fix has many pre-existing formatting findings; no bulk formatter changes committed. Independent seven-case receiver predicate equivalence and diff/security review passed. Post-push checks still required.
- Rollback: revert the commit containing this entry; production runtime code is unchanged.

### 2026-12-28 HST — Police report freshness and reliable report-to-map navigation
- Class: 🟡 — localized rider-facing status and navigation only; no change to how fresh data, traffic classification, places, or commute choices are calculated.
- Root cause: `TrafficBanner.tsx` treated only a transport error as stale, missing `data.stale` when the server had reused an earlier successful police feed. `traffic-view.ts:trafficHeadline` likewise omitted that flag. `TrafficBanner.tsx:Row` blindly dispatched coordinates for any placed report, but `BrowseScreen.tsx:mapIncidents` limits the nearby map to 12 miles; `NearbyTransitMap.tsx` rendered only five tags and silently flew to coordinates even when its marker was missing or invisible. These are display/navigation bugs, not source or geography faults.
- Fix: distinguish cached/unknown information from current data and retain the available reports; use the actual map incident IDs, a real full-list link as fallback, and acknowledge focus only when the rendered marker exists. Open that marker's own popup, including beyond the visible tag limit; leave radius, ordering, caps, map overlay, privacy policy and recommendations unchanged. No new dependencies or service calls.
- Validation: reproduced five freshness failures and one remote navigation failure before implementation. Local Chromium checks at 320×640 and 390×844 (synthetic reports, real TrafficBanner/Leaflet/router, external tiles/overlay blocked): correct fresh/stale copy (no-data also covered by regression test), no horizontal overflow, sixth tag-less incident popup within map and viewport, and list navigation for distant, unmounted, or missing marker. Independent transit/mobile diff and security review: no new critical/high findings. Full gate: 138 files / 1,177 tests passed, typecheck/build exit 0, touched lint 0 errors; three existing hook-dependency warnings in NearbyTransitMap unchanged. Production live check required after push.
- Confidence: high in tested flow; no claim of live police-feed or basemap availability. Live `6182eee86659` confirmed, 9/9 health checks OK, `/`, `/traffic`, `/roadwork`, `/welcome` returned 200. Quality workflow passed; Nalu CI stopped in its full lint step on a pre-existing test-only issue.
- Rollback: revert the commit containing this log entry for map navigation, then the preceding `Distinguish stale police traffic reports from current conditions` commit for freshness if necessary; never reset pushed history.

Entry format:

```
### 2026-12-20 HST — Dependency patch (vite 8.1.7) and a clock-pinned test
- Class: 🟡 dependency lockfile + one exact patch pin (in-range); 🟢 test-only clock pin
- Issue: `bun audit` 8 (1 critical: Vite dev server remote code execution, GHSA-p4f5-76q4-ffq7, <8.1.7, dev server only; 7 moderate). Separately, `hdot-lane-closures.functions.test.ts` "marks same-road matches" began failing on Dec 20 (also on the unmodified baseline): its fixture closures are dated Dec 17-18, 2026 and the lookup reads the real clock.
- Fix: `bun audit fix` (in-range): `package.json` vite 8.1.6 -> 8.1.7; lockfile semver 7.8.5 -> 7.8.6, 6.3.1 -> 6.3.2 (commit 5c05013). Audit 8 -> 5 (all moderate, dev tooling). Test: pinned only `Date` to Dec 13 inside that one test, assertions unchanged (commit d1a1d49); product code untouched.
- Validation: typecheck 0; 134 files / 1150 tests pass; build 0; lint of the touched test clean; sha512 of vite/semver matches `npm view`; `bun audit --prod` clean; pushed, live build d1a1d49c8e5d, health ok, 7 pages 200, live trip rows fine; CI verify and quality green on the commit.
- Confidence: high
- Rollback: `git revert 5c05013` (dependencies) and/or `git revert d1a1d49` (test)

### 2026-12-06 HST — Dependency security update: audit 42 -> 6 (P1 from the monthly security audit)
- Class: 🟡 (lockfile plus one exact patch pin; in-range only; runtime packages touched)
- Issue: `bun audit` 42 advisories (2 critical, 19 high, 17 moderate, 4 low); most newly published since the Oct 18 pass (undici, zod 4.6.x, DOMPurify, re2js, websocket-driver, cross-spawn; seroval no longer critical).
- Root cause: transitive packages pinned to older patch versions in `bun.lock`; no code issue.
- Fix: `bun audit fix` (in-range): `package.json` vite 8.1.5 -> 8.1.6; lockfile zod 4.6.6, seroval 1.6.11, undici 7.30.1, dompurify 3.5.0, re2js 2.8.7, websocket-driver 0.8.3, websocket-extensions 0.3.0, ws 8.23.0, cross-spawn 7.1.1, launch-editor 2.14.2, picomatch. No direct dependency added or removed. Remaining 6 (1 high, 5 moderate) need cross-major upgrades: zod 3 -> 4 (direct dep), minimatch, esbuild via drizzle-kit, @vitest/mocker.
- Validation: baseline typecheck 0 and 990 tests; after: typecheck 0, 116 files / 990 tests, build 0; security-keys reviewed the diff (no new packages or registries; sha512 matched `npm view`); pushed as 57deeef; live: version 57deeefc2c77, health ok, 7 pages 200, live trip rows in 4.0 s, `bun audit` 6.
- Confidence: high
- Rollback: `git revert 57deeef` (restores `bun.lock` and `package.json`; it does not undo the earlier ed3ba71 guide commit that deployed in the same build)

### 2026-10-25 HST — Weekly review: ignore test-output folders; repair doubled alerts log
- Class: 🟢 (ignore-file lines and docs only; no code, no behavior)
- Issue: `.gitignore` had no `playwright-report/`, `test-results/` or `coverage/` (nothing of that kind is tracked today). `docs/maintenance/alerts.md` had grown to 191 lines: commit 1c391d3 (Oct 21) doubled the whole file and spliced two stray fragments into the Oct 7 line.
- Fix: three `.gitignore` lines; alerts.md rebuilt to one copy (98 lines) with the Oct 21 status and the Oct 22–23 "seen again" notes under the Oct 21 entry; nothing else removed.
- Validation: duplicate block compared line-for-line before removal; 6 alert headings remain; no code changed.
- Rollback: `git revert <sha>` (original is also in commit 1c391d3).

### 2026-10-18 HST — Dependency pass: audit 19 -> 1 (P1 from weekly review)
- Class: 🟡 (lockfile-only, same ranges; one override)
- Issue: `bun audit` 19 advisories (2 critical, 13 high, 3 moderate, 1 low).
- Root cause: transitive packages pinned to old patch versions in bun.lock (seroval 1.5.6 under @tanstack/router-plugin, shell-quote, brace-expansion, js-yaml, nanoid, source-map-js); @grpc/grpc-js held at 1.9 by firebase's firestore-compat (firestore is not used in src).
- Fix: `bun audit fix` (in-range patch/minor lockfile updates, no package.json change, TanStack router/start untouched and aligned: router 1.170.41, start 1.168.60; seroval now 1.6.8 everywhere); package.json override `@grpc/grpc-js: ^1.13.6` (resolves 1.14.6). No major jumps.
- Validation: audit after = 1 moderate (esbuild <=0.24.2 via drizzle-kit, dev-time only); tests 781 pass, typecheck, build; live smoke recorded in inbox.
- Confidence: high
- Rollback: git revert <sha> (restores bun.lock and package.json)

### 2026-10-18 HST — Funnel recording check (no bug; regression test added)
- Class: 🟢
- Issue: weekly review P1-1: from Oct 15 only `landed_intro` rows in funnel_counts.
- Root cause: none in the code. Live check with a phone user agent on ridenalu.com: fresh visit records landed_intro, trip_tried, answer_shown, answer_under_5s; returning visit records landed_app. The data match real traffic: app_opens shows 2, 2, 1 real phones per day on Oct 15-17 (12 on launch day Oct 14), and the only device with trips since (debug_logs, Oct 16) is a phone first counted Oct 14 and then owner-flagged (signed in, `nalu-owner-device-v1`), which the funnel excludes by design. Landed_app is also skipped the same day a phone already counted landed_intro (first landing of the day only).
- Fix: none needed. Added src/lib/funnel.test.ts (once per step per day, first landing only, link tag sent, webdriver / headless / owner phones excluded). Bot exclusion untouched.
- Validation: tests 781 pass, typecheck, build, eslint on the new file.
- Confidence: high. My live check sent 2 real-looking funnel rows and 2 app opens (Oct 18, phone UA) before I started blocking them.
- Rollback: git revert <sha>

### 2026-10-16 17:00 HST — Sentry: aborted view transition + late Leaflet frame
- Class: 🟢
- Issue: Sentry on "/" (phones): 4x InvalidStateError "Transition was aborted ... Prepaint layout check failed"; 2x TypeError "_leaflet_pos" (Oct 14).
- Root cause: A) router `defaultViewTransition` calls document.startViewTransition and awaits only updateCallbackDone, so Safari's rejected ready/finished promises were unhandled (src/router.tsx). B) WalkingMicroMap queued an animation frame calling invalidateSize that was never cancelled; if the map was removed first it hit panes that no longer exist (WalkingMicroMap.tsx:62). The Oct 14 errors likely predate or straddle removeMapSafely (06:10 UTC Oct 14), which covered only removal.
- Fix: src/lib/view-transition-safe.ts (skip animation when tab hidden / reduced motion, swallow ready/finished rejections, navigation unchanged); sentry-client drops only that exact error; leaflet-safe `isMapAlive` guard used in WalkingMicroMap (frame cancelled on cleanup) and CommuteRouteMap delayed fits.
- Validation: tests 764 pass, typecheck, build; new unit tests; live smoke check recorded in inbox.
- Confidence: medium-high (B cannot be reproduced; watch Sentry after deploy)
- Rollback: revert the commit.

### <YYYY-MM-DD HH:MM HST> — <short title>
- Class: 🟢 / 🟡
- Issue: what was detected (and by which agent/check)
- Root cause: file:line and why it failed
- Fix: what changed (files)
- Validation: what ran and the result (typecheck / tests / build / lint / regression / live)
- Confidence: high / medium
- Rollback: git revert <sha>
```

---

### 2026-10-13 ~7:00 PM HST — Skyline row kept through the 8-option cap (P1 "No Skyline trip")
- Class: 🟡 — planner logic, ordered by NALU MAIN (P1 build session); extra validation below
- Issue: Skyline row said "No Skyline trip that makes sense right now" while drive + Skyline trips existed (alerts.md, Oct 7 alert; root cause from the Oct 13 triage).
- Root cause: `mergeTransitOptionsWith` (src/lib/commute-model.tsx) kept 7 plain trips + 1 extra-transfer trip; with 7+ plain bus trips every drive + Skyline trip (tagged extra-transfer) fell off.
- Fix: after the same cap, a row (Skyline / Bus) with no trip left gets its best trip back in the planner's own order (plain by arrival, then tagged by arrival), added on top of the 8 and marked `rowSlot`; nothing kept is dropped. Arrive By paging ignores `rowSlot` trips when deciding where a page ends (else it stopped early: reviewer finding, ae30373). Scoring, tags and filters unchanged; the verdict changes only where a row was wrongly empty (in Arrive By a recovered trip can be the pick when it leaves latest and makes the target). Test `src/lib/skyline-row-slot.test.ts` with real answers (`src/lib/fixtures/skyline-cap-kapolei-1630.json`); replay harness `scripts/diag/skyline-slot.proof.ts`.
- Validation: new tests fail before, pass after (cap: 4/4; Arrive By paging: picked the 5:10 bus instead of 6:50); 649 tests, typecheck, build. Replay of real database answers (captured 6:40 PM HST) for 20 trips (Phase 2 fixed set + 4–6:30 PM windows): only Kapolei → downtown 4:00, 4:30, 6:30 PM (car) changed, Skyline row empty → Drive to Keoneʻae → Skyline → bus; 17 others identical. transit-accuracy APPROVE (after one High, Arrive By paging, fixed in ae30373); security-keys PASS. Live ae30373, 6:56 PM HST, default and `?plan=phone`: Kapolei → downtown and ʻEwa Beach → Merchant St show a Skyline row; Airport → Waikīkī (No driving) unchanged; no page errors.
- Confidence: high
- Rollback: git revert ae30373 916b4e2 (fix forward preferred)

### 2026-10-14 HST — Phase 0c: Lovable leftovers removed (one cleanup)
- Class: 🟡 — Josh's Oct 11 instruction; keys confirmed set in Cloudflare
- Issue: Lovable fallbacks left after the move to Cloudflare (Phase 0b KEPT list).
- Fix: removed the sign-in broker (`src/integrations/lovable`, `@lovable.dev/cloud-auth-js`; Google/Apple now call Supabase directly), `LOVABLE_API_KEY` fallbacks (AI needs `OPENAI_API_KEY`, push needs the Firebase service account), `LOVABLE_CRON_SECRET` fallback, `previewAuthStorage.ts`, `.lovable/`, "Lovable Cloud" error wording, 3 `bunfig.toml` excludes; README one line. KEPT: `@lovable.dev/vite-tanstack-config`, `VITE_LOVABLE_CONNECTOR_*` env names (read by Firebase web, Mapbox, PostHog code), AGENTS.md. Left for later: stale names in `.claude/agents/security-keys.md`, unused `VITE_AUTH_PROVIDER` in `.env`.
- Validation: 641 tests, typecheck, build; security-keys: no critical/high (cron still fails closed). Live (12fd552, ridenalu.com): email sign-in screen loads; Google sign-in redirects via Supabase to accounts.google.com (not completed); trips load rows (Kapolei→downtown, Airport→Waikīkī), page errors 0 (only a blocked Cloudflare beacon from the test sandbox).
- Confidence: high
- Rollback: git revert de1058b 101109d and the third cleanup commit

---

### 2026-10-13 ~2:30 PM HST — Phase 2: one server request per trip (switch ON)
- Class: 🟡 — approved build (fix-plan Phase 2), no change to decision rules
- Issue: the phone ran 10+ planner calls per trip (12–30 s at rush hour, silent gaps; Skyline "no trip" alert).
- Fix: `planTripServer` (src/lib/transit-plan.functions.ts, transit-plan.server.ts) runs `planTransitTripDetailed` on Cloudflare with parallel searches, deadlines, limits and caches; `lookupTrafficMinutes` (drive.functions.ts); switch + fallback in src/lib/trip-plan-client.ts; planner dependencies injectable (transit-plan.ts). Arrive By with a car stays on the phone.
- Validation: 641 tests, typecheck, build, eslint on touched files; replay side-by-side 30/30 identical, live phone vs server identical on 3 trips (scripts/phase2/); transit-accuracy (HIGH grace + subrequests found and fixed; re-check: safe), security-keys (no critical/high; Mediums fixed: Hawaiʻi-only input, 30 stations, redacted server logs), nalu-performance (fixed: abort past deadline, 4+2 open calls; Arrive By with a car held on the phone), mobile-design (no difference). Live e9daeec: default path uses the server, rows identical to the phone path.
- Confidence: high for Leave Now; rush hour still to be confirmed by the Watchman.
- Rollback: set `SERVER_TRIP_PLAN = false` in src/lib/trip-plan-client.ts (or git revert e9daeec).

### 2026-10-11 ~11:20 PM HST — Phase 0a: stop calling the unapplied combined station search
- Class: 🟢
- Issue: every trip sent `plan_outbound_multi` (migration 0065, parked, not in production), got a 404, then fell back to `plan_outbound`; the 10-minute "missing" memory is per browser.
- Root cause: `src/lib/transit-plan.ts` `fetchOutbound` always tried `fetchOutboundTogether` first.
- Fix: switch `USE_OUTBOUND_MULTI = false` (comment points to the parked migration); per-station search runs directly; combined code kept. Tests: new "never asks while off" test; multi-path tests run with the switch on.
- Validation: typecheck, 618 tests, build, eslint on touched files; transit-accuracy and security-keys: no issues. Live (f6f9204): rows load, no page errors, 0 `plan_outbound_multi` requests, `plan_outbound` used.
- Confidence: high
- Rollback: git revert f6f9204

### 2026-10-11 ~11:40 PM HST — Phase 0b: Lovable editor leftovers
- Class: 🟢
- Issue: Lovable leftovers after the move to Cloudflare.
- Fix: removed `src/lib/lovable-error-reporting.ts` (+ its call in `__root.tsx`) and the Lovable badge CSS in `styles.css`; both only touched things that exist in the Lovable editor/host. KEPT (still used or doubtful): Lovable sign-in broker fallback (`integrations/lovable`, `@lovable.dev/cloud-auth-js`; prod uses `VITE_AUTH_PROVIDER=supabase` from `.env`), `previewAuthStorage.ts`, `LOVABLE_API_KEY` fallbacks for AI lines and push (depend on Cloudflare secrets not visible from the repo), `LOVABLE_CRON_SECRET` fallback, `@lovable.dev/vite-tanstack-config` (build-critical), 3 unused `bunfig.toml` excludes (file says ask Josh first), `.lovable/`, README Lovable text, "Lovable Cloud" wording in 3 Supabase error strings.
- Validation: two independent checks (evidence list + fresh agent trying to prove use) agreed; typecheck, 618 tests, build; security-keys no issues. Live (2b0ecfd): rows load, no page errors. Note: `__root.tsx` already had prettier errors on lines I did not touch; left alone.
- Confidence: high
- Rollback: git revert 2b0ecfd

---

### 2026-10-07 ~10:27 PM HST — Applied migration 0066 (rider feedback)
- Class: 🟡 — standing database authorization (owner, Oct 8)
- Issue: P-4 "Tell Nalu something" notes were quietly dropped until the table existed.
- Fix: applied `drizzle/migrations/0066_rider_feedback.sql` (new `rider_feedback` table and `submit_rider_feedback`; additive, RLS on, service-role only; notes older than 180 days are removed on the next submit; at most 200 notes a day).
- Validation: database reviewer OK; security-keys Low only (per-instance rate limit is a backstop, the daily cap is the real bound; old notes are purged only when someone submits). Verified the table and function exist, RLS on, anon/authenticated denied, service role can execute; a test note saved inside a transaction that was rolled back, and the table still has 0 rows. Live at 390×844: "Something look off? Tell Nalu" on the trip screen opens the form, no sideways scroll, no page errors.
- Confidence: high
- Rollback: see the Rollback line at the end of the migration file.

### 2026-10-08 ~5:35 PM HST — Applied migration 0064 (visitor funnel)
- Class: 🟡 — standing database authorization (owner, Oct 8)
- Issue: P-1 funnel counts were discarded until the table existed.
- Fix: applied `drizzle/migrations/0064_visitor_funnel.sql` (new `funnel_counts` table, `record_funnel_step`, `funnel_stats`; additive, RLS on, service-role only).
- Validation: database reviewer OK; security-keys no critical/high (Medium: endpoint has no rate limit and accepts any link tag — counts approximate); verified the table and both functions exist with RLS on and anon access denied; live site 200. Automated browsers are excluded by design, so the first real counts will come from riders.
- Confidence: high
- Rollback: see the Rollback line at the end of the migration file.
