import { driveEstimate, transitEstimate, type DriveSample } from "@/lib/decision/trip-estimate";
import { createCanonicalTrip } from "@/lib/intelligence/trip-model";
import { createNaluVerdict } from "@/lib/intelligence/verdict-engine";
import { destinationAccess } from "@/lib/destination-access";
import { TOSS_UP_MIN, type Option } from "@/lib/commute-model";
import { transitChoices, usesSkyline } from "@/lib/trip-choices";

/**
 * The live sample card's answer: one real Leave-now check of a fixed trip, put through
 * the same estimate builders and central verdict (createNaluVerdict) the trip screen uses.
 * No second decision path lives here; this only assembles inputs and reads the result.
 */
export type LiveSampleRow = {
  key: "drive" | "skyline" | "bus";
  /** Skyline row only: the trip also rides a bus ("Skyline + bus"). */
  withBus?: boolean;
  /** Skyline row only: the trip starts with a drive to the station (park-and-ride). */
  withCar?: boolean;
  /** Minutes from now to arriving (drive: live road time, parking not included); null with no trip. */
  minutes: number | null;
  /** Why there is no number: "none" = no trip right now, "unchecked" = the search failed. */
  empty: "none" | "unchecked" | null;
};

export type LiveSample = {
  /** When the drive and the timetable were read (ms): the older of the two. */
  checkedAt: number;
  from: string;
  to: string;
  rows: LiveSampleRow[];
  /** Nalu's pick, or null when it's close, uncertain, or the drive time isn't a confident reading. */
  pick: "drive" | "skyline" | "bus" | null;
  /** The verdict engine's one reason for the pick (or why it's close). */
  reason: string | null;
  /** "tomtom" = live traffic; "mapbox" = fallback estimate (never shown as a confident call). */
  driveSource: "tomtom" | "mapbox";
};

/** The card is shown only while the check is this fresh; older is hidden, never passed off as current. */
export const LIVE_SAMPLE_SHOW_MS = 15 * 60_000;
/** The server re-checks at most this often, and only when someone views the page. */
export const LIVE_SAMPLE_REFRESH_MS = 15 * 60_000;
/** Every picker pair except Kapolei to Downtown is shared this long (TomTom free-quota budget). */
export const PICKER_PAIR_REFRESH_MS = 30 * 60_000;
/** Past the daily cap the picker may serve a pair's last answer, labelled with its age, up to this old. Never older. */
export const PICKER_STALE_MAX_MS = 60 * 60_000;
/** Fresh (not cached) picker checks allowed per Honolulu day, island-wide. */
export const PICKER_DAILY_CAP = 100;
/** Honolulu hours (inclusive start, exclusive end) when the sample is checked at all. */
export const LIVE_SAMPLE_HOURS = { from: 5, to: 21 } as const;

export const inSampleHours = (honoluluHour: number) =>
  honoluluHour >= LIVE_SAMPLE_HOURS.from && honoluluHour < LIVE_SAMPLE_HOURS.to;

/** Whole minutes since the check (never negative). */
export const sampleAgeMinutes = (sample: Pick<LiveSample, "checkedAt">, nowMs: number) =>
  Math.max(0, Math.floor((nowMs - sample.checkedAt) / 60_000));

export const sampleIsCurrent = (sample: Pick<LiveSample, "checkedAt">, nowMs: number) =>
  nowMs - sample.checkedAt <= LIVE_SAMPLE_SHOW_MS;

type DriveInput = DriveSample & { provider?: "tomtom" | "mapbox" | undefined };

const minutesUntil = (arriveSeconds: number, nowSeconds: number) =>
  Math.max(0, Math.round((arriveSeconds - nowSeconds) / 60));

/**
 * Builds the sample from one real check. Returns null when there is nothing honest to show
 * (no drive reading, or no transit trip to compare it with).
 */
