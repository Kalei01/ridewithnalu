# Passdown — Daily Watchman + Triage (weekdays 6:13 AM HST)
Last updated: 2026-12-23 (Watchman run).

## Watching
- Airport → Waikīkī: three times now (Oct 15, Nov 13, Nov 27) the first try showed Skyline "No Skyline trip that makes sense" next to a faster direct W LINE bus (41–42 min); re-runs a minute later showed Skyline = Bus (49–50 min). Likely the "Skyline doesn't beat the direct bus" filter, not a failure (outside the Kapolei/ʻEwa silent-failure rule). Escalate only if it shows with no faster bus.
- **Skyline "No Skyline trip" on the first rush-hour try, Kapolei → downtown** (OPEN since Oct 7; alerts.md). Phase 2 went live Oct 13 ~2:30 PM (trip search now one server request). Keep running the SILENT FAILURES check and the 60 s retry; log "seen again" lines, don't re-investigate.
- Health planner time ~5.8–6.2 s (flag line 6000 ms). Slowness is known (planner speed parked).

## Next run
- Timetable alert CLOSED Nov 30 (new TheBus feed valid to 2027-03-06, health green). Dec 6 starts the new service period: on Dec 7 (Mon) check the trips carefully (E, 40, 42, 52, 13, 4, 6 trip counts changed — see inbox, SEO Nov 30) and DB size (225 MB of 500 MB). Watch first-try timing: Nov 30 was slow (8–21 s) for ~3 minutes.
- TomTom alert CLOSED Nov 6 ("via TomTom" Nov 4 + Nov 6). If health says "via FALLBACK Mapbox" again, reopen in alerts.md; notify only if a Drive row says "Can't check traffic".
- Skyline alert is CLOSED (Oct 14). Keep the SILENT FAILURES check + 60 s retry; if "No Skyline trip" returns, reopen in alerts.md and escalate to MAIN (inbox.md). Planner health 5.4–6.4 s: only flag if >6000 AND new info; known issue.

