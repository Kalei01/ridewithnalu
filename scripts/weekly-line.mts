/**
 * The weekly "came back" and "trips tried" line (Josh, Dec 15, 2026). Read-only:
 * one call to funnel_stats() through the Supabase read-only endpoint. Prints one
 * line with the last 7 days; no per-person data exists, so none is printed.
 *
 *   bun scripts/weekly-line.mts
 *
 * Needs SUPABASE_ACCESS_TOKEN. Never prints secret values.
 */
import { summarizeFunnel } from "../src/lib/funnel-report";

const REF = "nsoameosqsnumjivkmyv";
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) {
  console.log("Weekly line: SUPABASE_ACCESS_TOKEN not set; see the Dev panel.");
  process.exit(0);
}
const res = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query/read-only`, {
  method: "POST",
  headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
  body: JSON.stringify({ query: "select funnel_stats() as f" }),
});
if (!res.ok) {
  console.log(`Weekly line: query refused (HTTP ${res.status}).`);
  process.exit(0);
}
const f = ((await res.json()) as { f: Record<string, any> }[])[0]?.f ?? {};
const totals = summarizeFunnel(f);
const cohort = Number(f.new_phones_cohort ?? 0);
const back = Number(f.came_back_within_7_days ?? 0);
const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "n/a");
console.log(
  `Weekly line (last 7 days): came back ${back} of ${cohort} new phones (${pct(back, cohort)}, ` +
    `phones first seen 8–14 days ago that opened Nalu again within 7 days); ` +
    `${totals.entryLandings} first daily entry landing events (not unique visitors), ` +
    `full-app trip attempts ${totals.appTrips}, answers ${totals.appAnswers}; ` +
    `inline picker attempts ${totals.inlineTrips}, answers ${totals.inlineAnswers}; ` +
    `non-traffic guide landings ${totals.guideLandings}, guide-link app trips ${totals.guideAppTrips}. ` +
    `Counts are aggregate events, not a matched conversion cohort.`,
);

// The traffic page: visits by where they came from, map opens and taps into the planner.
const byRef = Object.entries((f.steps_week_by_ref ?? {}) as Record<string, number>).filter(([k]) =>
  k.startsWith("traffic-"),
);
console.log(
  `Traffic page (last 7 days, separate entry and navigation events): ${totals.trafficEntries} first daily entries, ${totals.trafficTaps} app-link taps, ${totals.trafficInApp} in-app page visits; ${
    byRef.map(([k, v]) => `${k} ${v}`).join(", ") || "no visits counted yet"
  }.`,
);
