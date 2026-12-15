/**
 * The quiet line under every answer: how old the check is and where it came from.
 * Pure text so the picker answer and the app's verdict say it the same way.
 */
export type SourcesInput = {
  /** When the drive time was read (ms since epoch). */
  checkedAt: number | null;
  nowMs: number;
  driveProvider: "tomtom" | "mapbox";
  /** False for regions or answers with no TheBus/Skyline part. */
  hasTransit?: boolean;
  /** A drive time for a later departure is a traffic forecast, not a live reading. */
  forecast?: boolean;
};

export function checkedAgoText(checkedAt: number, nowMs: number): string {
  const minutes = Math.max(0, Math.floor((nowMs - checkedAt) / 60_000));
  return minutes < 1 ? "Checked just now" : `Checked ${minutes} min ago`;
}

export function sourcesParts(input: SourcesInput): string[] {
  const parts: string[] = [];
  if (input.checkedAt !== null) parts.push(checkedAgoText(input.checkedAt, input.nowMs));
  parts.push(
    input.driveProvider === "mapbox"
      ? "Mapbox route estimate"
      : input.forecast
        ? "TomTom traffic forecast"
        : "TomTom traffic",
  );
  if (input.hasTransit !== false) parts.push("TheBus & Skyline timetables");
  return parts;
}
