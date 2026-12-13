/**
 * "Is Skyline running right now": the answer from today's published timetable (GTFS), not from
 * train tracking. The server reads upcoming departures at one central station; this file turns
 * them into a plain answer for the time it is now. Nothing here knows the service hours: when
 * the first train leaves and when the last one has gone comes from the timetable's own trips.
 */

import { skylineStationIdFromText } from "@/lib/rail/station-names";

const KAPOLEI_END = "10047";
const KALIHI_END = "10030";

/** The central station the check reads (GTFS stop id 10053): Pearl Highlands (Waiawa). */
export const SKYLINE_CENTRAL_STOP = "10053";
export const SKYLINE_CENTRAL_NAME = "Pearl Highlands (Waiawa)";
/** How many upcoming trains the server hands over per direction. */
export const UPCOMING_PER_DIRECTION = 4;
/** The shared answer is read again at most this often. */
export const SKYLINE_NOW_REFRESH_MS = 2 * 60_000;
/** The block is hidden rather than shown when its data is older than this. */
export const SKYLINE_NOW_SHOW_MS = 5 * 60_000;

export type SkylineTrain = {
  /** Seconds after midnight, Honolulu service day, when it leaves the central station. */
  departSeconds: number;
  /** Which end of the line it is heading for, from the timetable's own end station. */
  toward: "kapolei" | "kalihi";
};

export type SkylineNowData = {
  /** When the timetable was read (ms). */
  checkedAt: number;
  /** Honolulu seconds after midnight at checkedAt. */
  checkedSeconds: number;
  /** First scheduled departure from the central station today (either direction), or null when there is no service today. */
  firstToday: number | null;
  /** Next trains from the central station, soonest first, at checkedAt; both directions. */
  upcoming: SkylineTrain[];
  /** Was the list cut at the per-direction limit (more trains follow) rather than the end of service. */
  truncated: boolean;
};

export type SkylineNowAnswer =
  | { state: "running"; next: SkylineTrain[]; nextMinutes: number }
  | { state: "not-yet"; firstSeconds: number; minutesUntil: number }
  | { state: "ended"; firstSeconds: number | null }
  | { state: "no-service-today" }
  /** The list ran out before the end of service: ask the server again. */
  | { state: "refresh" }
  /** Too old, or the clock moved past midnight since the check: show nothing. */
  | { state: "stale" };

/** Turns the server's timetable reading into what is true at `nowMs` (Honolulu seconds given). */
export function answerFor(
  data: SkylineNowData,
  nowMs: number,
  nowSeconds: number,
): SkylineNowAnswer {
  if (nowMs - data.checkedAt > SKYLINE_NOW_SHOW_MS) return { state: "stale" };
  // Past midnight since the check: today's timetable is not the one we read.
  if (nowSeconds < data.checkedSeconds) return { state: "stale" };
  if (data.firstToday === null) return { state: "no-service-today" };
  if (nowSeconds < data.firstToday)
    return {
      state: "not-yet",
      firstSeconds: data.firstToday,
      minutesUntil: Math.ceil((data.firstToday - nowSeconds) / 60),
    };
  const next = data.upcoming
    .filter((train) => train.departSeconds >= nowSeconds)
    .sort((a, b) => a.departSeconds - b.departSeconds);
  if (next.length > 0)
    return {
      state: "running",
      next,
      nextMinutes: Math.ceil((next[0]!.departSeconds - nowSeconds) / 60),
    };
  // The list ran out before the end of service: ask again rather than say service is over.
  if (data.truncated) return { state: "refresh" };
  return { state: "ended", firstSeconds: data.firstToday };
}

type DepartureRow = {
  departure_seconds: number | null;
  direction_id: number | null;
  direction_terminus?: string | null;
};

/**
 * Builds the reading from two timetable queries: departures from now on, and the day's first.
 * The direction is decided by the end station the timetable names, never by row order.
 */
export function composeSkylineNow(input: {
  nowMs: number;
  nowSeconds: number;
  later: DepartureRow[];
  dayFirst: DepartureRow[];
}): SkylineNowData {
  const toTrain = (row: DepartureRow): SkylineTrain | null => {
    if (typeof row.departure_seconds !== "number") return null;
    const end = skylineStationIdFromText(row.direction_terminus);
    // A direction whose end station can't be named is left out, never guessed.
    if (end !== KAPOLEI_END && end !== KALIHI_END) return null;
    return {
      departSeconds: row.departure_seconds,
      toward: end === KAPOLEI_END ? "kapolei" : "kalihi",
    };
  };
  const upcoming = input.later
    .map(toTrain)
    .filter((train): train is SkylineTrain => train !== null)
    .sort((a, b) => a.departSeconds - b.departSeconds);
  const firsts = input.dayFirst
    .map((row) => row.departure_seconds)
    .filter((seconds): seconds is number => typeof seconds === "number");
  // rail_departures returns up to `limit` per direction: a full direction means more trains follow.
  const perDirection = new Map<number, number>();
  for (const row of input.later) {
    const key = row.direction_id ?? -1;
    perDirection.set(key, (perDirection.get(key) ?? 0) + 1);
  }
  const truncated = [...perDirection.values()].some((count) => count >= UPCOMING_PER_DIRECTION);
  return {
    checkedAt: input.nowMs,
    checkedSeconds: input.nowSeconds,
    firstToday: firsts.length ? Math.min(...firsts) : null,
    upcoming,
    truncated,
  };
}
