# Nalu search review log

Newest entry last. Each run of the twice-weekly search review appends one entry.

## 2026-10-06 (Tue) — first logged run

**Evidence**
- Search Console (sc-domain:ridenalu.com), 28 and 90 days: 0 clicks, 0 impressions, no queries or pages. Data only exists for Oct 3 and Oct 5 (both zero). Too early to judge anything from search data.
- Sitemap: 19 URLs submitted, no errors; Search Console reports 0 "indexed" in the sitemap summary, but URL inspection shows 13 of 19 URLs as "Submitted and indexed".
- URL inspection not yet indexed: /install (unknown to Google), /roadwork, /guides, /guides/uh-manoa-without-parking, /disclaimer (all "Discovered - currently not indexed").
- Autocomplete, Google results, Supabase and official-source checks were not run this time; with zero search data they would not change the choice of work. Nothing was extrapolated.

**Changed (backlog items 1 and 2)**
- Kapolei and ʻEwa guides: headings now use the searched wording ("Kapolei to Honolulu drive time on H-1", "…by train and bus", "ʻEwa Beach to Honolulu drive time", "…by train: bus to Skyline", "Drive or train? / Drive, bus or train? How to choose your commute"). Added a short rule of thumb to each, built only from timetable figures already on the page (train + A Line about 55–60 min on board from East Kapolei; 91 and E scheduled about 1 hr to 1 hr 20 min). No new times invented. Titles and descriptions unchanged.
- /install: title shortened to "Install Nalu on iPhone or Android | Nalu" (was 61 chars), og:image and twitter card added.
- Footer shared by public pages (LegalFooter) now links to /guides and /roadwork as well as /oahu-commute.
- Canonical links added to /privacy, /terms and /disclaimer.
- Sitemap lastmod bumped for /install and the two guides.
- Fixed a sideways scroll on phones (page 402 px wide on a 390 px screen) on the ʻEwa guide: the bus timetable stretched the page layout. Guide layout grids now cap at the screen width. Found by the mobile-design reviewer; present before this run.
- Reviewer notes: transit-accuracy flagged that the first draft of the Kapolei rule compared door-to-door drive time with on-board time only; reworded to include the wait and walk. security-keys: no findings.

