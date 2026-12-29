/**
 * Shared by the traffic page and the Browse card. Pure: no imports, so nothing
 * from the server side reaches the browser.
 */
export type TrafficKind =
  "collision" | "stalled" | "closure" | "signal" | "driver" | "complaint" | "other";

export type TrafficReport = {
  id: string;
  kind: TrafficKind;
  label: string;
  /** "H-1 eastbound at the Pali off-ramp" / "Kuhio Avenue". */
  place: string;
  area: string | null;
  /** A landmark the police noted ("Lowes Iwilei"), when they noted one. */
  near?: string;
  freeway: boolean;
  atMs: number;
  /** Where to draw it. Only when we could place the report itself; `exact` false means nearby. */
  spot?: { lat: number; lon: number; radiusM: number; exact: boolean };
  /** Middle of the police district. For ordering by nearness only: never drawn or measured aloud. */
  zone?: { lat: number; lon: number };
};

export type TrafficNow = {
  /** False means "unknown": never "all clear". */
  checked: boolean;
  /** When the reports shown were read from the city's feed. */
  checkedAtMs: number;
  /** Now, for "x min ago". */
  nowMs: number;
  /** Time of the newest police report of any kind, as proof of how current the feed is. */
  newestMs: number | null;
  /** The latest read failed and an earlier one is being shown. */
  stale: boolean;
  reports: TrafficReport[];
};

export const RECENT_MS = 90 * 60_000;
/** With no new report of any kind for this long, "no accidents" can't be claimed. */
const QUIET_MS = 45 * 60_000;

/** About a driver or a complaint rather than something on the road. */
export const isDriverReport = (r: { kind: TrafficKind }) =>
  r.kind === "driver" || r.kind === "complaint";

export const clock = (ms: number) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: "Pacific/Honolulu",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ms));

export function ago(ms: number, now: number) {
  const minutes = Math.max(0, Math.round((now - ms) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} hr${rest ? ` ${rest} min` : ""} ago`;
}

export function trafficHeadline(data: TrafficNow): string {
  if (!data.checked)
    return "We can’t get current police reports right now. That doesn’t mean the roads are clear.";
  const accidents = data.reports.filter(
    (r) => r.kind === "collision" && data.nowMs - r.atMs <= RECENT_MS,
  ).length;
  if (data.stale)
    return accidents > 0
      ? `Last available police reports: ${accidents} ${accidents === 1 ? "accident" : "accidents"} in the last 90 minutes.`
      : "We couldn’t update police reports. That doesn’t mean the roads are clear.";
  if (accidents > 0)
    return `${accidents} ${accidents === 1 ? "accident" : "accidents"} reported in the last 90 minutes.`;
  if (data.newestMs === null || data.nowMs - data.newestMs > QUIET_MS)
    return `No new police reports${data.newestMs === null ? "" : ` since ${clock(data.newestMs)}`}, so we can’t tell what’s happening now.`;
  return "No accidents in police reports from the last 90 minutes.";
}

const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Straight-line miles between two points. */
export function milesBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const h =
    Math.sin(toRad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(toRad(b.lon - a.lon) / 2) ** 2;
  return 2 * 3958.8 * Math.asin(Math.sqrt(h));
}

/** Display spelling for the police feed's plain-text place names. Never used for lookups. */
const SPELLINGS: Array<[string, string]> = [
  ["Aina Haina", "ʻĀina Haina"],
  ["Aiea", "ʻAiea"],
  ["Ewa", "ʻEwa"],
  ["Haleiwa", "Haleʻiwa"],
  ["Kakaako", "Kakaʻako"],
  ["Kaimuki", "Kaimukī"],
  ["Kaneohe", "Kāneʻohe"],
  ["Manoa", "Mānoa"],
  ["Mccully", "McCully"],
  ["Nanakuli", "Nānākuli"],
  ["Nuuanu", "Nuʻuanu"],
  ["Waianae", "Waiʻanae"],
  ["Waikiki", "Waikīkī"],
];

export const localSpelling = (value: string) =>
  SPELLINGS.reduce(
    (out, [plain, local]) => out.replace(new RegExp(`\\b${plain}\\b`, "g"), local),
    value,
  );

type Point = { lat: number; lon: number };

/** Nearest first (by the report's spot, else its police district); unplaceable ones last. */
export function byNearest(reports: TrafficReport[], me: Point): TrafficReport[] {
  const miles = (r: TrafficReport) => {
    const at = r.spot ?? r.zone;
    return at ? milesBetween(me, at) : Number.POSITIVE_INFINITY;
  };
  return [...reports].sort((a, b) => miles(a) - miles(b) || b.atMs - a.atMs);
}
