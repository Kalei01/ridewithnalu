import { DOWNTOWN_POINT, KAPOLEI_POINT } from "@/lib/commute-model";
import { honoluluSeconds } from "@/lib/commute-formatting";
import type { DriveTime } from "@/lib/drive.functions";
import { inTomtomHours } from "@/lib/drive/tomtom-guard";
import { getHourly, periodAt } from "@/lib/weather.functions";
import { plannerClient } from "@/lib/transit-plan.server";
import { skylineStationIdFromText } from "@/lib/rail/station-names";
import { SKYLINE_RUN_SECONDS } from "@/components/home/island-data";
import { freshDrive } from "./fresh-drive.server";
import { sharedTripCheck } from "./trip-check.server";
import { sharedAnswer } from "./shared-cache.server";
import { simplifyPath } from "./simplify-path";
import type { HomeLive, HomeShowers, HomeSkyline, HomeTraffic, HomeTrain } from "./home-types";

/** The live strip's whole answer is shared for this long (drive readings inside it are shared for 10 min, 5 AM to 10 PM only, to protect the TomTom free allowance). */
export const HOME_LIVE_MAX_AGE_MS = 30_000;
/** A drive reading in the live strip is shared (edge cache, all instances) and refreshed at most this often. */
export const HOME_DRIVE_MAX_AGE_MS = 10 * 60_000;
export { freshDrive };

/** Skyline's two end stations (GTFS stop ids) and the longest scheduled run, plus a margin. */
const EAST_KAPOLEI = "10047";
const KALIHI_TC = "10030";
const LONGEST_RUN_SECONDS = Math.max(SKYLINE_RUN_SECONDS.east, SKYLINE_RUN_SECONDS.west) + 120;

/** Named areas for "showers near …": the commute's two ends and the wetter sides of town. */
export const SHOWER_AREAS = [
  { area: "Kapolei", lat: 21.3358, lon: -158.0798 },
  { area: "Waipahu", lat: 21.3867, lon: -158.0092 },
  { area: "downtown Honolulu", lat: 21.3099, lon: -157.8644 },
  { area: "Mānoa", lat: 21.3069, lon: -157.81 },
  { area: "Kāneʻohe", lat: 21.4022, lon: -157.798 },
] as const;
/** NWS wording that means rain is expected, and the chance that makes it worth saying. */
const RAIN_WORDS = /\b(rain|showers?|drizzle|thunderstorms?)\b/i;
const SHOWER_MIN_PERCENT = 30;

function trafficFrom(direction: HomeTraffic["direction"], drive: DriveTime): HomeTraffic {
  return {
    direction,
    minutes: drive.trafficMinutes,
    // Without TomTom's usual-traffic answer there's nothing to compare: say no delay at all, not "about usual".
    typicalMinutes: drive.typicalChecked ? drive.typicalMinutes : null,
    delayMinutes: drive.typicalChecked ? drive.delayMinutes : null,
    corridor: drive.corridorLabel,
    fetchedAt: drive.fetchedAt,
    path: simplifyPath(drive.path, 40),
    sections: drive.trafficSections.map((section) => ({
      severity: section.severity,
      path: simplifyPath(section.points, 25),
    })),
  };
}

/**
 * Kapolei ↔ downtown with live traffic. Eastbound is the SAME reading as the picker's Kapolei to
 * Downtown check (sharedTripCheck, one TomTom route shared by both); westbound has its own reading
 * in the shared edge cache. Either way a reading is at most HOME_DRIVE_MAX_AGE_MS old, shared by
 * every instance, and nothing is read 10 PM to 5 AM (no drive line at night).
 */
