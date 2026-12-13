import { honoluluDateKey, honoluluSeconds } from "@/lib/commute-formatting";
import { plannerClient } from "@/lib/transit-plan.server";
import { readShared, sharedAnswer, writeShared } from "@/lib/home/shared-cache.server";
import {
  SKYLINE_NOW_MISS_MS,
  composeSkylineDay,
  readingFrom,
  type SkylineDay,
  type SkylineNowData,
  type StopTimeRow,
} from "./skyline-now";

const MISS_KEY = "skyline-now-miss-v1";
/** PostgREST returns at most this many rows a request; a result this long may have been cut off. */
const ROW_CAP = 1000;
/** 50 trips × 13 stops stays under the cap with room to spare. */
const TRIP_CHUNK = 50;
const MAX_TRIP_PAGES = 5;
const DAY_SECONDS = 86400;
/** The day's timetable is kept until a little after 3 AM Honolulu time the next day. */
const KEEP_UNTIL_HOUR = 3;
const KEEP_MARGIN_S = 10 * 60;

/** Which services run on a date (the RPC is not in the generated types). */
async function serviceIds(date: string) {
  return (await plannerClient().rpc(
    "active_service_ids_on" as never,
    { p_date: date } as never,
  )) as { data: Array<{ service_id: string }> | null; error: unknown };
}

export const previousDay = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d! - 1)).toISOString().slice(0, 10);
};

/** How long a day's timetable stays good: until just after the next 3 AM in Honolulu. */
export function dayKeepMs(nowSeconds: number): number {
  const untilThree = (KEEP_UNTIL_HOUR * 3600 - nowSeconds + DAY_SECONDS) % DAY_SECONDS;
  return ((untilThree === 0 ? DAY_SECONDS : untilThree) + KEEP_MARGIN_S) * 1000;
}

/**
 * Reads the GTFS tables for one service date: today's service and yesterday's (trips running past
 * midnight). Null whenever a read fails, a result may have hit the row cap, or the timetable is
 * expired. No traffic provider.
 */
export async function buildSkylineDay(now: Date = new Date()): Promise<SkylineDay | null> {
  const today = honoluluDateKey(now);
  const client = plannerClient();
  const [routes, todayIds, yesterdayIds, expiry] = await Promise.all([
    client.from("routes").select("route_id").eq("route_type", 1),
    serviceIds(today),
    serviceIds(previousDay(today)),
    client.rpc("gtfs_data_expiry"),
  ]);
  if (routes.error || todayIds.error || yesterdayIds.error) return null;
  // Same rule as the live sample: an expired or unreadable timetable is never vouched for.
  const daysRemaining = Number((expiry.data ?? [])[0]?.days_remaining);
  if (expiry.error || !Number.isFinite(daysRemaining) || daysRemaining < 0) return null;
  const routeIds = (routes.data ?? []).map((r) => r.route_id);
  if (routeIds.length === 0) return null;
  const todaySet = new Set((todayIds.data ?? []).map((r) => r.service_id));
  const yesterdaySet = new Set((yesterdayIds.data ?? []).map((r) => r.service_id));
  const services = [...new Set([...todaySet, ...yesterdaySet])];
  if (services.length === 0) return null;

  // Every Skyline trip on those services, page by page so a late trip is never cut off.
  const tripRows: Array<{ trip_id: string; service_id: string | null }> = [];
  for (let page = 0; ; page += 1) {
    if (page >= MAX_TRIP_PAGES) return null;
    const read = await client
      .from("trips")
      .select("trip_id,service_id")
      .in("route_id", routeIds)
      .in("service_id", services)
      .order("trip_id")
      .range(page * ROW_CAP, page * ROW_CAP + ROW_CAP - 1);
    if (read.error) return null;
    tripRows.push(...(read.data ?? []));
    if ((read.data ?? []).length < ROW_CAP) break;
  }
  const frames: Record<string, number[]> = {};
  let serviceToday = false;
  for (const trip of tripRows) {
    if (!trip.service_id) continue;
    const list = (frames[trip.trip_id] ??= []);
    if (todaySet.has(trip.service_id)) {
      list.push(0);
      serviceToday = true;
    }
    if (yesterdaySet.has(trip.service_id)) list.push(-DAY_SECONDS);
  }
  const tripIds = Object.keys(frames);
  const reads = await Promise.all(
    Array.from({ length: Math.ceil(tripIds.length / TRIP_CHUNK) }, (_, i) =>
      client
        .from("stop_times")
        .select("trip_id,stop_id,stop_sequence,arrival_time,departure_time")
        .in("trip_id", tripIds.slice(i * TRIP_CHUNK, (i + 1) * TRIP_CHUNK)),
    ),
  );
  // A batch as long as the cap may have lost rows: unavailable beats a silently short trip.
  if (reads.some((read) => read.error || (read.data ?? []).length >= ROW_CAP)) return null;
  const rows = reads.flatMap((read) => (read.data ?? []) as StopTimeRow[]);
  if (rows.length === 0) return null;
  return composeSkylineDay({ serviceToday, frames, rows });
}

type Deps = { now?: () => Date; build?: (now: Date) => Promise<SkylineDay | null> };

/** Today's stretches from the shared day cache, for other readers (null when unreadable). */
export async function skylineTodayWindows(now: Date = new Date()) {
  return (await skylineNow({ now: () => now }).catch(() => null))?.windows ?? null;
}

/**
 * The shared answer. The day's timetable is read once per service date (kept until just after
 * 3 AM the next day, a failed read not repeated for 30 seconds); each request then works out
 * running / not yet / ended and the next trains from it and the clock, with no database call.
 */
export async function skylineNow(deps: Deps = {}): Promise<SkylineNowData | null> {
  const now = deps.now?.() ?? new Date();
  const nowSeconds = honoluluSeconds(now);
  const build = deps.build ?? buildSkylineDay;
  const tomorrowAt = new Date(now.getTime() + DAY_SECONDS * 1000);
  const [entry, tomorrow] = await Promise.all([
    sharedAnswer(`skyline-day-v1:${honoluluDateKey(now)}`, dayKeepMs(nowSeconds), async () => {
      if (await readShared<boolean>(MISS_KEY, SKYLINE_NOW_MISS_MS)) return null;
      const day = await build(now).catch(() => null);
      if (!day) await writeShared(MISS_KEY, true, Math.ceil(SKYLINE_NOW_MISS_MS / 1000));
      return day;
    }),
    // Tomorrow's calendar (holiday timetables); a miss here only means "tomorrow unknown".
    sharedAnswer(`skyline-day-v1:${honoluluDateKey(tomorrowAt)}`, dayKeepMs(nowSeconds) + DAY_SECONDS * 1000, () =>
      build(tomorrowAt).catch(() => null),
    ).catch(() => null),
  ]);
  if (!entry?.value) return null;
  return {
    ...readingFrom(entry.value, now.getTime(), nowSeconds),
    tomorrow: tomorrow?.value ? tomorrow.value.windows : null,
  };
}
