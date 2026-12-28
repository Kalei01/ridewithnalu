# Scheduled checks to set up again

The Claude schedules stop when the subscription ends. Nothing replaces them by itself: create these in ChatGPT (or whatever runs scheduled work) and switch the Claude ones off so two agents never push at once. Times are Hawaiʻi (HST).

Full steps are in the repo runbooks; `docs/agents/run-gates.md` says when to skip a run.

| Check | When | Runbook |
|---|---|---|
| Daily Watchman + Triage | Mon, Wed, Fri 6:13 AM | `docs/agents/routines/watchman.md` |
| SEO check | Mon 5:58 AM | `docs/agents/routines/seo.md` + `.claude/agents/nalu-seo.md` |
| Weekly review | Sun 9:47 AM | `docs/agents/routines/weekly-review.md` + `.claude/agents/nalu-lead.md` |
| AI visibility reminder (for Josh) | 1st of month | `docs/seo/ai-visibility.md` |
| Premium design review | paused since October (cost) | `.claude/agents/nalu-premium-experience.md` |

Where the runbooks name Claude-only things (Agent tool, specialist agents, `/opt/...` paths, `HTTPS_PROXY`), use your own equivalents. The specialist files are just instructions: follow them yourself or give them to a second run as a reviewer.

## Prompts to paste into each scheduled task

**Watchman**
> Nalu Daily Watchman + Triage. In the repo Kalei01/ridewithnalu, pull the `cloudflare` branch and follow docs/agents/routines/watchman.md exactly, including its gate in docs/agents/run-gates.md. Plain English; never invent numbers; never print secrets. If you cannot run a step, say which. Tell Josh only if riders are affected and it isn't fixed, he must decide, or the run failed.

**SEO check**
> Nalu SEO check. Pull `cloudflare` in Kalei01/ridewithnalu and follow docs/agents/routines/seo.md, using .claude/agents/nalu-seo.md and docs/seo/backlog.md. Organic only: no outreach, listings or posting. Report real Search Console numbers; get a second review before pushing page changes.

**Weekly review**
> Nalu weekly review. Pull `cloudflare` in Kalei01/ridewithnalu, follow docs/agents/routines/weekly-review.md and the "Weekly review" section of .claude/agents/nalu-lead.md. Fix only what passes the Safety Gate, write docs/reviews/<date>.md, push, and give Josh a short summary with any decisions he needs to make.

## What the checks must remember
- Every run: read `docs/passdown/main.md` and that check's passdown first; update "Last run" before finishing; add news for the lead at the top of `docs/passdown/inbox.md`.
- **Due soon:** Wed Dec 30: did the City announce later Skyline hours for New Year's Eve? Jan 1: look at the TomTom dashboard. Jan 3: monthly slice of the weekly review. Jan 4 and ~18: is `/traffic` indexed, and did the new home page change search clicks for `/`? Jan 15: decide on the security header (CSP) still in report-only mode. Before Mar 6, 2027: new TheBus timetable.
- Every live test counts against the free TomTom and Mapbox allowances. Test sparingly.
