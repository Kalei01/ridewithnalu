/**
 * "Is Skyline running right now": the answer from the published timetable (GTFS), not from
 * train tracking. The line is "running" while any trip is between leaving one end station and
 * reaching the other, so the first train and the last one come from the timetable's own trips,
 * never from hours written in code. Trips listed after midnight under yesterday's service day
 * (times past 24:00) are counted. The central station supplies only the "next trains" list.
 */
import { clockFromSeconds } from "@/lib/commute-formatting";
import { SKYLINE_STOP_IDS } from "@/lib/rail/station-names";

export const SKYLINE_CENTRAL_STOP = "10053";
export const SKYLINE_CENTRAL_NAME = "Pearl Highlands (Waiawa)";
export const KAPOLEI_END = "10047";
export const KALIHI_END = "10030";
/** Upcoming trains kept per direction. */
export const UPCOMING_PER_DIRECTION = 4;
/** The shared answer is read again at most this often. */
export const SKYLINE_NOW_REFRESH_MS = 2 * 60_000;
/** A failed reading is not repeated for this long. */
export const SKYLINE_NOW_MISS_MS = 30_000;
/** The block shows nothing rather than data older than this. */
export const SKYLINE_NOW_SHOW_MS = 5 * 60_000;

export type SkylineTrain = {
  /** Seconds after midnight (Honolulu) when it leaves the central station. */
  departSeconds: number;
  /** Which end of the line it is heading for. */
  toward: "kapolei" | "kalihi";
};

export type SkylineWindow = { start: number; end: number };

export type SkylineNowData = {
  checkedAt: number;
  /** Honolulu seconds after midnight at checkedAt. */
  checkedSeconds: number;
  /** The calendar has Skyline trips on today's date. */
  serviceToday: boolean;
  /**
   * Stretches of today (seconds after midnight, merged) when at least one trip is on the line,
   * end station to end station. Yesterday's after-midnight trips are included, shifted.
   */
  windows: SkylineWindow[];
  /** Next departures from the central station, soonest first, at most 4 per direction. */
  upcoming: SkylineTrain[];
  /** More trains follow in the timetable than `upcoming` holds. */
  truncated: boolean;
  /** Tomorrow's stretches from the same timetable. Missing or null: tomorrow could not be read. */
  tomorrow?: SkylineWindow[] | null;
};

/** First and last moment of a day's timetable, or null when no trips run. */
export function dayHours(windows: SkylineWindow[]): { start: number; end: number } | null {
  const first = windows[0];
  const last = windows[windows.length - 1];
  return first && last ? { start: first.start, end: last.end } : null;
}

/** Hours differ by more than this from today's: said plainly as a different timetable. */
const SAME_DAY_TOLERANCE_S = 5 * 60;

/** What tomorrow's calendar says compared with today's, from the timetable only. */
export type SkylineTomorrow =
  | { kind: "unknown" }
  | { kind: "none" }
  | { kind: "same"; startSeconds: number }
  | { kind: "different"; startSeconds: number; endSeconds: number };

export function tomorrowFor(data: SkylineNowData): SkylineTomorrow {
  if (!data.tomorrow) return { kind: "unknown" };
  const next = dayHours(data.tomorrow);
  if (!next) return { kind: "none" };
  const today = dayHours(data.windows);
  const alike =
    today &&
    Math.abs(today.start - next.start) <= SAME_DAY_TOLERANCE_S &&
    Math.abs(today.end - next.end) <= SAME_DAY_TOLERANCE_S;
  return alike
    ? { kind: "same", startSeconds: next.start }
    : { kind: "different", startSeconds: next.start, endSeconds: next.end };
}

/** Whether Skyline is on the line at this second of the day: true, false, or null when unknown. */
export function skylineServiceAt(
  windows: SkylineWindow[] | null | undefined,
  secondsOfDay: number,
): boolean | null {
  if (!windows) return null;
  return windows.some((w) => secondsOfDay >= w.start && secondsOfDay <= w.end);
}

