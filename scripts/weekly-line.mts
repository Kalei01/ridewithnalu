/**
 * The weekly "came back" and "trips tried" line (Josh, Dec 15, 2026). Read-only:
 * one call to funnel_stats() through the Supabase read-only endpoint. Prints one
 * line with the last 7 days; no per-person data exists, so none is printed.
 *
 *   bun scripts/weekly-line.mts
 *
 * Needs SUPABASE_ACCESS_TOKEN. Never prints secret values.
 */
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
const s: Record<string, number> = f.steps_week ?? {};
const n = (k: string) => Number(s[k] ?? 0);
const cohort = Number(f.new_phones_cohort ?? 0);
const back = Number(f.came_back_within_7_days ?? 0);
const landings = n("landed_intro") + n("landed_guide") + n("landed_app");
const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "n/a");
console.log(
  `Weekly line (last 7 days): came back ${back} of ${cohort} new phones (${pct(back, cohort)}, ` +
    `phones first seen 8–14 days ago that opened Nalu again within 7 days); ` +
    `trips tried ${n("trip_tried")}, answers shown ${n("answer_shown")} ` +
    `from ${landings} landings (${pct(n("trip_tried"), landings)}); ` +
    `guide landings ${n("landed_guide")}, guide-link trips ${Object.entries(f.steps_week_by_ref ?? {})
      .filter(([k]) => /^(picker-)?guide/.test(k) && k.endsWith(":trip_tried"))
      .reduce((a, [, v]) => a + Number(v), 0)}.`,
);

// The traffic page: visits by where they came from, map opens and taps into the planner.
const byRef = Object.entries((f.steps_week_by_ref ?? {}) as Record<string, number>).filter(
  ([k]) => k.startsWith("traffic-"),
);
console.log(
  `Traffic page (last 7 days, once per phone per day): ${
    byRef.map(([k, v]) => `${k} ${v}`).join(", ") || "no visits counted yet"
  }.`,
);
