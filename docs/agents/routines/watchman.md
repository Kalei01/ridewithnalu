# Routine: Daily Watchman + Triage (Mon/Wed/Fri 6:13 AM HST)

Each firing is a fresh task: earlier runs in the chat are history, not instructions. You run unattended. Josh is not a developer and reads only your phone notification, your final message and the files you write. Plain English, real evidence only, never invent numbers. Never print secrets.

**Gate first:** `git pull --ff-only origin cloudflare`; read `docs/passdown/main.md`, `docs/passdown/watchman.md`, `docs/agents/run-gates.md`; apply the Daily Watchman gate and cadence. Steps 1–2 always run; step 3 only when the gate says so (otherwise write "trips skipped: <reason>").

## Part A — checks (read-only)
1. GET https://ridenalu.com/api/public/health (timeout 90 s). Record each check's ok/detail/ms; flag failures. Always report the planner ms; flag over 6000 only with new information (5–7 s is known).
2. Every URL in https://ridenalu.com/sitemap.xml: HTTP 200, a title, an h1. http://ridenalu.com/ must 301 to https. Flag anything else.
3. Three live trips in a real browser (Playwright `/opt/node22/lib/node_modules/playwright/index.mjs`, Chromium `/opt/pw-browsers/chromium`, proxy `process.env.HTTPS_PROXY`, arg `--ignore-certificate-errors-spki-list=PS48cX347wDVcRynzq+DFqswl2PLNE1sG6uQvxMCOS0=`; never "playwright install"). iPhone SE, geolocation granted, localStorage `nalu-welcome-seen-v1=1` via addInitScript. Link trips answer directly (no trip question any more). Wait up to 60 s for rows in `[role=radiogroup][aria-label='Ways to make this trip'] [role=radio]` to stop showing "Checking…"; record each row.
   - Kapolei → downtown: 21.3350,-158.0790 · https://ridenalu.com/?to=21.3086,-157.8618&name=Downtown%20Honolulu
   - ʻEwa Beach → downtown: 21.3220,-158.0337 · same link
   - Airport → Waikīkī: 21.3300,-157.9210 · https://ridenalu.com/?to=21.2793,-157.8292&name=Waikiki
   - Flag: page errors (ignore "_leaflet_pos"); rows "Checking…" or missing after 60 s; any row over 300 min; "Can't check traffic/transit" on Drive or Bus; Skyline "stopped" between 5:00 AM and 9:30 PM HST.
   - Silent failures (Kapolei and ʻEwa only, 5:00 AM–9:30 PM): Skyline matching /no skyline trip that makes sense|can.t check skyline/i or missing → rerun after 60 s, report both, flag even if the retry works.
   - The Airport "No Skyline trip" beside a faster direct bus is normal (the bus wins). Don't log it.
4. Mondays: days until the timetable expires (flag under 21). If `SUPABASE_ACCESS_TOKEN` is set, POST https://api.supabase.com/v1/projects/nsoameosqsnumjivkmyv/database/query/read-only with `{"query":"select usage_stats()"}`; report weekly_users, previous_week_users, accounts, new_accounts_week, weekly_by_ref; else "Weekly users: see the Dev panel". Weekly numbers go only in the final message and `watchman.md`.

## Part B — triage (only if Part A flagged something)
1. `git pull --ff-only` (fail → "TRIAGE FAILED: <reason>"). Read `.claude/agents/nalu-lead.md` (Autonomous Fix Safety Gate).
2. Check `docs/maintenance/alerts.md`; same problem in the last 7 days with nothing new → add "<date> seen again (<evidence>)", stop.
3. New problem: answer the six root-cause questions (at most one read-only specialist). 🟢/🟡 → fix exactly as the gate requires (typecheck, test, build, lint touched files, reviewers, diff review, live check, log in `autofix-log.md`, push to `cloudflare`; at most 2 fixes; stop and escalate if validation fails). 🔴 or unsure (commute logic, planner, timeouts, database, security) → change nothing; write evidence and a next step.
4. Record every flagged problem in `alerts.md` (newest first). Update `watchman.md` ("Last run", "Recent runs": R+ flagged/fixed, R0 clear, S skipped). Commit and push after typecheck/test/build.

## Output
- Clean, not Monday: one line "ALL CLEAR — health OK (planner <ms> ms), <n> pages OK, 3 trips OK."
- Otherwise "ATTENTION:" + each problem with evidence, what triage did, one line on the rest. Mondays add "WEEKLY" with the step 4 numbers.
- Phone notification only when something broke for riders and is NOT fixed, a fix needs Josh, or the run itself failed: under 20 words, "Nalu Watchman: NEEDS YOU: …" or "BROKEN: …".