export type SkylineNowAnswer =
  | { state: "running"; next: SkylineTrain[]; nextMinutes: number | null }
  | { state: "not-yet"; startSeconds: number; minutesUntil: number }
  | { state: "ended"; tomorrow: SkylineTomorrow }
  | { state: "no-service-today"; tomorrow: SkylineTomorrow }
  /** The list ran out before the end of service: ask the server again. */
  | { state: "refresh" }
  /** Too old, or the clock passed midnight since the check: show nothing. */
  | { state: "stale" };

export function answerFor(
  data: SkylineNowData,
  nowMs: number,
  nowSeconds: number,
): SkylineNowAnswer {
  if (nowMs - data.checkedAt > SKYLINE_NOW_SHOW_MS) return { state: "stale" };
  // Past midnight since the check: that timetable is yesterday's.
  if (nowSeconds < data.checkedSeconds) return { state: "stale" };
  if (data.windows.length === 0) return { state: "no-service-today", tomorrow: tomorrowFor(data) };
  const onLine = data.windows.some((w) => nowSeconds >= w.start && nowSeconds <= w.end);
  if (onLine) {
    const next = data.upcoming
      .filter((train) => train.departSeconds >= nowSeconds)
      .sort((a, b) => a.departSeconds - b.departSeconds);
    if (next.length === 0 && data.truncated) return { state: "refresh" };
    return {
      state: "running",
      next,
      nextMinutes: next[0] ? Math.ceil((next[0].departSeconds - nowSeconds) / 60) : null,
    };
  }
  const later = data.windows.find((w) => w.start > nowSeconds);
  if (later)
    return {
      state: "not-yet",
      startSeconds: later.start,
      minutesUntil: Math.ceil((later.start - nowSeconds) / 60),
    };
  return { state: "ended", tomorrow: tomorrowFor(data) };
}

export type StopTimeRow = {
  trip_id: string;
  stop_id: string;
  stop_sequence: number;
  arrival_time: string | null;
  departure_time: string | null;
};

/** "25:30:00" → 91800 (GTFS times run past 24:00 for trips after midnight). */
export function gtfsSeconds(value: string | null | undefined): number | null {
  const match = /^(\d{1,3}):(\d{2}):(\d{2})$/.exec(value ?? "");
  return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) : null;
}

/**
 * What the timetable says for one service day. It only changes when the day does, so the server
 * keeps it for the day and every request works out the answer from it and the clock.
 */
export type SkylineDay = {
  /** The calendar has Skyline trips on today's date. */
  serviceToday: boolean;
  /** Stretches of today (seconds after midnight, merged) with at least one trip on the line. */
  windows: SkylineWindow[];
  /** Every departure from the central station today (yesterday's after-midnight ones shifted), soonest first. */
  trains: SkylineTrain[];
};

const lineIndex = (stop: string) => SKYLINE_STOP_IDS.indexOf(stop);

/**
 * Builds the day from the timetable rows. `frames` maps each Skyline trip to the day frames it
 * runs in: 0 = today's service, -86400 = yesterday's (times shifted back a day, so 25:00 reads
 * as 1:00 AM). Every trip counts, full line or partial: its window runs from its first stop's
 * departure to its last stop's arrival. Returns null when the data can't support an honest
 * answer: a calendar day with service but no usable trips, or no trip touching an end station
 * (the stop ids may have been renumbered).
 */