export function composeLiveSample(input: {
  drive: DriveInput | null;
  options: Option[];
  skylineUnchecked: boolean;
  busUnchecked: boolean;
  /** The timetable's service dates have run out: nothing from it can be trusted. */
  feedExpired?: boolean;
  from: { name: string; lat: number; lon: number };
  to: { name: string; lat: number; lon: number };
  nowMs: number;
  nowSeconds: number;
}): LiveSample | null {
  const { drive, options, nowMs, nowSeconds } = input;
  if (!drive || drive.trafficBasis !== "live" || input.feedExpired) return null;
  const picks = transitChoices(options, null);
  if (!picks.skyline.option && !picks.bus.option) return null;

  // Same as the trip screen: the transit side of the verdict is the earliest-arriving trip.
  const earliest = options[0] ?? null;
  const driveEst = driveEstimate({
    drive,
    access: destinationAccess(input.to, null),
    nowSeconds,
    nowMs,
    carAvailable: true,
  });
  const transitEst = transitEstimate({
    option: earliest
      ? {
          leave_by_seconds: earliest.leave_by_seconds,
          arrive_seconds: earliest.arrive_seconds,
          total_minutes: earliest.total_minutes,
          legs: earliest.legs,
        }
      : null,
    nowSeconds,
    nowMs,
    scheduleFetchedAt: nowMs,
  });
  const origin = { latitude: input.from.lat, longitude: input.from.lon };
  const destination = { latitude: input.to.lat, longitude: input.to.lon };
  const trip = createCanonicalTrip({
    origin,
    destination,
    constraint: { type: "now" },
    requestedAt: nowSeconds,
    selectedRouteId: null,
    routes: [driveEst, transitEst].map((estimate) => ({
      id: `${estimate.mode}-route`,
      mode: estimate.mode,
      segments: [
        {
          id: `${estimate.mode}-estimate`,
          mode: estimate.mode,
          origin,
          destination,
          departureTime: estimate.leaveTime,
          arrivalTime: estimate.arrivalTime,
          durationMinutes: estimate.expectedDurationMinutes,
          distanceMeters: null,
          routeGeometry: [],
          source: estimate.source.name,
          observedAt: estimate.source.fetchedAt === null ? null : estimate.source.fetchedAt / 1000,
          quality: estimate.source.quality === "good" ? "current" : estimate.source.quality,
          notes: [],
        },
      ],
      departureTime: estimate.leaveTime,
      arrivalTime: estimate.arrivalTime,
      durationMinutes: estimate.expectedDurationMinutes,
      transferCount: estimate.transferMinutes > 0 ? 1 : 0,
      walkingMinutes: estimate.walkingMinutes,
      source: estimate.source.name,
    })),
  });
  const verdict = createNaluVerdict({
    trip,
    estimates: [driveEst, transitEst].map((estimate) => ({
      mode: estimate.mode === "drive" ? ("drive" as const) : ("transit" as const),
      transitMode: estimate.transitMode,
      label: estimate.transitLabel,
      availability: estimate.availability,
      quality: estimate.source.quality,
      expectedMinutes: estimate.doorToDoorMinutes ?? estimate.expectedDurationMinutes,
      leaveTime: estimate.leaveTime,
      arrivalTime: estimate.arrivalTime,
      earliestArrival: estimate.earliestArrival,
      latestArrival: estimate.latestArrival,
      uncertaintyMinutes: estimate.uncertaintyMinutes,
      trafficDelayMinutes: estimate.trafficDelayMinutes,
      majorIncident: estimate.majorIncident,
      eligible: estimate.mode === "drive" ? true : undefined,
      railWaitMinutes: estimate.railWaitMinutes,
      busWaitMinutes: estimate.busWaitMinutes,
      transferMinutes: estimate.transferMinutes,
      tightestConnectionMinutes: estimate.tightestConnectionMinutes ?? null,
    })),
    previousMode: null,
    tossUpMinutes: TOSS_UP_MIN,
  });

  const source = drive.provider === "mapbox" ? "mapbox" : "tomtom";
  const transitKey = earliest && usesSkyline(earliest) ? "skyline" : "bus";
  // A pick is only offered when the engine made a call AND the drive time is a live TomTom reading.
  // A search that failed means a way may be missing, so no winner is named.
  const complete = !input.skylineUnchecked && !input.busUnchecked;
  const pick =
    source === "tomtom" && complete
      ? verdict.decisionState === "drive"
        ? "drive"
        : verdict.decisionState === "transit"
          ? transitKey
          : null
      : null;
  const reason = source === "tomtom" && complete ? (verdict.reasons[0]?.text ?? null) : null;

  const transitRow = (key: "skyline" | "bus", unchecked: boolean): LiveSampleRow => {
    const option = picks[key].option;
    return option
      ? {
          key,
          ...(key === "skyline" && option.legs.some((leg) => leg.mode === "bus")
            ? { withBus: true }
            : {}),
          ...(key === "skyline" && option.legs.some((leg) => leg.mode === "drive")
            ? { withCar: true }
            : {}),
          minutes: minutesUntil(option.arrive_seconds, nowSeconds),
          empty: null,
        }
      : { key, minutes: null, empty: unchecked ? "unchecked" : "none" };
  };
  return {
    // The drive is read live; the timetable is read now. Report the older reading.
    checkedAt: Math.min(nowMs, drive.fetchedAt),
    from: input.from.name,
    to: input.to.name,
    rows: [
      // Door to door, the same number the verdict compares (road time plus any parking/walk-in).
      {
        key: "drive",
        minutes: Math.round(driveEst.doorToDoorMinutes ?? drive.trafficMinutes),
        empty: null,
      },
      transitRow("skyline", input.skylineUnchecked),
      transitRow("bus", input.busUnchecked),
    ],
    pick,
    reason,
    driveSource: source,
  };
}

/** Whether the picker may show an answer: current (15 min), or a labelled older one the server served (up to 60 min). */
export const pickerAnswerShown = (
  sample: Pick<LiveSample, "checkedAt">,
  aged: boolean | undefined,
  nowMs: number,
) => sampleIsCurrent(sample, nowMs) || (aged === true && nowMs - sample.checkedAt <= PICKER_STALE_MAX_MS);

/** A reading past the 15-minute "current" window (the picker serves these up to 60 min, labelled). */
export const sampleIsAged = (sample: Pick<LiveSample, "checkedAt">, nowMs: number) =>
  !sampleIsCurrent(sample, nowMs);

/** "8:12 AM" in Honolulu, the time an aged reading was taken. */
export function sampleClock(checkedAt: number): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Pacific/Honolulu",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(checkedAt));
}
