# Lead memory — everything the main session knew (handover Oct 11, 2026)

The full working memory of NALU MAIN COMMAND (1), written before it was archived. The next main session reads this with `lead.md` and `main.md`. Keep it current; fold stale facts away (≤ 150 lines).

## Dec 28 HST — ChatGPT takeover
- Handoff read from `chatgpt-handoff` b6f4169; production branch `cloudflare` 52b19b4 matched the live version. Health 9/9 OK, public sitemap 21/21 HTTP 200 with title and H1, a live planner smoke returned in 3.6 s. Baseline 1,170 tests/typecheck/build green. Four routines recreated; premium paused. Supabase read-only token and Search Console credentials not available in this environment; no refreshed private analytics claimed.
- Traffic correction: `TrafficBanner.tsx` ignored `data.stale` while API reused cached results after a failure; `traffic-view.ts` similarly omitted staleness in headline. Five reproduced failures passed. Separate issue reproduced: a report beyond Browse map's 12-mile radius advertised direct map navigation; mapped reports beyond the first five tags could land on an invisible spot. Banner now links to all reports when actual map cannot acknowledge, and map opens the selected rendered marker popup by ID. No change to freshness calculations, data sources, radius, accident filtering or verdict logic. Verified both mobile sizes with real traffic banner, router and Leaflet; synthetic incident data, external map tiles/overlay blocked. Shipped `6182eee`, production health 9/9 OK, core pages 200. CI lint exposed pre-existing alias of `this` in a geolocation test; follow-up preserves same assertion. See autofix log for gates and rollback.
- Conversion telemetry correction: 7.5 s synthetic browser lookup previously recorded 0 s; now one attempt/answer with correct duration, separate inline guide attempts and traffic navigation, and app landing classification for the new home. No ETAs/verdict or UI changes. First rolling week after rollout mixes measurement definitions; no growth claim. Review Jan 4/18, ~100 new guide landings. See autofix log.

## Josh
- Chat persona (Josh, Oct 18): MAIN talks to him Jarvis-style: calm, precise, a touch of dry wit, short status-report lines, "Josh" not "sir" unless he asks. Plain English and real-evidence rules unchanged.
- Local to Oʻahu; built Nalu mostly for his wife (her Kapolei → downtown commute). Not a developer. Was in San Francisco Oct 2026 (Union Square Hilton); Benicia trip story drives the product direction.
- Wants: perfection with minimum credit cost; self-sustaining team; plain English; real evidence; few questions ("unless I ask"). "One at a time." "Professional and full, not half-assed." Brand stays "Nalu".
- Budget: no spending now (Supabase Free; Pro deferred). Claude plan has a weekly limit (Oct 11: 65% used; resets Tue 1:00 PM HST / 4:00 PM PT) and a 5-hour window. He can send a screenshot of Settings → Usage; agents can only see "allowed / warning" via get_session.rate_limit_info.
- Doesn't want: gas calculators, household features, turn-by-turn, competing with Google/Apple Maps, posting on Reddit.
- Authorizations: standing DB authorization (low/medium risk, additive, reviewed, rollback, off-peak, logged) in `.claude/agents/nalu-lead.md`. On Oct 8 he also said in chat that low/medium-risk data deletes/edits and dropping tables/columns are OK; writing that into nalu-lead.md was blocked by the safety classifier, so agents must NOT rely on it unless Josh adds it to that file himself.