## Recent runs (newest first: R+ found/fixed, R0 nothing, S skipped)
- R0 (Wed Dec 23: trips yes, riders OK first try and on retry (4–8 s); planner 5615 ms; 20 pages OK; HPD ok; Airport Skyline "no trip" beside 42-min bus = 11th known note)
- R0 (Mon Dec 21: trips yes, riders OK first try and on retry (5–10 s); planner 7251 ms (known range); 20 pages OK; HPD ok; Airport Skyline "no trip" beside 41-min bus = 10th known note). WEEKLY: users 23 (prev 102; 14 direct, 8 google, 1 duckduckgo), accounts 4, new 0, 0 signed in; daily opens fell from ~10–14/day early Dec (35 on marathon day Dec 12) to 3/day Dec 16–19 and 1/day Dec 20–21; search clicks steady (0–2/day); weekly line: came back 12 of 107 new phones (11%), trips tried 1 of 33 landings, guide landings 22 (was 111)
- R0 (Fri Dec 18: trips yes, riders OK first try and on retry (4–8 s); planner 7172 ms (known 5–7 s range, trips fast); 20 pages OK; HPD ok; Airport Skyline "no trip" beside 42-min bus = 9th known note)
- R0 (Wed Dec 16: trips yes, riders OK first try and on retry (4–9 s); planner 6256 ms; 20 pages OK (new /how-nalu-works); HPD ok; Airport Skyline "no trip" beside 42-min bus = 8th known note)
- R0 (Mon Dec 14: trips yes, riders OK first try and on retry; planner 5861 ms; 19 pages OK; HPD query timed out once, plain feed ok; Airport Skyline "no trip" beside 41-min bus = 7th known note; the "How should Nalu plan your trip?" screen no longer appears on link trips, so the script's Include-driving click just times out (~20 s of my run time, not rider time); rows ready ~3–4 s after load). WEEKLY: users 99 (prev 65; 96 direct, 2 guide-hours, 1 home), accounts 4, new 1, 0 signed in; DB 135 MB
- R+ (Sat Dec 12, ad hoc: user-reported React #418 once on marathon guide; 20 live loads clean, no code cause found; logged WATCHING)
- R+ (Fri Dec 11: HPD feed still red, 2nd run (query+plain timeouts), display-only, escalated to inbox, no notification; slow-morning alert CLOSED after 3rd clean morning; trips yes, first tries 7–13 s, retry same; planner 6506 ms; 19 pages OK; scratchpad was wiped, trips.mjs rewritten)
- R+ (Wed Dec 9: HPD police-report feed red, both queries timed out, still red 2.5 min later — display-only, new alert in alerts.md, no notification; trips yes, all fine first try 9–10 s, no "Can't check" rows (2nd clean morning); planner 5844 ms; 19 pages OK)
- R0 (Mon Dec 7: post–Dec 6 service change OK; trips yes, all fast first try 2–5 s, retry fine; planner 6480 ms; DB 134 MB (was 225); 19 pages OK; Airport Skyline "no trip" beside 42-min bus = 4th known note). WEEKLY: users 56 (prev 24; 55 direct, 1 openai), accounts 3, new 0, 0 signed in
- R+ (Fri Dec 4: planner 6691 ms; Airport first try 43.9 s with Skyline+Bus "Can't check right now", re-run fine; Kapolei/ʻEwa ok first try; 19 pages OK; 3rd slow-morning sighting, escalated to inbox, no notification)
- R+ (Wed Dec 2: slow morning again — planner 8172 ms, Kapolei 33.5 s and ʻEwa 16.2 s first try with Bus "Can't check TheBus right now", retry fine; 19 pages OK; escalated to inbox, no notification)
- R+ (Mon Nov 30: slow morning — ʻEwa Beach first try Skyline "Can't check Skyline", retry ok, recovered in ~3 min; timetable alert closed, new feed to 2027-03-06; planner 6970 ms; escalated to inbox, no notification)
- R+ (Fri Nov 27: timetable red 8 days left, no decision/feed → notified Josh; riders OK first try; Airport first-try Skyline "no trip" next to a 41-min bus (3rd time), re-run normal; planner 5741 ms)
- R0 (Wed Nov 25: trips yes; riders OK first try; known flag: timetable red, 10 days left; HPD check failed once and recovered in 2 min; planner 3904 ms)
- R0 (Mon Nov 23: trips yes; riders OK first try; only known flag: timetable red, 12 days left, seen again; planner 5599 ms)
- R0 (Fri Nov 20: trips yes; riders OK first try; only known flag: timetable red, 15 days left, seen again; planner 5572 ms)
- R0 (Wed Nov 18: trips yes; riders OK first try; only known flag: timetable red, 17 days left, seen again; planner 5754 ms; HPD query timed out once, plain feed ok)
- R+ (Mon Nov 16: health "timetable" red, 19 days left, known from Sunday's review → alerts.md entry, no notification; riders OK first try; planner 6646 ms known)
- R0 (Fri Nov 13: trips yes; planner 6675 ms known; Airport first try Skyline "no trip" beside a 42-min W LINE bus, 2 re-runs normal — same as Oct 15)
- R0 (Wed Nov 11: all clear, trips yes; planner 5323 ms; TomTom ok; Mon Nov 9 run was delivered 2 days late, so none that day)
- R0 (Fri Nov 6: trips yes; riders OK first try; TomTom ok 2nd run in a row → alert closed; planner 6831 ms known; HPD query timed out once, plain feed ok)
- R0 (Wed Nov 4: trips yes; riders OK first try; TomTom ok "via TomTom" (1st ok run since Oct 28); planner 5588 ms; Mon Nov 2 run was delivered ~2 days late, so none that day)
- R0 (Fri Oct 30: trips yes; riders OK first try; TomTom 403 fallback back on after working Oct 28 → reopened as seen again; planner 5173 ms)
- R0 (Wed Oct 28: trips yes; TomTom back via TomTom → Oct 21 alert closed; riders OK first try; planner 6728 ms known)
- R0 (Mon Oct 26: trips yes; riders OK first try; TomTom 403 fallback still on, seen again; planner 5978 ms)
- R0 (Fri Oct 23: trips yes; riders OK first try; TomTom 403 → Mapbox fallback still on, seen again)
- R0 (Thu Oct 22: trips yes; riders OK first try; only known issue: TomTom 403 → Mapbox fallback, seen again)
- R+ (Wed Oct 21: Drive "Can't check traffic" on all trips; TomTom health checks fail "no route returned"; escalated, alerts.md + inbox)
- S (Tue Oct 20: trips skipped — no code change since Oct 19, no open alert, planner 1627 ms, 5 R0 in a row; health + 19/19 pages OK)
- R0 (Mon Oct 19: all clear, trips yes; planner 5028 ms; Skyline first try on all trips)
- R0 (Fri Oct 16: all clear, trips yes; planner 5503 ms; Airport Skyline normal, no repeat of Oct 15 note)
- R0 (Thu Oct 15: all clear, trips yes; planner 1638 ms; one Airport first-try Skyline "no trip" next to a 41-min bus, retry normal — see Watching)
- R0 (Wed Oct 14: Skyline first-try OK on default + phone path → alert closed; only health planner 6403 ms, known)
- R0 (Tue Oct 13: all clear, trips yes; Skyline OK first try, 2nd morning in a row)
- R0 (Mon Oct 12: all clear, trips yes; first Skyline-OK first try since Oct 6)

## Last run
- Mon Nov 30, 6:15 AM HST (trips: yes — Monday): health: timetable GREEN (96 days, valid to 2027-03-06); planner 6970 ms (over 6000), drive 4.6 s, HPD both feeds timed out (ok again 3 min later); 19/19 pages OK, http→https 301. FLAG: ʻEwa Beach first try Skyline "Can't check Skyline right now" (21.3 s); retry Skyline 1 hr 14 min; Kapolei 10.7/13.2 s, Airport 8.6 s (slow); re-run ʻEwa Beach 6.9 s fine. Logged in alerts.md + inbox, no notification.
- WEEKLY: users this week 18 (previous week 22; 16 direct, 2 from home), accounts 3, new accounts 0, 0 signed in. Timetable valid until 2027-03-06 (96 days).
