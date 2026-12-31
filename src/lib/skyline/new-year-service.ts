/**
 * One-time City/DTS announcement, not a GTFS timetable. The Dec 30 feed
 * (2026.11.13) has no extended trips, so never synthesize station times.
 * Honolulu is UTC-10 year-round; absolute bounds also work on visitors' phones.
 * Source: https://www.einnews.com/pr_news/965709633/city-to-extend-skyline-operating-hours-on-new-year-s-eve
 */
const NOTICE_START = Date.parse("2026-12-30T00:00:00-10:00");
const LATE_SERVICE_START = Date.parse("2026-12-31T21:00:00-10:00");
const SERVICE_END = Date.parse("2027-01-01T01:30:00-10:00");

export const NYE_SKYLINE_NOTICE =
  "New Year’s Eve: Skyline runs until 1:30 AM Jan 1. Last full-line trains from East Kapolei and Kalihi leave at 1 AM.";
export const NYE_SKYLINE_LIMITATION =
  "Nalu’s timetable may miss the extra trains. Confirm your station’s departure before you go.";
export const NYE_SKYLINE_LINK = "https://www.honolulu.gov/skyline/";

export function nyeSkylineNoticeAt(now: Date): boolean {
  const ms = now.getTime();
  return ms >= NOTICE_START && ms < SERVICE_END;
}

/** Late-night claims (including the last trip) are not supported by the normal feed. */
export function nyeSkylineScheduleGapAt(now: Date): boolean {
  const ms = now.getTime();
  return ms >= LATE_SERVICE_START && ms < SERVICE_END;
}
