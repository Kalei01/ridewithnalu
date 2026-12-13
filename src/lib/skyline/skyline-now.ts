/**
 * "Is Skyline running right now": the answer from the published timetable (GTFS), not from
 * train tracking. The line is "running" while any trip is between leaving one end station and
 * reaching the other, so the first train and the last one come from the timetable's own trips,
 * never from hours written in code. Trips listed after midnight under yesterday's service day
 * (times past 24:00) are counted. The central station supplies only the "next trains" list.
 */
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
};

export type SkylineNowAnswer =
  | { state: "running"; next: SkylineTrain[]; nextMinutes: number | null }
  | { state: "not-yet"; startSeconds: number; minutesUntil: number }
  | { state: "ended" }
  | { state: "no-service-today" }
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
  if (data.windows.length === 0) return { state: "no-service-today" };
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
  return { state: "ended" };
}

export type StopTimeRow = {
  trip_id: string;
  stop_id: string;
  arrival_time: string | null;
  departure_time: string | null;
};

/** "25:30:00" → 91800 (GTFS times run past 24:00 for trips after midnight). */
export function gtfsSeconds(value: string | null | undefined): number | null {
  const match = /^(\d{1,3}):(\d{2}):(\d{2})$/.exec(value ?? "");
  return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) : null;
}

/**
 * Builds the reading from the timetable rows. `frames` maps each Skyline trip to the day
 * frames it runs in: 0 = today's service, -86400 = yesterday's (its times are shifted back a
 * day so 25:00 reads as 1:00 AM today). Returns null when the data can't support an honest
 * answer: no rows at all, or a day the calendar says has service but no usable trips.
 */
export function composeSkylineNow(input: {
  nowMs: number;
  nowSeconds: number;
  serviceToday: boolean;
  frames: Record<string, number[]>;
  rows: StopTimeRow[];
}): SkylineNowData | null {
  const byTrip = new Map<string, StopTimeRow[]>();
  for (const row of input.rows) {
    const list = byTrip.get(row.trip_id) ?? [];
    list.push(row);
    byTrip.set(row.trip_id, list);
  }
  const raw: SkylineWindow[] = [];
  const trains: SkylineTrain[] = [];
  for (const [tripId, rows] of byTrip) {
    const at = (stop: string) => rows.find((row) => row.stop_id === stop);
    const kapolei = at(KAPOLEI_END);
    const kalihi = at(KALIHI_END);
    if (!kapolei || !kalihi) continue; // not an end-to-end trip: never guess its direction
    const kapoleiDepart = gtfsSeconds(kapolei.departure_time);
    const kalihiDepart = gtfsSeconds(kalihi.departure_time);
    const kapoleiArrive = gtfsSeconds(kapolei.arrival_time) ?? kapoleiDepart;
    const kalihiArrive = gtfsSeconds(kalihi.arrival_time) ?? kalihiDepart;
    if (
      kapoleiDepart === null ||
      kalihiDepart === null ||
      kapoleiArrive === null ||
      kalihiArrive === null
    )
      continue;
    const toward = kapoleiDepart < kalihiDepart ? "kalihi" : "kapolei";
    const start = Math.min(kapoleiDepart, kalihiDepart);
    const end = toward === "kalihi" ? kalihiArrive : kapoleiArrive;
    const central = at(SKYLINE_CENTRAL_STOP);
    const centralDepart = central ? gtfsSeconds(central.departure_time) : null;
    for (const frame of input.frames[tripId] ?? []) {
      if (end + frame < 0) continue; // finished before today began
      raw.push({ start: start + frame, end: end + frame });
      if (centralDepart !== null) trains.push({ departSeconds: centralDepart + frame, toward });
    }
  }
  // The calendar says there is service but nothing usable came back: unavailable, not "none".
  if (input.serviceToday && raw.length === 0) return null;
  raw.sort((a, b) => a.start - b.start);
  const windows: SkylineWindow[] = [];
  for (const w of raw) {
    const last = windows[windows.length - 1];
    if (last && w.start <= last.end) last.end = Math.max(last.end, w.end);
    else windows.push({ ...w });
  }
  const ahead = trains
    .filter((train) => train.departSeconds >= input.nowSeconds)
    .sort((a, b) => a.departSeconds - b.departSeconds);
  const upcoming: SkylineTrain[] = [];
  let truncated = false;
  for (const direction of ["kapolei", "kalihi"] as const) {
    const list = ahead.filter((train) => train.toward === direction);
    if (list.length > UPCOMING_PER_DIRECTION) truncated = true;
    upcoming.push(...list.slice(0, UPCOMING_PER_DIRECTION));
  }
  upcoming.sort((a, b) => a.departSeconds - b.departSeconds);
  return {
    checkedAt: input.nowMs,
    checkedSeconds: input.nowSeconds,
    serviceToday: input.serviceToday,
    windows,
    upcoming,
    truncated,
  };
}