export async function liveTraffic(
  direction: HomeTraffic["direction"],
  nowMs = Date.now(),
): Promise<HomeTraffic | null> {
  if (!inTomtomHours(nowMs)) return null;
  try {
    if (direction === "eastbound") {
      const check = await sharedTripCheck(new Date(nowMs));
      const drive = check?.drive ?? null;
      return drive && drive.trafficBasis === "live" ? trafficFrom(direction, drive) : null;
    }
    const entry = await sharedAnswer<HomeTraffic>(
      "home-drive-westbound-v1",
      HOME_DRIVE_MAX_AGE_MS,
      async () => {
        const drive = await freshDrive({
          fromLat: DOWNTOWN_POINT.lat,
          fromLon: DOWNTOWN_POINT.lon,
          toLat: KAPOLEI_POINT.lat,
          toLon: KAPOLEI_POINT.lon,
        });
        // Only live traffic tints the map; a future estimate or a failed check shows nothing.
        return drive && drive.trafficBasis === "live" ? trafficFrom(direction, drive) : null;
      },
    );
    return entry?.value ?? null;
  } catch {
    return null;
  }
}

type DepartureRow = { trip_headsign: string | null; departure_seconds: number | null };

/** Trains that left an end of the line in the last ~37 minutes or leave soon: every train on the line now, as scheduled. */
async function trainsFrom(stopId: string, nowSeconds: number): Promise<HomeTrain[] | null> {
  const { data, error } = await plannerClient().rpc("rail_departures", {
    p_home_stop: stopId,
    p_after_seconds: Math.max(0, nowSeconds - LONGEST_RUN_SECONDS),
    p_limit: 12,
  });
  if (error || !Array.isArray(data)) return null;
  return (data as DepartureRow[])
    .filter((row) => typeof row.departure_seconds === "number")
    .map((row) => ({
      departSeconds: row.departure_seconds as number,
      endStopId: skylineStationIdFromText(row.trip_headsign) ?? null,
    }))
    .sort((a, b) => a.departSeconds - b.departSeconds);
}

async function skylineNow(nowSeconds: number): Promise<HomeSkyline | null> {
  try {
    const [eastbound, westbound] = await Promise.all([
      trainsFrom(EAST_KAPOLEI, nowSeconds),
      trainsFrom(KALIHI_TC, nowSeconds),
    ]);
    if (!eastbound || !westbound) return null;
    return { eastbound, westbound };
  } catch {
    return null;
  }
}

/** The named area with the likeliest rain this hour, when NWS expects showers somewhere. */
async function showersNow(): Promise<HomeShowers | null> {
  const now = Date.now();
  const reads = await Promise.all(
    SHOWER_AREAS.map(async ({ area, lat, lon }): Promise<HomeShowers | null> => {
      try {
        const periods = await getHourly(lat, lon);
        const period = periods ? periodAt(periods, now) : null;
        const forecast = period?.shortForecast ?? "";
        const percent = period?.probabilityOfPrecipitation?.value ?? null;
        if (!RAIN_WORDS.test(forecast) || (percent ?? 0) < SHOWER_MIN_PERCENT) return null;
        const read: HomeShowers = { area, percent, forecast };
        return read;
      } catch {
        return null;
      }
    }),
  );
  const wet = reads.filter((read): read is HomeShowers => read !== null);
  wet.sort((a, b) => (b.percent ?? 0) - (a.percent ?? 0));
  return wet[0] ?? null;
}

export async function buildHomeLive(): Promise<HomeLive> {
  const generated = new Date();
  const serviceSeconds = honoluluSeconds(generated);
  const [eastbound, westbound, skyline, showers] = await Promise.all([
    liveTraffic("eastbound"),
    liveTraffic("westbound"),
    skylineNow(serviceSeconds),
    showersNow(),
  ]);
  return {
    generatedAt: generated.getTime(),
    serviceSeconds,
    traffic: { eastbound, westbound },
    skyline,
    showers,
  };
}

/** The shared answer: one check per ~30 s per data center, however many people open the page. */
export async function homeLive(): Promise<HomeLive> {
  const entry = await sharedAnswer("home-live-v1", HOME_LIVE_MAX_AGE_MS, buildHomeLive);
  return entry?.value ?? (await buildHomeLive());
}
