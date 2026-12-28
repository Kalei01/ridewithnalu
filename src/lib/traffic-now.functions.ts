import { createServerFn } from "@tanstack/react-start";
import { rateLimit } from "./rate-limit.server";
import { isDriverReport, localSpelling, type TrafficNow } from "./traffic-view";

const limit = rateLimit("traffic-now", 120);

/** The feed must hold something this recent before the page treats it as current. */
const CURRENT_WITHIN_MS = 2 * 3600_000;
const SHOWN_WITHIN_MS = 3 * 3600_000;
/** The city updates the feed about every 5 minutes; reading each minute picks it up quickly. */
const CACHE_MS = 60_000;
/** After a failed read the city is left alone briefly. */
const RETRY_MS = 30_000;
/** If a read fails, the last good one is still shown (with its own time) for this long. */
const LAST_GOOD_MS = 15 * 60_000;
/** New address lookups allowed in one request. Answers are cached for days. */
const NEW_LOOKUPS = 10;

let lastGood: { rows: unknown[]; atMs: number } | null = null;
let failedAt = 0;

/** One shared police-feed read per server for a minute. */
export const getTrafficNow = createServerFn({ method: "GET" })
  .middleware([limit])
  .handler(async (): Promise<TrafficNow> => {
    const { fetchHpdRows, newestHpdRow } = await import("./drive/hpd-incidents");
    const { areaCentroid, defaultGeoDeps } = await import("./drive/hpd-geolocate");
    const { sharedIncidents } = await import("./drive/tomtom-guard");
    const { trafficReports } = await import("./traffic-now");
    const { trafficSpot } = await import("./traffic-spots");
    const now = Date.now();
    const fresh =
      now - failedAt < RETRY_MS
        ? null
        : await sharedIncidents<{ rows: unknown[]; atMs: number }>(
            "hpd-traffic-page",
            CACHE_MS,
            async () => {
              const result = await fetchHpdRows(fetch, now);
              if (!result.rows) failedAt = now;
              return result.rows ? { rows: result.rows, atMs: now } : null;
            },
            now,
          ).catch(() => null);
    if (fresh) lastGood = fresh;
    const feed = fresh ?? (lastGood && now - lastGood.atMs <= LAST_GOOD_MS ? lastGood : null);
    const newestMs = feed ? newestHpdRow(feed.rows) : null;
    const base = { nowMs: now, newestMs };
    if (!feed || newestMs === null || now - newestMs > CURRENT_WITHIN_MS)
      return { ...base, checked: false, checkedAtMs: now, stale: false, reports: [] };

    // Road reports get a spot. Driver reports and complaints are never placed: some are about a
    // home. No Mapbox fallback here, so a public page can't run up a second provider's bill.
    const deps = { ...defaultGeoDeps(now), mapboxToken: "" };
    const budget = { left: NEW_LOOKUPS };
    const reports = await Promise.all(
      trafficReports(feed.rows, now, SHOWN_WITHIN_MS).map(async (input) => {
        const spot = isDriverReport(input)
          ? undefined
          : await trafficSpot(input, deps, budget).catch(() => undefined);
        const { address: _address, location: _location, ...rest } = input;
        const report = {
          ...rest,
          place: localSpelling(rest.place),
          area: rest.area ? localSpelling(rest.area) : null,
        };
        const zone = areaCentroid(input.area);
        return { ...report, ...(spot ? { spot } : {}), ...(zone ? { zone } : {}) };
      }),
    );
    return { ...base, checked: true, checkedAtMs: feed.atMs, stale: !fresh, reports };
  });
