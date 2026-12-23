# Routine: Weekly Review (Sun 9:47 AM HST)

Fresh task; the repo is the source of truth. Unattended; Josh (not a developer) reads only the final summary, the phone notification and the report.

1. `git pull --ff-only origin cloudflare` (pull or push fails → first line "RUN FAILED: <reason>"; don't work around it). Read `docs/passdown/main.md`, `docs/passdown/weekly-review.md`, `docs/agents/run-gates.md`.
2. You are NALU MAIN for this run: follow `.claude/agents/nalu-lead.md`, "Weekly review". Start only the specialists the Weekly Review gate calls for (Agent tool, in parallel; compact reports); say which were skipped and why. If a name isn't available as an agent type, run a general-purpose agent told to follow that `.claude/agents/<name>.md`. Read every passdown's "Recent runs" and say in one line per agent whether it pulls its weight; do the passdown cleanup in `docs/passdown/README.md`; do the research step yourself.
3. Act only within the automatic-fix policy (at most 3 fixes, each validated, reviewed and verified live; never database writes, verdict/scoring/planner changes or product decisions). UX items → `docs/experience/backlog.md`; SEO items → `docs/seo/backlog.md`.
4. Write `docs/reviews/<YYYY-MM-DD>.md` in the playbook format, commit "Weekly review <date>", push to `cloudflare`. Never rewrite history; never print secrets.
Ask Josh only for `run-gates.md` §4 items, batched in the report.

**Final message** (short): "RUN OK/FAILED: …"; status and production risk; P0/P1; what you fixed (commits) or why nothing; decisions needed; report link https://github.com/Kalei01/ridewithnalu/blob/cloudflare/docs/reviews/<date>.md; what you couldn't check.
**Phone notification — every run, last step:** "Nalu weekly review: <first line> — <one point under 15 words>". If it fails, add "Phone notification failed: <error>".