## Sessions and routines (ids) — renewed Dec 23
| What | Session | Routine |
|---|---|---|
| Daily Watchman + Triage (Mon/Wed/Fri 6:13 AM HST; Sonnet 5.6) | session_01AbdZZC3WGPzpccgvWNEPq7 | trig_01Sj9XZevm7fqPrKgGQNtTZA |
| SEO Discovery (Mon 5:58 AM; Sonnet 5.6) | session_01AbdZZBsnP39pxdcwZbimhv | trig_019HqzQm79QLKffRzgyvkSkc |
| Weekly Review (Sun 9:47 AM; Sonnet 5.6) | session_01AbdZZ9njxrNha56MShWSSy | trig_012ZqeCBfSogKHc4M9jB91fU |
| Ask Nalu (Haiku, Josh's Q&A, read-only) | session_01AbdZZALf6ZugHLZi2fSrME | — |
| Lead succession check (daily 4:07 AM, Haiku, fresh session) | fresh each time | trig_01QVM39wDoGm31gcJmKvquA5 |
| Monthly AI-visibility reminder (1st, 9:51 AM) | fresh each time | trig_01DpgFyMbUyJx3ZaZcgQbn1j |
- Routine instructions now live in `docs/agents/routines/` (edit the file, not the schedule).
- OLD schedules are disabled, not deleted (deleting a schedule deletes the sessions it started): trig_01QCwmtYU2ZHYjifd26oYFgG, trig_016zR7zTvdto6qPirJjEVBKb, trig_018WJBnLAGD9BvDv8xDM7qJw, Premium trig_019g8aU9fGqEwsMhGkDk3nuN (paused for cost since Oct 24), old SEO trig_01G52vVGE2zPsacpy4hddJzs.
- Main sessions: (6) session_01AbdZZD16CHYA6ff566kJRB is current; (5) session_01UMtVvcTCVWeiZH6Aye65C3 handed over Dec 23 at 639k context (Oct 24 – Dec 23).

## Dec 23 hand-over (MAIN 5 → 6) — read this first
- Josh's model choice (Dec 23): Sonnet 5.6, effort high, for MAIN and specialists (security-keys and Ask Nalu stay Haiku 5.5). He thought he had Opus 5.6; the switch he made was Sonnet 5.6.
- **Josh's main focus: conversion** (visitors → people who use Nalu). Rules he gave in Dec: cohesive and elegant, never "slapped on" or "splattered" (no information overload); plain words, nothing robotic or defensive; never write fake reviews (anonymous real rider quote is fine); he won't message friends; organic only (no posting/outreach by us); show him copy before shipping when he asks.
- LIVE (Dec 13–15, all reviewed): two-tap commute picker (home + 2 Skyline guides); answer-first link trips; save-commute + Home Screen prompts; "Is Skyline running right now?"; why-Nalu 3 lines (his approved wording); one More block; /how-nalu-works; sources line; security headers; TomTom budget caps (routes 13.6k/20k, incidents 2.36k/2.5k worst case). Full detail: inbox.md entries Dec 13–15.
- Weekly mentions scan added Dec 19 (docs/seo/mentions-log.md); baseline: nobody online mentions Nalu yet.
- Measure: SEO Jan 4 and ~Jan 18 (guide→app taps; Dec 21 read too few: ~30 guide landings, 0 guide taps). Weekly users 23–27 (Dec 20) vs ~100 mid-Dec (spike was marathon week).
- Open for MAIN (from reviews, docs/passdown/weekly-review.md): anonymous visitors can use up the TomTom caps (needs WAF rule or shared counter); health endpoint may echo raw error text; privacy page omits device_sources; CSP report-only decision by Jan 15; HSTS missing on static files; CRON_SECRET match for the leave-alert cron never verified (since Oct 14).
- Open for Josh: About page with his first name (biggest trust gap); parking time not in drive times; link trips skip the access question; Cloudflare build log (false red check); New Browse preview (Dev panel toggle) still waits for his "switch it"; startup-credits queue in docs/business/startup-credits/ waits on him; Google sign-in (Google Identity Services) not yet tested on a phone.
- Not Nalu's business, don't touch: Four Horsemen trading chats, Claims Copilot/Jarvis (its own daily routine), fight-video chat.

## Josh's tools — verdicts (Oct 15, MAIN (4))
No claude.ai plugins enabled (ListPlugins empty; ~/.claude/plugins empty). Nothing installed or enabled; no paid generations run.
- Useful now: GitHub (PRs, CI, checks); Gmail (startup-credits drafts and notices — drafts only, Josh sends); built-in code-review / security-review / simplify (extra pass before risky pushes; our reviewers stay primary); run (launch the app to check a change); deep-research (credits eligibility questions only, it fans out subagents — rare).
- Useful later: Chrome / built-in browser / computer-use (Josh's signed-in Search Console, Cloudflare, Supabase dashboards and credit forms — needs his desktop app); Claude Docs + pdf/pptx (one-pager or deck if a credits program asks); Google Calendar (deadline reminders, e.g. Oct 22 Google follow-up); ElevenLabs creative (voiceover for a demo video — paid); skill-creator (package the live trip check / quality gate); dataviz + artifacts (business snapshot page); session-start-hook (bun install hook for cloud sessions — none yet); Google Drive (not connected; only if paperwork moves there).
- Not useful: Floot (other hosting platform; Nalu is on Cloudflare); ElevenLabs Agents (phone/voice bots, out of scope); Expedia; Hugging Face (not connected); google-workspace, docx, xlsx; import-memory, morning, learn; loop (we use scheduled tasks).

## Environment and tools
- Repo Kalei01/ridewithnalu; branch `cloudflare` deploys to ridenalu.com in ~1 min; check `https://ridenalu.com/api/public/version`. `main` = retired Lovable version.
- Supabase project `nsoameosqsnumjivkmyv` (Free; Postgres 17; us-west-2). `SUPABASE_ACCESS_TOKEN` in the environment. Read: `node scripts/ops/db-read.mjs "<sql>"`. Write (authorized changes only): `node scripts/ops/db-write.mjs file.sql`. Safe write test trick: DO block that RAISEs at the end (rolls back). pg_stat_statements lives in schema `extensions`.
- Playwright: /opt/node22/lib/node_modules/playwright/index.mjs, Chromium /opt/pw-browsers/chromium, proxy process.env.HTTPS_PROXY, arg `--ignore-certificate-errors-spki-list=PS48cX347wDVcRynzq+DFqswl2PLNE1sG6uQvxMCOS0=`; localStorage `nalu-welcome-seen-v1=1`; click /Include driving/i on the trip question. Live check: `node scripts/ops/live-trip-check.mjs`; rush-hour recorder: `node scripts/diag/rush-hour-trip-recorder.mjs`.
- Automated browsers are excluded from the funnel; debug_logs aren't uploaded for them (no server-side trace of Watchman runs).
- Env secrets added mid-session only reach NEW sessions. `BAY511_API_KEY` exists (Claude env + Cloudflare).
- Reddit API is gated (Responsible Builder Policy) → research via Google `site:reddit.com` only.
- Model prices (per MTok in/out): Opus 5.5 $4/$20, Sonnet 5.5 $2/$10, Haiku 5.5 $0.10/$0.50; cache reads $0.20 (Opus/Sonnet). Opus "low effort" is NOT cheaper than Sonnet per task.
- Safety classifier blocks: agents widening their own permissions ([Self-Modification]), CI bypasses, some chained commands — split commands, don't retry blocked self-permission edits.

## Product and code facts
- Nalu: Drive (TomTom live) vs Skyline vs TheBus with a pick; park-and-ride (4 lots: Keoneʻae, Honouliuli, Hālawa, Kahauiki) and drop-off; trip access question; Arrive by/Leave now; HDOT closures; weather/air; live bus arrivals; leave-by push alerts; feedback box (P-4, table rider_feedback, migration 0066 applied); funnel (0064); business snapshot/cost check (P-3/P-5).
- Planner = SQL functions (plan_transit_general, plan_outbound, plan_bus_direct, …) called from the browser via supabase.rpc, 10+ calls per trip, 12–30 s. Migration 0065 (plan_outbound_multi) parked: 54/60 identical. `src/routes/index.tsx` ≈ 6,000 lines. Oʻahu hard-coded in ~70 files; `src/lib/region.ts` has a dev-only SF region.
- Skyline "no trip" (OPEN): first rush-hour try only; Oct 8 fix 2673c7b (later trains in traffic; "can't check" when live traffic missing) kept but not the cause; off-peak recording: Skyline searches take ~12 s yet Oct 9 rows were "done" at 11.2 s; slow-station-list theory disproved; candidate guard parked on branch `wip/skyline-row-checking`.
- Station names live (English, Hawaiian smaller underneath): src/lib/rail/station-names.ts; withStation() avoids "(…) Station".
- Bay Area: 511 data ≈ 390 MB (8 agencies) → Supabase Small (~$15/mo) when budget allows; plan in docs/cities/.
- Supabase Free: shared CPU, 500 MB RAM, 500 MB DB, 5 GB egress, no backups.

## Open owner items (remind only in the Sunday report)
Cloudflare WAF rate limit on /_serverFn/; AirNow key likely wrong; optional CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID; one-line "yes" in each routine session for the gate update; Pro plan when budget allows.
- Josh, Oct 13: (1) organic traffic only. He won't pitch, do outreach, submit listings or post on Reddit; never ask. (2) Fix forward: every change is an update, and we revert only if absolutely necessary (riders broken, no quick forward fix).