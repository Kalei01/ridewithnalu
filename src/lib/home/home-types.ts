/**
 * What the home page's live parts read: the "Right now on Oʻahu" strip, the
 * live island and the race demo. Real data only; every part may be missing
 * (null) when its source couldn't be checked, and the page then hides it.
 */

/** A drive between Kapolei and downtown with live traffic (TomTom, the same check Browse uses). */
export type HomeTraffic = {
  /** "eastbound" = Kapolei → downtown, "westbound" = downtown → Kapolei. */
  direction: "eastbound" | "westbound";
  minutes: number;
  /** What it usually takes now (TomTom's historic profile), or null when that couldn't be read. */
  typicalMinutes: number | null;
  /** Minutes slower than usual right now (negative when better), or null with no usual to compare. */
  delayMinutes: number | null;
  /** "Via Kualakaʻi Pkwy → H-1 East", when TomTom names the roads. */
  corridor: string | null;
  /** When the traffic was read (ms). */
  fetchedAt: number;
  /** The driven route, simplified: [lat, lon] pairs. */
  path: Array<[number, number]>;
  /** Slow stretches on that route. */
  sections: Array<{ severity: "moderate" | "heavy"; path: Array<[number, number]> }>;
};

/** A scheduled Skyline trip, by when it leaves the end of the line. */
export type HomeTrain = {
  /** Seconds after midnight (Honolulu service day) it leaves its first station. */
  departSeconds: number;
  /** GTFS stop id of its last station (a few trips turn back early). */
  endStopId: string | null;
};

export type HomeSkyline = {
  /** Trains leaving East Kapolei (Kualakaʻi) toward Kalihi Transit Center. */
  eastbound: HomeTrain[];
  /** Trains leaving Kalihi Transit Center (Kahauiki) toward East Kapolei. */
  westbound: HomeTrain[];
};

/** Showers in the NWS hourly forecast for a named area. */
export type HomeShowers = {
  area: string;
  /** Chance of rain this hour, 0–100, when NWS gives one. */
  percent: number | null;
  /** NWS wording, e.g. "Scattered Rain Showers". */
  forecast: string;
};

export type HomeLive = {
  /** When this answer was put together (ms). */
  generatedAt: number;
  /** Honolulu seconds after midnight at generatedAt. */
  serviceSeconds: number;
  traffic: { eastbound: HomeTraffic | null; westbound: HomeTraffic | null };
  skyline: HomeSkyline | null;
  showers: HomeShowers | null;
};
