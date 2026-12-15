/**
 * The react-query key for a drive-time lookup. The trip screen's query and the early prefetch
 * (startDriveLookup) must share it exactly, so the prefetch fills the cache the screen reads.
 * ["drive", ...] is also the prefix the refresh buttons invalidate.
 */
export const driveQueryKey = (
  from: { lat: number | null; lon: number | null },
  to: { lat: number | null; lon: number | null },
) => ["drive", from.lat, from.lon, to.lat, to.lon] as const;
