# Passdown — Daily Watchman + Triage (weekdays 6:13 AM HST)
Last updated: 2026-12-28 (Watchman run).

## Watching
- Airport → Waikīkī: three times now (Oct 15, Nov 13, Nov 27) the first try showed Skyline "No Skyline trip that makes sense" next to a faster direct W LINE bus (41–42 min); re-runs a minute later showed Skyline = Bus (49–50 min). Likely the "Skyline doesn't beat the direct bus" filter, not a failure (outside the Kapolei/ʻEwa silent-failure rule). Escalate only if it shows with no faster bus.
- **Skyline "No Skyline trip" on the first rush-hour try, Kapolei → downtown** (OPEN since Oct 7; alerts.md). Phase 2 went live Oct 13 ~2:30 PM (trip search now one server request). Keep running the SILENT FAILURES check and the 60 s retry; log "seen again" lines, don't re-investigate.
- Health planner time ~5.8–6.2 s (flag line 6000 ms). Slowness is known (planner speed parked).

## Next run
- Dec 30 ad hoc owner-approved fix: City confirms NYE extension; official GTFS and production timetable omit it. Date-limited advisory and uncertainty handling; see alerts. Jan 1 verify notice expires 1:30 AM HST and ordinary service resumes; no guessed trip times.
- Stop adding the "Airport Skyline no trip beside a faster bus" count; it is expected.
- Timetable alert CLOSED Nov 30 (new TheBus feed valid to 2027-03-06, health green). Dec 6 starts the new service period: on Dec 7 (Mon) check the trips carefully (E, 40, 42, 52, 13, 4, 6 trip counts changed — see inbox, SEO Nov 30) and DB size (225 MB of 500 MB). Watch first-try timing: Nov 30 was slow (8–21 s) for ~3 minutes.
- TomTom alert CLOSED Nov 6 ("via TomTom" Nov 4 + Nov 6). If health says "via FALLBACK Mapbox" again, reopen in alerts.md; notify only if a Drive row says "Can't check traffic".
- Skyline alert is CLOSED (Oct 14). Keep the SILENT FAILURES check + 60 s retry; if "No Skyline trip" returns, reopen in alerts.md and escalate to MAIN (inbox.md). Planner health 5.4–6.4 s: only flag if >6000 AND new info; known issue.

## Recent runs (newest first: R+ found/fixed, R0 nothing, S skipped)
- R0 (Mon Dec 28: trips yes — Monday + code changes; riders OK first try and retry (4–10 s); planner 5260 ms; 21 pages OK, /traffic loads; health all green). WEEKLY: users 34 (prev 24; 18 direct, 6 google, 4 bing, 3 site, 1 guide, 1 chatgpt, 1 duckduckgo), accounts 4, new 0, 0 signed in
- R0 (Fri Dec 25: trips skipped: no code change since Dec 23, no open alert, planner 5442 ms, last browser run 2 weekdays old, not Monday; health all green, 20 pages OK)
- R0 (Wed Dec 23: trips yes, riders OK first try and on retry (4–8 s); planner 5615 ms; 20 pages OK; HPD ok; Airport Skyline "no trip" beside 42-min bus = 11th known note)
- R0 (Mon Dec 21: trips yes, riders OK first try and on retry (5–10 s); planner 7251 ms (known range); 20 pages OK; HPD ok; Airport Skyline "no trip" beside 41-min bus = 10th known note). WEEKLY: users 23 (prev 102; 14 direct, 8 google, 1 duckduckgo), accounts 4, new 0, 0 signed in; daily opens fell from ~10–14/day early Dec (35 on marathon day Dec 12) to 3/day Dec 16–19 and 1/day Dec 20–21; search clicks steady (0–2/day); weekly line: came back 12 of 107 new phones (11%), trips tried 1 of 33 landings, guide landings 22 (was 111)
- R0 (Fri Dec 18: trips yes, riders OK first try and on retry (4–8 s); planner 7172 ms (known 5–7 s range, trips fast); 20 pages OK; HPD ok; Airport Skyline "no trip" beside 42-min bus = 9th known note)
- R0 (Wed Dec 16: trips yes, riders OK first try and on retry (4–9 s); planner 6256 ms; 20 pages OK (new /how-nalu-works); HPD ok; Airport Skyline "no trip" beside 42-min bus = 8th known note)
- R0 (Mon Dec 14: trips yes, riders OK first try and on retry; planner 5861 ms; 19 pages OK; HPD query timed out once, plain feed ok; Airport Skyline "no trip" beside 41-min bus = 7th known note; the "How should Nalu plan your trip?" screen no longer appears on link trips, so the script's Include-driving click just times out (~20 s of my run time, not rider time); rows ready ~3–4 s after load). WEEKLY: users 99 (prev 65; 96 direct, 2 guide-hours, 1 home), accounts 4, new 1, 0 signed in; DB 135 MB
- R+ (Sat Dec 12, ad hoc: user-reported React #418 once on marathon guide; 20 live loads clean, no code cause found; logged WATCHING)

## Last run
- Mon Dec 28, 6:14 AM HST (trips: yes): health all green (planner 5260 ms, timetable valid to 2027-03-06, 68 days), 21/21 pages OK, http→https 301, 3 trips + retries fine.