export function composeSkylineDay(input: {
  serviceToday: boolean;
  frames: Record<string, number[]>;
  rows: StopTimeRow[];
}): SkylineDay | null {
  const byTrip = new Map<string, StopTimeRow[]>();
  for (const row of input.rows) {
    const list = byTrip.get(row.trip_id) ?? [];
    list.push(row);
    byTrip.set(row.trip_id, list);
  }
  const raw: SkylineWindow[] = [];
  const trains: SkylineTrain[] = [];
  let touchesEnd = false;
  for (const [tripId, unsorted] of byTrip) {
    const rows = [...unsorted].sort((a, b) => a.stop_sequence - b.stop_sequence);
    const first = rows[0]!;
    const last = rows[rows.length - 1]!;
    if (rows.some((row) => row.stop_id === KAPOLEI_END || row.stop_id === KALIHI_END))
      touchesEnd = true;
    const start = gtfsSeconds(first.departure_time) ?? gtfsSeconds(first.arrival_time);
    const end = gtfsSeconds(last.arrival_time) ?? gtfsSeconds(last.departure_time);
    if (start === null || end === null) continue;
    const central = rows.find((row) => row.stop_id === SKYLINE_CENTRAL_STOP);
    const centralDepart = central ? gtfsSeconds(central.departure_time) : null;
    const a = lineIndex(first.stop_id);
    const b = lineIndex(last.stop_id);
    // Direction from the line order of where the trip starts and stops, never guessed.
    const toward = a >= 0 && b >= 0 && a !== b ? (a < b ? "kalihi" : "kapolei") : null;
    for (const frame of input.frames[tripId] ?? []) {
      if (end + frame < 0) continue; // finished before today began
      raw.push({ start: start + frame, end: end + frame });
      if (centralDepart !== null && toward)
        trains.push({ departSeconds: centralDepart + frame, toward });
    }
  }
  if (input.rows.length > 0 && !touchesEnd) return null;
  // The calendar says there is service but nothing usable came back: unavailable, not "none".
  if (input.serviceToday && raw.length === 0) return null;
  raw.sort((a, b) => a.start - b.start);
  const windows: SkylineWindow[] = [];
  for (const w of raw) {
    const last = windows[windows.length - 1];
    if (last && w.start <= last.end) last.end = Math.max(last.end, w.end);
    else windows.push({ ...w });
  }
  trains.sort((a, b) => a.departSeconds - b.departSeconds);
  return { serviceToday: input.serviceToday, windows, trains };
}

/** One reading for this moment from the day's timetable: no database involved. */
export function readingFrom(day: SkylineDay, nowMs: number, nowSeconds: number): SkylineNowData {
  const ahead = day.trains.filter((train) => train.departSeconds >= nowSeconds);
  const upcoming: SkylineTrain[] = [];
  let truncated = false;
  for (const direction of ["kapolei", "kalihi"] as const) {
    const list = ahead.filter((train) => train.toward === direction);
    if (list.length > UPCOMING_PER_DIRECTION) truncated = true;
    upcoming.push(...list.slice(0, UPCOMING_PER_DIRECTION));
  }
  upcoming.sort((a, b) => a.departSeconds - b.departSeconds);
  return {
    checkedAt: nowMs,
    checkedSeconds: nowSeconds,
    serviceToday: day.serviceToday,
    windows: day.windows,
    upcoming,
    truncated,
  };
}

/** The hours sentence under the card's question: today's, from the timetable, plus tomorrow's if it differs. */
export function hoursLine(data: SkylineNowData): string {
  const today = dayHours(data.windows);
  const tomorrow = tomorrowFor(data);
  const first = today
    ? `Today's timetable: about ${clockFromSeconds(today.start)} to ${clockFromSeconds(today.end)}.`
    : "Today's timetable lists no Skyline trips.";
  if (tomorrow.kind === "none") return `${first} Tomorrow's timetable lists no Skyline trips.`;
  if (tomorrow.kind === "different")
    return `${first} Tomorrow runs a different timetable: about ${clockFromSeconds(tomorrow.startSeconds)} to ${clockFromSeconds(tomorrow.endSeconds)}.`;
  return first;
}

/** The "ended" sentence about tomorrow, checked against tomorrow's calendar. */
export function tomorrowSentence(tomorrow: SkylineTomorrow): string {
  switch (tomorrow.kind) {
    case "none":
      return "Tomorrow's timetable lists no Skyline trips.";
    case "unknown":
      return "Check the official Skyline site for tomorrow's first train.";
    case "same":
      return `The first train tomorrow leaves at ${clockFromSeconds(tomorrow.startSeconds)}.`;
    case "different":
      return `Tomorrow runs a different timetable: the first train leaves at ${clockFromSeconds(tomorrow.startSeconds)}.`;
  }
}
