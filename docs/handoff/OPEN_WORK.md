# Open work, known flaws, ideas (Dec 28, 2026)

## Waiting on Josh
- **Split traffic card** (Freeways / Other roads): built as a preview at `ridenalu.com/?split=1` (`src/lib/split-preview.ts`, `TrafficBanner.tsx`). Not reviewed. If he says yes: get a phone review, make it the only layout, delete the flag.
- **About page with his first name**: the biggest trust gap; not started.
- KSSK 92.3 radio: possible with iHeart's official embed player (load only on tap). Asked about, not decided. Re-read its terms before Nalu ever charges.
- Supabase Pro ($25/month, gives backups): deferred for budget.

## Known flaws and gaps
- Many police reports cannot be placed on the map (freeway exits missing: Airport, Waikele, Nimitz, Kalihi, H-2, Moanalua Freeway; streets with no cross street). The page says how many are missing.
- A one-finger swipe on the Browse map pans it instead of scrolling the page; zoom buttons are small (30 px). Josh was asked, no answer.
- The drive screen still calls a police "Hazardous Driver" report a "Road hazard" (`classify` in `src/lib/drive/hpd-incidents.ts`).
- The police-address lookup fix (Dec 27) also switched on street-level police alerts in navigation that had never run live. Watch for wrong alerts and watch TomTom geocoding usage.
- Anonymous visitors can use up the TomTom caps (needs a Cloudflare rate rule or shared counter).
- The health endpoint can echo raw error text; the privacy page omits the `device_sources` record; HSTS is missing on static files; CSP is report-only.
- The leave-alert cron secret has never been verified as matching (since Oct 14). Only 3 phones have notifications on.
- Sign-in with Google (Google Identity Services) not tested on a real phone.
- `/welcome` still shows the old introduction; `H1ConditionsCard` is no longer rendered; an older "new Browse" preview (`browse-preview.tsx`) was never switched on.
- Most of the Dec 27–28 work was checked only in a simulated phone, not a real one.

## Ideas offered to Josh, not approved
1. Shorter road names on the banner ("St", "Blvd").
2. Count taps on the banner rows, to see whether riders use them.
3. Alert for an accident on the saved commute, before leaving (bigger build; the best reason to come back).
4. Morning: accidents toward town first; afternoon: away from town.
5. Later: rider-submitted reports (needs moderation; ask first).

## Parked
Bay Area version (`docs/cities/`), planner speed migration 0065, index.tsx split, trust pages (`docs/seo/backlog.md`), startup credits drafts (`docs/business/startup-credits/`).

## Recent history (Dec 27–28)
Weekly numbers check → `/traffic` page → traffic banner and map on Browse → police-lookup bug fixed → H-1 points added → home page became the app (old welcome intro and its two-tap picker removed from `/`) → refined banner live. Full notes: `docs/passdown/inbox.md`.
