import { DOWNTOWN_POINT, KAPOLEI_POINT, emptySetup, type RailStation } from "@/lib/commute-model";
import { honoluluSeconds } from "@/lib/commute-formatting";
import { planTripOnServer, plannerClient } from "@/lib/transit-plan.server";
import { resolveTripDirection } from "@/lib/trip-direction";
import { freshDrive } from "./fresh-drive.server";
import { sharedAnswer } from "./shared-cache.server";

/** The race trip: the daily commute Nalu was built for (same ends as Browse's H-1 check). */
export const SAMPLE_FROM = { name: "Kapolei", ...KAPOLEI_POINT };
export const SAMPLE_TO = { name: "downtown Honolulu", ...DOWNTOWN_POINT };

/**
 * One real check of a trip between two points: live traffic for the car and one
 * planner search for Skyline and the bus, exactly what the trip screen asks for
 * with "Include driving" and Leave now. Shared by the home race and the live
 * sample card so neither grows a second planning path.
 */
export async function checkTripNow(
  from: { lat: number; lon: number },
  to: { name: string; lat: number; lon: number },
  now: Date,
) {
  const nowSeconds = honoluluSeconds(now);
  const db = plannerClient();
  const [drive, stationReply, destReply, stationsReply] = await Promise.all([
    freshDrive({
      fromLat: from.lat,
      fromLon: from.lon,
      toLat: to.lat,
      toLon: to.lon,
    }).catch(() => null),
    db.rpc("nearest_stop", { p_lat: from.lat, p_lon: from.lon, p_rail_only: true }),
    db.rpc("directional_dest_stop", {
      p_lat: to.lat,
      p_lon: to.lon,
      p_toward_rail: false,
    }),
    db.rpc("rail_stations"),
  ]);
  const station = stationReply.data?.[0];
  const destStop = destReply.data?.[0];
  const setup = {
    ...emptySetup,
    allowDrive: true,
    homeStopId: station?.stop_id ?? "",
    homeStopName: station?.stop_name ?? "",
    homeLat: from.lat,
    homeLon: from.lon,
    destinationName: to.name,
    destinationAddress: to.name,
    destLat: to.lat,
    destLon: to.lon,
    destStopId: destStop?.stop_id ?? "",
    destStopName: destStop?.stop_name ?? "",
    destStopWalkM: Number(destStop?.distance_m ?? 0),
  };
  const tripDirection = resolveTripDirection({
    origin: { lat: from.lat, lon: from.lon },
    destination: { lat: to.lat, lon: to.lon },
    savedHome: null,
    manualInbound: null,
  });
  const afterSeconds = Math.floor(nowSeconds / 60) * 60;
  const plan = await planTripOnServer({
    arrivalStationId: setup.homeStopId,
    arriveByTarget: null,
    browseStations: (stationsReply.data ?? []) as RailStation[],
    vehicleToStation: "vehicle",
    inbound: tripDirection.inbound,
    now,
    nowSeconds,
    planMode: "leave-now",
    scheduleAfterSeconds: afterSeconds,
    setup,
    tripDirection,
  });
  return { drive, plan, nowSeconds };
}

/** The Kapolei to downtown check is shared by the live sample card, the picker's Kapolei to Downtown pair and the home strip's eastbound line for this long (TomTom free-quota budget). */
const TRIP_CHECK_MAX_AGE_MS = 10 * 60_000;
const TRIP_CHECK_KEY = "home-trip-check-v1";

export type SharedTripCheck = Awaited<ReturnType<typeof checkTripNow>> & { checkedAt: number };

/**
 * The ONE Kapolei to downtown check (same ends for the race and the sample card):
 * one TomTom lookup and one planner search, shared by every visitor and every
 * endpoint for 10 minutes, and by in-flight callers. Null when the check fails.
 */
export async function sharedTripCheck(now: Date = new Date()): Promise<SharedTripCheck | null> {
  const entry = await sharedAnswer<SharedTripCheck>(TRIP_CHECK_KEY, TRIP_CHECK_MAX_AGE_MS, () =>
    checkTripNow(SAMPLE_FROM, SAMPLE_TO, now)
      .then((check) => ({ ...check, checkedAt: now.getTime() }))
      .catch(() => null),
  );
  return entry?.value ?? null;
}
