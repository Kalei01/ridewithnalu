import { honoluluSeconds } from "@/lib/commute-formatting";
import { plannerClient } from "@/lib/transit-plan.server";
import { sharedAnswer } from "@/lib/home/shared-cache.server";
import {
  SKYLINE_CENTRAL_STOP,
  SKYLINE_NOW_REFRESH_MS,
  UPCOMING_PER_DIRECTION,
  composeSkylineNow,
  type SkylineNowData,
} from "./skyline-now";

type Row = {
  departure_seconds: number | null;
  direction_id: number | null;
  direction_terminus: string | null;
};

/** One timetable reading: today's remaining departures and the day's first, from the GTFS tables. No traffic provider. */
export async function buildSkylineNow(now: Date = new Date()): Promise<SkylineNowData | null> {
  const nowSeconds = honoluluSeconds(now);
  const client = plannerClient();
  const [later, first, expiry] = await Promise.all([
    client.rpc("rail_departures", {
      p_home_stop: SKYLINE_CENTRAL_STOP,
      p_after_seconds: nowSeconds,
      p_limit: UPCOMING_PER_DIRECTION,
    }),
    client.rpc("rail_departures", {
      p_home_stop: SKYLINE_CENTRAL_STOP,
      p_after_seconds: 0,
      p_limit: 1,
    }),
    client.rpc("gtfs_data_expiry"),
  ]);
  if (later.error || first.error || !Array.isArray(later.data) || !Array.isArray(first.data))
    return null;
  // Same rule as the live sample: an expired or unreadable timetable is never vouched for.
  const daysRemaining = Number((expiry.data ?? [])[0]?.days_remaining);
  if (expiry.error || !Number.isFinite(daysRemaining) || daysRemaining < 0) return null;
  return composeSkylineNow({
    nowMs: now.getTime(),
    nowSeconds,
    later: later.data as Row[],
    dayFirst: first.data as Row[],
  });
}

/** Shared by everyone for up to two minutes (one database read each), run only when someone asks. */
export async function skylineNow(): Promise<SkylineNowData | null> {
  const entry = await sharedAnswer("skyline-now-v1", SKYLINE_NOW_REFRESH_MS, () =>
    buildSkylineNow().catch(() => null),
  );
  return entry?.value ?? null;
}
