import { honoluluDateKey, honoluluSeconds } from "@/lib/commute-formatting";
import { plannerClient } from "@/lib/transit-plan.server";
import { readShared, sharedAnswer, writeShared } from "@/lib/home/shared-cache.server";
import {
  KALIHI_END,
  KAPOLEI_END,
  SKYLINE_CENTRAL_STOP,
  SKYLINE_NOW_MISS_MS,
  SKYLINE_NOW_REFRESH_MS,
  composeSkylineNow,
  type SkylineNowData,
  type StopTimeRow,
} from "./skyline-now";

const MISS_KEY = "skyline-now-miss-v1";
const CHUNK = 100;

/** Which services run on a date (the RPC is not in the generated types). */
async function serviceIds(date: string) {
  const reply = (await plannerClient().rpc(
    "active_service_ids_on" as never,
    { p_date: date } as never,
  )) as {
    data: Array<{ service_id: string }> | null;
    error: unknown;
  };
  return reply;
}

const previousDay = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d! - 1)).toISOString().slice(0, 10);
};

/**
 * One timetable reading from the GTFS tables (service calendar, trips, stop times): today's
 * service and yesterday's (for trips running past midnight). Null whenever any read fails or the
 * timetable is expired. No traffic provider.
 */
export async function buildSkylineNow(now: Date = new Date()): Promise<SkylineNowData | null> {
  const nowSeconds = honoluluSeconds(now);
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

  const trips = await client
    .from("trips")
    .select("trip_id,service_id")
    .in("route_id", routeIds)
    .in("service_id", services);
  if (trips.error) return null;
  const frames: Record<string, number[]> = {};
  let serviceToday = false;
  for (const trip of trips.data ?? []) {
    if (!trip.service_id) continue;
    const list = (frames[trip.trip_id] ??= []);
    if (todaySet.has(trip.service_id)) {
      list.push(0);
      serviceToday = true;
    }
    if (yesterdaySet.has(trip.service_id)) list.push(-86400);
  }
  const tripIds = Object.keys(frames);
  const reads = await Promise.all(
    Array.from({ length: Math.ceil(tripIds.length / CHUNK) }, (_, i) =>
      client
        .from("stop_times")
        .select("trip_id,stop_id,arrival_time,departure_time")
        .in("trip_id", tripIds.slice(i * CHUNK, (i + 1) * CHUNK))
        .in("stop_id", [KAPOLEI_END, KALIHI_END, SKYLINE_CENTRAL_STOP]),
    ),
  );
  if (reads.some((read) => read.error)) return null;
  const rows = reads.flatMap((read) => (read.data ?? []) as StopTimeRow[]);
  if (rows.length === 0) return null;
  return composeSkylineNow({
    nowMs: now.getTime(),
    nowSeconds,
    serviceToday,
    frames,
    rows,
  });
}

/** Shared by everyone for two minutes; a failed read is not repeated for 30 seconds. */
export async function skylineNow(): Promise<SkylineNowData | null> {
  const entry = await sharedAnswer("skyline-now-v2", SKYLINE_NOW_REFRESH_MS, async () => {
    if (await readShared<boolean>(MISS_KEY, SKYLINE_NOW_MISS_MS)) return null;
    const data = await buildSkylineNow().catch(() => null);
    if (!data) await writeShared(MISS_KEY, true, Math.ceil(SKYLINE_NOW_MISS_MS / 1000));
    return data;
  });
  return entry?.value ?? null;
}
