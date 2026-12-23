# Routine: SEO Discovery (Mon 5:58 AM HST)

Fresh task; the repo is the source of truth. Unattended; Josh reads only the final message and any notification. Keep usage lean.

1. `git pull --ff-only origin cloudflare` (pull or final push fails → "RUN FAILED: <reason>"). Read `CLAUDE.md`, `docs/passdown/main.md`, `docs/passdown/seo.md`, `docs/agents/run-gates.md`.
2. Gate first (SEO Discovery gate + cadence; only `bun scripts/gsc-report.mts` and file checks). The standing Monday items in `docs/seo/backlog.md` and `.claude/agents/nalu-seo.md` (guide-to-app check, weekly line, freshness sweep, mentions scan) count as actionable. If SKIP: update "Last run"/"Recent runs" in `seo.md`, commit, push, final message "SKIPPED: <reason>".
3. If RUN: follow `.claude/agents/nalu-seo.md` (invoke the `nalu-seo` agent if available). Run its reviewers (mobile-design, transit-accuracy, security-keys) from this top-level session before any push. Backlog `docs/seo/backlog.md`, history `docs/seo/search-review-log.md`, mentions `docs/seo/mentions-log.md`.
4. Record the log entry, `seo.md`, and `main.md` if others need to know. Commit and push.
5. Final message: "RUN OK: …" or "RUN FAILED: …", then a short summary.
Phone notification only if something broke for riders or search (pages dropped from Google) and isn't fixed, or only Josh can decide: "Nalu search agent: <point under 15 words>".