**Sources** (as recorded in each page's own "Sources (checked …)" comment): TheBus GTFS timetable valid Sept 28 to Dec 5, 2026; thebus.org; City and County of Honolulu Skyline pages.

**Rejected / not done**
- Backlog 3–5 not started: nothing in the evidence yet justifies a new page; /oahu-commute focus left as set on Oct 6.
- Backlog 6 (first-party drive-time sampling): needs the owner's approval and a TomTom terms check; not built.

**Backlog status**
- 1 done. 2 done.
- NEXT 3 (Pearl City / ʻAiea), 4 (Pearl Harbor–Hickam), 5 (rush-hour section on /oahu-commute): open.
- Standing: November 2026 marathon closures update; after Dec 5, 2026 re-check TheBus facts and LAST_UPDATED.

## 2026-10-08 (Thu) — review only, no page changes

**Evidence**
- Search Console, 28 and 90 days (same totals): 0 clicks, 18 impressions, average position 14.7. Impressions by page: /guides/skyline-rail-guide 12 (position 12.3), /guides/honolulu-airport-without-driving 4 (position 25.8), /guides/kapolei-to-downtown 1 (position 9), the old http:// homepage 1. Queries (1 impression each): "skyline timetable" (position 10), "skyline transit honolulu" (48), "car to hnl terminal 1" (34), "car to hnl terminal 2" (28), "hnl terminal 1 pickup" (29), "escort" (4). Far too little to act on. The airport queries are about driving to the terminals, a different intent from the guide, at positions 28 to 34, so nothing to chase.
- Index status: 18 of 19 sitemap URLs are "Submitted and indexed" (up from 13 on Oct 6). Only /disclaimer is still unknown to Google. It is linked from every footer; the next crawl should find it.
- Google autocomplete: "honolulu rush hour times" and "honolulu rush hour traffic times" are suggested (demand for backlog item 5). "pearl city to downtown honolulu" is suggested (item 3). "aiea to downtown honolulu" and "pearl harbor hickam skyline" return no suggestions (weak demand for item 4). "skyline rail schedule", "skyline rail hours" and "skyline rail schedule today" are suggested; the existing Skyline guide already covers hours.
- Not run: Google results pages, Supabase, other official sources. With 18 impressions they would not change the choice below.

**Changed:** nothing on the site. Docs only.

**Why nothing changed**
- The trip and Skyline guides were edited today by the premium agent (07b055b, 004f6b6, d3d4e0d), so the 14-day rule applies; the answer-first format queued Oct 8 should wait until that polish is finished and the build queue is clear (planner speed 2 is not yet applied to production; honest-loading batch still in progress).
- Item 5 (rush hour): the demand is real, but TomTom's Honolulu page loads its numbers with scripts, and my fetch could not confirm the backlog's figures (50.5% congestion, 88 hours, 25:06 and 26:19 for 10 km). Not published until someone can read them on the page.
- Item 3 (Pearl City / ʻAiea): some demand, but needs sourced station facts first. Item 4 (Pearl Harbor–Hickam): no autocomplete demand, so lowered.

**Backlog status:** 3 TODO (some demand), 4 TODO (weak demand), 5 TODO (blocked on verifying TomTom figures), 6 DECISION. Oct 8 queue items and trust pages unchanged. docs/seo/ai-visibility.md has no entries yet, so no assistant-answer evidence this run.

## 2026-10-14 (Wed) — strategy session, on-site items built by the SEO session

**Evidence** (Search Console, 28 and 90 days): 374 impressions, 4 clicks, position 10.3. /guides/skyline-park-and-ride 157 impr (4 clicks, pos 7.0); /guides/skyline-rail-guide 88 (pos 9.2, 0 clicks; queries skyline hours, schedule, fare, timetable); late-night 19 (pos 6.3). Strategy and sources: docs/seo/strategy.md.

**Changed** (guides.ts, two guide pages, sitemap lastmod)
- Rail guide title "Skyline Hours, Schedule and Fares (2026) | Nalu" (47 chars) with an answer-first description (daily about 4 AM to 10:30 PM, every 10 min until 8:30 PM, $3 HOLO). Park-and-ride title "Skyline Parking: 4 Free Park-and-Ride Lots | Nalu", description names the lot that fills by 8 AM. Late-night title now mentions the last Skyline train. Measure CTR again about Nov 11; change nothing sooner.
- Station names on the rail and park-and-ride guides now read English first, Hawaiian second, per docs/product/direction.md ("Ahua" spelled as in that table). The rail station table dropped its Parking column (folded into connections) so it fits phone width better.

**Not built:** the planned /guides/skyline-fares-and-hours. The rail guide already answers hours, fares and last trains; a second page would compete with it for the same searches. Improved the existing page instead.

**Reviewers:** security-keys no findings; transit-accuracy no critical or high (prose name order fixed); mobile-design flagged the wide station table (narrowed, not re-screenshotted because the local check failed) and a hydration warning seen against a stale dev server.

**Still open:** other guides (Kapolei, ʻEwa, Mililani, airport, UH) and guides.ts line 88 still use the old name order and "Āhua"; src/lib/commute-formatting.test.ts expects the old order. Rail table width needs a phone recheck.

## 2026-10-15 (Thu) — station names on the other guides, answer-first Kapolei guide

**Evidence** (Search Console, 28 days to Oct 15): 449 impressions (18 on Oct 8), 5 clicks, position 10.5. Gate: RUN (impressions up well over 25% and 20; many new queries). Pages: /guides/skyline-park-and-ride 200 impr, 5 clicks (2.5% CTR, position 7.0); /guides/skyline-rail-guide 90 (position 9.2, 0 clicks); /guides/honolulu-airport-without-driving 62 (position 22.4, queries are about driving to the terminals); late-night 19 (position 6.3); mililani 17; kapolei 14 (position 16.2); ʻEwa 12; UH 12. Queries are mostly Skyline parking and hours, plus airport pickup/drop-off. Index status: all pages seen in the report are indexed; no change to chase. The titles/snippets changed on Oct 14 are too new to judge; CTR is compared again about Nov 11 and nothing was changed on those pages' titles this run.

**Changed** (backlog 2: station names, answer-first)
- Station names now read English first, Hawaiian second, per docs/product/direction.md, on the Kapolei, ʻEwa, Mililani, airport, UH Mānoa, late-night and Skyline guides, the station list on /oahu-commute, and the descriptions in guides.ts. Short Hawaiian-only mentions were rewritten to the English name. Source stop names quoted from TheBus ("Lelepaua Airport Station") and street/gate names (Kualakaʻi Parkway, Hālawa Gate) were left alone. The park-and-ride guide still names its four lots by their Hawaiian station names in headings and table rows on purpose: it is the page earning clicks, so only the sentences that already carried English names were touched.
- Kapolei guide: the first two sentences now give the answer with the timetable figures already on the page (about 32 minutes to Lagoon Drive plus a bus, 55 to 60 minutes on board), and a four-row "Key takeaways" table was added (drive, Skyline plus A Line, CountryExpress C, park-and-ride). No new figures.
- Sitemap lastmod set to Oct 15 for the pages touched.

**Sources:** TheBus GTFS timetable valid Sept 28 to Dec 5, 2026 and the other sources recorded in each page's own comment; station table in docs/product/direction.md.

**Rejected / not done:** Rush-hour section (TomTom figures still unread at source). Pearl City and Pearl Harbor pages (no new demand evidence). Article/Organization structured data (item 7) left for the next run so each run stays at one or two items. No titles changed on the Oct 14 pages.

**Backlog status:** station names DONE on all guides except the lot names on the park-and-ride page (deliberate). Answer-first: Kapolei DONE; next ʻEwa, then Mililani, airport, UH. Item 7 next. Item 5 still blocked.

## 2026-10-19 (Mon) — structured-data date, backlog cleanup

**Evidence** (Search Console, 28 days to Oct 19): 668 impressions (449 on Oct 15), 6 clicks, position 11.7. Gate: RUN (impressions up 49% and 219; more new queries). /guides/skyline-park-and-ride 284 impr, 6 clicks (2.1% CTR, position 7.5). Airport guide 63 impr (position 22.6, driving-to-terminal queries); Kapolei 31 (position 14.9, up from 14); ʻEwa 14; /guides hub 16 (position 40.5). New queries are one-offs ("skyline parking" 8 impr at position 10.8, "skyline hours" 3 at 23, "kalihi transit center parking" 3). Nothing sits at position 5 to 20 with enough impressions to justify a title change, and the Oct 14 title/snippet changes plus the Oct 15 guide redesign are still inside the Nov 11 measurement window. Index status: 18 of 19 pages indexed; /disclaimer is still "Discovered - currently not indexed" (linked from every footer; nothing to do).

**Changed** (backlog item 7, narrowed)
- Every guide's schema.org WebPage said `dateModified: 2026-10-05`, though the guides changed on Oct 15. It now reads from one constant, `LAST_MODIFIED_ISO` (2026-10-15), next to the visible `LAST_UPDATED`. Bump both together when a guide's facts or content change.
- Not changed: the home page already carries WebSite, Organization and SoftwareApplication data (the app type Google recognises), so no second WebApplication block; FAQPage and BreadcrumbList already exist on guides. No FAQ/HowTo added.

**Backlog check:** answer-first (item 2) is delivered: the Oct 15 redesign gave the Kapolei, ʻEwa, Mililani, airport, UH Mānoa, late-night and comparison guides a "What to know" strip, and the Kapolei intro and takeaways already lead with the answer. Item 2 closed.

**Reviewers:** security-keys only (no UI, no transit facts changed).

**Rejected / not done:** rush-hour section (TomTom figures still unread at source); Pearl City and Pearl Harbor pages (no new demand); no titles or bodies changed.

**Backlog status:** 2 DONE, 7 DONE (narrowed), 5 blocked on TomTom source, 3 and 4 need demand, 6 DECISION. Next real step is the Nov 11 CTR read, factoring in the Oct 15 redesign.

## 2026-10-22 (Thu) — rush-hour section on /oahu-commute

**Evidence** (Search Console, 28 days to Oct 22): 828 impressions (668 on Oct 19), 6 clicks, position 11.4. Gate: RUN (new queries; impressions +24%, just under the 25% line). /guides/skyline-park-and-ride 331 impr, 6 clicks (1.8%, position 7.4). /guides/skyline-rail-guide 198 impr, 0 clicks, position 12.9 (was 9.2 on 90 impr; queries "skyline hours" 10 impr at 15.1, "rail hours" 5, "what time the light rail start running" 11, "what time the skytrain open" 12). Others: airport 64 (22.4), Mililani 47 (11.1), late-night 39 (6.8), Kapolei 38 (13.9), UH 28, ʻEwa 21, /guides hub 20 (43.1). Index: 18 of 19 indexed; /disclaimer still "Discovered - currently not indexed". Autocomplete from Oct 8 still shows "honolulu rush hour times".
- Rail guide position moved from 9.2 to 12.9 while impressions doubled. That fits more, broader queries, and the Oct 14 titles and Oct 15 redesign are inside the Nov 11 measurement window, so no titles or bodies were touched.

**Changed**
- New "How heavy is rush hour in Honolulu?" section on /oahu-commute (backlog item 5), answer first: rush hour adds about four to five minutes to a 10 km drive, and TomTom publishes no clock times. Figures read from tomtom.com/traffic-index/city/honolulu-hi/ in a rendered browser on Oct 22 (City view, which is the page's default): average 10 km trip 20 min 59 s; morning rush 25 min 6 s at 79.1% congestion; evening rush 26 min 19 s at 81.3%; 88 hours lost in rush hour, 1 hr 16 min more than 2024. The Metro view is lower (16 min 51 s morning, 18 min 38 s evening, 56 hours), and the section says so. No clock times and no promise about a rider's own route. Title, description and focus of /oahu-commute unchanged.
- Backlog correction: the earlier note blocking item 5 ("figures unreadable") is resolved by reading the rendered page. Note for next year: the same page also has a per-hour weekly grid that only shows values on hover; I did not use it.

**Reviewers:** transit-accuracy, mobile-design, security-keys (results below in the commit).

**Rejected / not done:** Pearl City and Pearl Harbor pages (no new demand); no hour-by-hour rush times (no citable source); no title changes before Nov 11.

**Backlog status:** 5 DONE (this run). 3, 4 need demand. 6 DECISION. Next real step is the Nov 11 CTR read, factoring in the Oct 15 redesign and this section.

## 2026-10-26 (Mon) — review only, no site changes

**Evidence** (Search Console, 28 days to Oct 26): 1,060 impressions (828 on Oct 22), 10 clicks (6), position 12.2. Gate: RUN (impressions +28% and +232). Clicks now come from four guides: /guides/skyline-park-and-ride 403 impr, 7 clicks (1.7%, position 7.6); ʻEwa 29 impr, 1 click (position 12.1); Mililani 69 impr, 1 click (10.2); UH Mānoa 35 impr, 1 click (8.3). Others: /guides/skyline-rail-guide 272 impr, 0 clicks, position 14.8 (9.2, then 12.9, in earlier reads; queries "skyline hours" 16 impr at 13.9, "rail hours" 10 at 9.1, "honolulu skyline hours" 7 at 51.9); airport 71 (23.6, driving-to-terminal queries); Kapolei 48 (12.2); late-night 44 (7.0); /guides hub 29 (48.7); /install 19 (18.1); /oahu-commute 7 (10.1), the rush-hour section is too new to show in queries. Index: 18 of 19 indexed; /disclaimer still "Discovered - currently not indexed". Docs/seo/ai-visibility.md is still empty, so no assistant-answer evidence.

**Changed:** nothing on the site. Docs only.

**Why nothing changed**
- The rail guide's position drifting from 9.2 to 14.8 while impressions quadrupled is what a page shows when Google tests it on broader queries. The Oct 14 title/snippet change and the Oct 15 redesign are both inside the Nov 11 measurement window, so changing the title now would make the read meaningless.
- No unblocked backlog item is left: 2, 5 and 7 are done; 3 and 4 have no demand in Search Console (nothing for Pearl City, ʻAiea or Pearl Harbor–Hickam); 6 is Josh's call.
- The airport guide's 71 impressions are for "car to hnl terminal 1/2", "hnl pickup", "hnl airport drop off" at positions 23 to 79. That is a driving-to-the-terminal intent, a different question from "get to the airport without driving", and chasing it would pull the page off its focus. Rejected again.
- Standing date checks are not due: marathon closures (November), TheBus feed expiry (after Dec 5).

**Backlog status:** unchanged. Next real step is the Nov 11 CTR/position read (factor in the Oct 15 redesign and the Oct 22 rush-hour section), plus the November marathon check.

## 2026-11-16 (Mon) — Nov 11 click-rate read, no site changes

Three weekly runs (Nov 2, Nov 9, Nov 16) were queued while the session was idle; this is one run, done as of Nov 16. The Nov 2 and Nov 9 runs did not happen.

**Evidence** (Search Console, 28 days to Nov 16): 2,000 impressions (1,060 on Oct 26), 18 clicks (10), position 10.8. About 70 to 110 impressions a day now. Pages: /guides/skyline-rail-guide 853 impr, 2 clicks (0.2%), position 12.2; /guides/skyline-park-and-ride 588 impr, 10 clicks (1.7%), position 7.7; Mililani 118 impr, 1 click; Kapolei 77 (1 click, position 7.9); ʻEwa 69 (1 click, position 7.3); UH Mānoa 74 (1 click); marathon guide 48 impr (position 8.5, rising before Dec 13); airport 46 (19.4); late-night 27 (1 click, 3.7%, position 6.6); /install 30 (1 click, 3.3%); /roadwork 18; /oahu-commute 12 impr at position 8.4. Index: 18 of 19; /disclaimer still "Discovered - currently not indexed".

**Nov 11 title/snippet read (changes of Oct 14, redesign of Oct 15)**
- Rail guide: 0 clicks from about 88 impressions before the change; 2 clicks from 853 now. The title and snippet change has not produced a measurable click-rate gain. The limit is position (10 to 12): the main query "skyline hours" has 108 impressions at position 10.0 and 1 click; "rail hours" 36 at 10.8; "skyline rail hours" 12 at 5.8. Question-style queries do well (position 1.0 for "how late does the rail run", 4.5 for "what time does the train open") but have 1 to 2 impressions each.
- Park-and-ride: 4 clicks from 157 impressions (2.5%) before; 10 from 588 (1.7%) now, at the same position (about 7.5). Late-night: 1 click from 27 at position 6.6 (3.7%).
- Verdict: there is no clean before/after at this volume (the page had almost no impressions before Oct 14), and the redesign landed one day later, so the two effects cannot be separated. Nothing to roll back. No title was changed this run: the evidence does not point to a better wording, and the gap is rank, which comes from the page and the site getting more established. Re-read in about four weeks.

**Standing date checks**
- Marathon closures: no official 2026 advisory found yet (web search shows only 2025 and earlier; the marathon's own site is blocked by this environment's network rules, so it could not be opened). In 2025 the advisory PDF was uploaded in November. The guide already says closures had not been published and points to the official site, so nothing to change; check again each Monday until it appears, then update the guide (and its "as of early October" wording).
- TheBus feed: valid to Dec 5. The weekly review reports the source file has not been refreshed (Jul 24), which is for NALU MAIN. After Dec 5: re-check guide facts, `LAST_UPDATED` and `LAST_MODIFIED_ISO`.

**Rejected / not done:** no title or body changes; no Pearl City or Pearl Harbor pages (no demand in Search Console); no hour-by-hour rush times; item 6 (drive-time sampling) is still Josh's call.

**Backlog status:** unchanged. Next: weekly marathon check; Dec 5 feed re-check; Nov-Dec CTR read.

## 2026-11-23 (Mon) — marathon guide gets the City's 2026 permit details

**Evidence** (Search Console, 28 days to Nov 23): 2,834 impressions (2,000 on Nov 16), 26 clicks (18), position 9.2 (10.8). Gate: RUN (impressions +42% and +834; clicks up). /guides/skyline-park-and-ride 698 impr, 14 clicks (2.0%, position 7.3). /guides/skyline-rail-guide 1,454 impr, 8 clicks (0.6%), position 9.6, up from 12.2 and 2 clicks last week; the position gain is what the Nov 16 note said was limiting it. Kapolei 93 impr, 2 clicks (2.2%); late-night 19, 1 click (5.3%); /install 31, 1 click (3.2%, position 6.3); marathon guide 49 impr at position 8.4 (0 clicks); Mililani and UH Mānoa 129 each at position 10; airport 79 (13.0); /roadwork 36 (7.8). Index: 18 of 19; /disclaimer still "Discovered - currently not indexed". No guide code changes since Nov 16.

**Changed** (marathon guide, the page with a hard date: race is Dec 13)
- The City and County of Honolulu's 2026 special events list (honolulu.gov/dts/2026-events/, a primary source reachable from this environment) has the marathon's entry: roads close about 2:30 AM and reopen about 4:00 PM on Dec 13, 15,000+ runners expected, H-1 closed at the Waiʻalae Avenue off-ramp to Aina Koa Avenue, Kalanianaʻole Highway closed (makai half for runners, mauka half contraflow) from Aina Koa Avenue to Kawaihae Street and fully closed from Kawaihae Street to Keahole Street. The entry's status is "submitted" (not approved) and its times are marked approximate; the guide says exactly that and labels it a preview until the marathon posts its own advisory.
- New section "What the City's permit shows for 2026", updated intro and two FAQ answers (FAQ text and page text match), source link and checked date. The page description now reflects the 2026 closures (154 characters); title unchanged. Sitemap lastmod bumped for the page. The 2025 section stays as the best detailed template until the 2026 advisory exists.
- The marathon's own advisory is still not found (web search shows only 2025 and earlier; honolulumarathon.org itself is blocked from this environment). Checked again each Monday; when it appears, replace the permit preview with its times and closures.

**Reviewers:** results in the commit message and final summary of this run.

**Rejected / not done:** no title changes on the Oct 14 pages (still no rank-independent signal); no new pages (no demand for Pearl City or Pearl Harbor); the Dec 12 "Kalākaua Merrie Mile" (Marathon Association, roads close 4:30 to 8:30 AM) appears on the same City list without a route, so it was not added.

**Backlog status:** unchanged. Next: marathon advisory each Monday until posted, then swap it in; Dec 5 TheBus feed re-check (MAIN is chasing the refresh); Nov-Dec CTR read.

## 2026-11-30 (Mon) — Dec 6 timetable compared, no site changes

**Evidence** (Search Console, 28 days to Nov 30): 3,637 impressions (2,834 on Nov 23), 26 clicks, position 8.8 (9.2). Gate: RUN (impressions +28% and +803; TheBus feed change). /guides/skyline-rail-guide 1,997 impr, 12 clicks (0.6%), position 8.7; /guides/skyline-park-and-ride 747 impr, 11 clicks (1.5%), position 6.8; Kapolei 126 impr, 2 clicks; UH Mānoa 161 and airport 146 impressions with no clicks (positions 9.6 and 12.3); Mililani 139 (9.3); /roadwork 70 (9.2); marathon guide 65 impr (position 7.7, 0 clicks, race Dec 13); /install 36 (1 click, 2.8%). Index: /disclaimer moved from "Discovered" to "URL is unknown to Google" (low value page, still linked from every footer; nothing to do). No guide code changes since Nov 23.

**TheBus Dec 6 schedule compared with the one in force until Dec 5** (read-only database queries, weekday service; the weekly review had not compared them)
- Skyline: unchanged. 220 trips per day type in both periods, identical first and last departures at East Kapolei and Kalihi Transit Center, so the hours and frequency in the Skyline hours, parking and late-night guides stay correct.
- A, U and W Lines: same weekday trip counts. Routes 2, 41, 44, 46, 47, 51, 91, 91A, 92, 94, 95, 99, 416, 461 and C: same counts.
- Changed weekday trip counts: E 82 to 78, 40 from 119 to 115, 42 from 91 to 96, 52 from 76 to 74, 13 from 134 to 133, 4 from 85 to 86, 6 from 90 to 91. Counts do not show whether quoted ride times or frequencies moved, so these are the routes to re-verify.
- Affected guides: ʻEwa (E, 42), Mililani (52), Kapolei and airport (40, 42), UH Mānoa (4, 6, 13), late-night (40, 42). The guides are correct for the old schedule through Dec 5 and say "October 2026"; editing them now would make them wrong for six days, so the re-check is set for Monday Dec 7, when the new schedule is live.

**Marathon:** the City's permit entry is unchanged ("submitted", roads close about 2:30 AM, reopen about 4:00 PM); web search still shows no 2026 advisory from the marathon itself (race Dec 13). The guide already says exactly this, so no edit. Recheck Dec 7 and Dec 11 if possible.

**Changed:** nothing on the site. Docs only.

**Rejected / not done:** no title or body changes; no new pages; no rewording of "October 2026" timetable labels until the new numbers are checked.

**Backlog status:** added a Dec 7 re-verification of the routes above. Next: Dec 7 re-check and marathon advisory.

## 2026-12-05 (Sat) — guide-to-app conversion (Josh asked: what are visitors tapping, what do they want, how do we get them to use Nalu)

**What the funnel shows** (funnel_counts, all history since Oct 7; counted once per phone per day, bots and the owner's device excluded)
- 118 guide landings (38 in the week of Nov 30, up from 16), 83 intro landings, 13 app landings. Only 11 trips tried on the whole site, 7 answers shown. From a guide: **one** trip tried (Nov 16), out of 118 guide landings. The "Check your trip" and "Try this trip" buttons are essentially never used.
- One landing came from ChatGPT (tag `openai`, Dec 2): AI answers have started to cite Nalu.

**What visitors are looking for** (Search Console, 28 days to Dec 5: 4,447 impressions, 41 clicks; the named queries cover only about 615 impressions, the rest are anonymised)
- Skyline hours and schedule, about 60% of named queries: "skyline hours" 177 impr (position 9.2, 0 clicks), "rail hours" 70, "skyline rail hours" 11, "what time does the skyline stop running".
- Parking, about 12%: "skyline parking" 27, "kalihi transit center parking" 7, "skyline park and ride" 6, "kapolei rail station parking" 5.
- Airport directions (31), "bus stop 4852" (10), station lookups (41), lane closures/roadwork (19).
- These are one-fact questions. The page answers them and the visitor leaves; nothing connects the fact to Nalu's real job.

**Why they don't tap:** the "Try this trip" panel on the parking and hours guides offers a fixed trip to Downtown Honolulu, which has nothing to do with why the visitor came. On the parking guide it is on the first screen and still gets no taps, so placement is not the main problem; relevance is.

**Changed**
- New one-tap panel (TripCheckPanel) replaces the Downtown-only panel on the two pages that get most of the traffic. Parking guide: "Is park-and-ride faster for your trip?" with a plain statement that Nalu cannot tell whether a lot has space, and that it compares driving all the way with driving to a station and riding Skyline. Hours guide: "Will Skyline get you there on time?" Visitors pick where they are headed (Downtown, Ala Moana, Waikīkī, UH Mānoa, airport, or somewhere else) and Nalu opens on that trip as Leave now.
- Each page has its own link tag (`guide-parking`, `guide-hours`) so the funnel can tell which page works. Tags record the phone's first channel only, so taps show as landed_app, trip_tried and answer_shown under that tag.
- tripHref gained optional `ref` and `when`; the old one-argument form is unchanged. Tests added.

**Measure** (re-read the funnel about Dec 19 and again Jan 2): trips tried and answers shown with tag `guide-parking` or `guide-hours`, against the baseline of 1 guide tap in 118 landings. Do not judge before about 100 more guide landings. If taps stay near zero, the next step is a live answer on the page itself (a real, current Kapolei-to-downtown result, which waits for planner speed) rather than more buttons.

**Reviewers:** security-keys clean; transit-accuracy confirmed both claims against the planner (it does compare drive-to-station plus Skyline with driving the whole way; it does not know whether a lot has space or count the time to park; Arrive By exists) and the parking copy now says so; mobile-design: one-line chips, shorter sentence. Found while checking: opening any destination link replaces a returning rider's saved Home and Work (pre-existing, in src/routes/index.tsx startTripToPlace; reported to NALU MAIN in the inbox, not changed here).

**Not done:** no changes to the other trip guides (their panel already names their destination); no new funnel step for button taps (needs a database migration; the link tags give the same signal); airport pickup and drop-off searches stay out of scope.

## 2026-12-07 (Mon) — weekly guide-to-app check, Dec 6 schedule re-check, ʻEwa guide fixed

**Evidence** (Search Console, 28 days to Dec 7): 4,862 impressions (4,447 on Dec 5), 44 clicks (41), position 8.9. Gate: RUN (standing weekly check, new schedule). Pages: /guides/skyline-rail-guide 2,742 impr, 16 clicks (0.6%), position 8.9; /guides/skyline-park-and-ride 875 impr, 18 clicks (2.1%), position 6.7; airport 219 impr, 1 click (0.5%, position 12.1); Mililani 177 (2 clicks); Kapolei 160 (3); marathon guide 90 impr, 2 clicks (2.2%, position 7.1, race is Sunday); /install 48 impr, 2 clicks (4.2%). Index: 18 of 19; /disclaimer still "unknown to Google".

**What visitors look for** (named queries, 684 of the 4,862 impressions; the rest are anonymised by Google): hours and schedule 406 (59%: "skyline hours" 190 at position 9.0, "rail hours" 73 at 7.7), parking 77 ("skyline parking" 30 at 8.6, "kalihi transit center parking" 9), airport directions 35 ("how to get to honolulu airport" 22 at 9.1), stations and stops 45 ("bus stop 4852" 12), roadwork and closures 23. Same shape as last week: one-fact questions, mostly about Skyline.

**Do they use the app** (funnel_counts)
- Guide landings: 59 in the 8 days Nov 30 to Dec 7, about 10 a day (2 to 5 a day in early November). One trip tried from a guide (tag `guide`, Dec 6, answer shown within 5 seconds); none yet under `guide-parking` or `guide-hours`. All time: 2 trips tried in about 177 guide landings (1.1%).
- The new one-tap panel went live on Dec 5 or 6 (the Dec 5 live check was too early), so only about 20 guide landings have seen it. Too early to judge; rule is about 100 landings and 14 days. Next read about Dec 19, then Jan 2. Live check at 390 px: both pages, all six links 48 to 50 px tall, no page errors, no sideways scroll.
- One landing from an AI assistant (tag `openai`, Dec 2).

**TheBus schedule that started Dec 6, checked against the guides** (read-only database queries, weekday; the old period's times are no longer in the database, so this is "do the guides match the new schedule", not before/after)
- Skyline hours and frequency: unchanged (Nov 30). Route 52 Mililani Transit Center to King + Alakea: 46 to 56 min, trips toward town about every 30 to 38 minutes, matches the guide. Route E ʻEwa Beach to downtown: 52 to 81 min (median 63), "about 1 hr to 1 hr 20 min" still fair; route 91 (unchanged) 56 to 79. Route 42 overnight claims hold (last trips start about 1:20 AM, first about 4 AM; Route 40 hourly after midnight; E first trip toward town 3:45 AM).
- Fixed in the ʻEwa guide: Route 42 to downtown was "1 hr 40 min to 2 hr 10 min", now "1 hr 35 min to 2 hr" (96 to 120 min on weekday mornings); Route 42 to Waipahu Transit Center was "about 35 to 60 minutes", now "about 25 to 55 minutes on weekday mornings, shorter later in the day" (26 to 53 at 6 to 9 AM, 16 to 53 all day); the Route 42 card now says weekday mornings; the "1 hr 5 min to 1 hr 20 min" low end for routes 91 and E (an older figure) is now "1 hr to 1 hr 20 min" (91 56 to 79, E 52 to 81 at 6 to 9 AM); "latest changes took effect on August 23" now "December 6, 2026"; its Last updated label and schema date are December 7. The UH Mānoa claims about routes 4, 6 and 13 have no numbers, so nothing to change; A and U Line ride times not re-measured (trip counts unchanged).

**Marathon:** still no official 2026 advisory found (web search; last year's local news coverage came the day before the race). The City's permit entry (submitted, roads close about 2:30 AM, reopen about 4:00 PM) and the 2025 pattern are on the guide, with the link to the official site. The next Monday run is the day after the race.

**Decision:** change nothing else this week. The guide-to-app experiment needs more landings; titles stay put (Oct 14 changes still not separable from the redesign).

**Live check note:** the first load of the parking guide right after the ʻEwa deploy showed React error #520 and an aborted download of the new panel's script chunk. 20 fresh loads of the parking and hours guides afterwards: 0 page errors, 0 aborted assets. Treat it as the short window after a deploy when old HTML can meet new script files; if it ever shows up outside a deploy, look at the TripCheckPanel chunk first.

**Rejected / not done:** no new pages; no extra check before race day (a one-off mid-week check would cost an extra run; mention in the summary).

## 2026-12-14 (Mon): weekly guide-to-app check, marathon wrap-up

**Evidence**
- Search Console, 28 days to Dec 14: 5,988 impressions, 56 clicks, position 9.2 (Dec 7: 4,862 and 44). Skyline hours guide 3,287 impressions, 21 clicks; parking guide 951 impressions, 19 clicks (position 6.6, CTR 2.0%); marathon 314 and 5; airport 278 and 1; UH Manoa 232 and 1; roadwork 269 and 0.
- Intent: "skyline hours" 205 impressions (position 8.9, 0 clicks), "rail hours" 90, airport directions 28, "skyline parking" 27. Still mostly one-fact questions.
- Funnel since Dec 5: 131 guide landings (36 on Dec 12, the marathon eve), 5 phones landed in the app from the hours-guide panel (tag guide-hours), 1 trip tried and 1 answer shown from it; no taps tagged guide-parking. About 4 in 100 hours-guide landings tapped through, 1 in 100 tried a trip. Too young to judge (target 3 trips tried per 100); the main sessions also put a commute picker and a Skyline "running now" card on both guides on Dec 13-14, so later numbers mix three prompts. Next read Dec 21 and Jan 4.
- Marathon: race held Dec 13. Local news (Hawaii News Now, Dec 11) reported a modified route, but the marathon's own advisory page was not readable here. The marathon FAQ lists 2027 weekend as Dec 11 and 12, 2027.

**Changed**
- Marathon guide: intro and first FAQ now say the 2026 race has happened and name the 2027 weekend; "Last updated" December 2026, dateModified and sitemap lastmod 2026-12-14. No other text changed. Tests 1,116 pass, typecheck and build pass.

**Not done:** no new guide prompts (too early to judge the current ones); permit-preview section kept as the record of what the City listed.

## 2026-12-21 (Mon): weekly guide-to-app check, no changes

**Evidence**
- Search Console, 28 days to Dec 21: 5,935 impressions, 56 clicks, position 9.7 (Dec 14: 5,988, 56, 9.2). Flat. Daily impressions held at about 150 to 240; the top guides sit at positions 6.7 (parking, 23 clicks) and 9.4 (hours, 16 clicks, 3,125 impressions; it was 8.9 a week ago).
- Intent unchanged: "skyline hours" 158 impressions at position 9.3, "rail hours" 83, "skyline parking" 26, airport directions 25, "mililani transit center" 23, "kapolei rail station parking" 21 (1 click), "oahu lane closures" 20. New: "nalu app" 24 impressions, all on /install at position 12.4. /how-nalu-works is indexed but gets 1 impression (position 81).
- Funnel Dec 14 to Dec 21: 31 guide landings (9, 7, 4, 2, 4, 3, 1, 1 by day; holiday dip, and the Dec 12 marathon spike has passed), 0 phones came into the app from a guide prompt, 1 trip tried (from the home page). Since Dec 5: 161 guide landings, 6 phones into the app from guide prompts, 3 trips tried (about 2 per 100; target 3 per 100).
- Live check: the rail guide, parking guide, marathon guide and /how-nalu-works all return 200 with the right titles.

**Decision:** no change. Only about 30 visitors have seen the guides since the Dec 15 build (picker, share button, trust block), so nothing can be judged yet, and the holidays are slowing the pace. Next read Jan 4 and again around Jan 18, once about 100 landings have passed. If it is still near 2 per 100 after that, next in order: match prompts on the airport guide, then a live answer on the page.

**Watch:** the hours guide drifted from position 8.9 to 9.4 since the Dec 13 and 15 page additions. One week is not enough to call it a cause; recheck Jan 4 and look at page weight if it keeps sliding.

**Not done:** no page edits, no reviewers or build needed (log and passdown only).

## 2026-12-28 (Mon): weekly checks, three small fixes

**Evidence**
- Search Console, 28 days to Dec 28: 6,110 impressions, 53 clicks, position 9.7 (Dec 21: 5,935, 56, 9.7). Flat. Parking guide 977 impr, 21 clicks, position 6.5; hours guide 3,255, 12, 9.6 (was 9.4; clicks down from 16); marathon 282, 5.
- Index: /traffic "unknown to Google" (shipped Dec 27, in the sitemap; sitemap last downloaded Dec 27 09:51 UTC, listing 20 URLs of 21). /disclaimer "discovered, not indexed". All other sitemap URLs indexed.
- Weekly line: came back 1 of 23 new phones (4%); trips tried 4, answers shown 7 from 55 landings (7%); guide landings 41, guide-link trips 1. Too few landings to judge. Traffic page: no visits counted yet.
- Guide-to-app: 41 guide landings; picker on the guides: 1 trip tried (picker-guide-hours), 4 answers shown (hours and parking, including inline). No home-sample taps seen; home:trip_tried 1, picker-home 2.
- Guide landing sources: direct 25, Google 6, Bing 5, site 3, ChatGPT 1, DuckDuckGo 1.
- Mentions: none found (two web searches; Reddit returned no threads). Referrers as above; no facebook or reddit tags.

**Changed**
- "Traffic now" link in the footer of every guide (helps riders and helps Google find /traffic).
- Marathon guide search description and card summary now past tense with the 2027 weekend; llms.txt line and sitemap lastmod to match.
- scripts/weekly-line.mts now counts picker-guide-* tags as guide-link trips (it had reported 0 while there was 1).

**Freshness:** health check timetable valid to 2027-03-06; marathon text fixed. Not done: the five non-Skyline trip guides still say "Facts checked: October 2026" (checked against the feed that ended Dec 5; only some route figures re-verified Dec 7). Next run: re-check them against the current feed, one or two guides at a time.

**Next:** Jan 4: /traffic index status, guide-to-app read, hours-guide position and clicks.

### Dec 28 HST — measurement correction (main lead, not a fresh SEO read)
- Earlier numbers above are pre-correction event aggregates. First seven days after deployment mix definitions; later weekly-line separates full app trips, guide inline checks, traffic daily entries and in-app navigation taps. The return cohort remains separate. No new analytics/Search Console values verified (read-only credentials unavailable here). Review Jan 4 and Jan 18, and defer guide-flow redesign until ~100 corrected guide entries.
