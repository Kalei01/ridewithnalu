/**
 * Finds the stretch of road a traffic report sits on, from road lines already on
 * the map. Pure geometry: it never invents a road where none is close.
 */
export type LngLat = [number, number];

/** A report farther than this from every road gets no line. */
const SNAP_M = 150;
/** At an intersection, roads this much farther than the closest one count too. */
const BOTH_M = 30;
/** How far along the road the highlight runs, each way from the report. */
const REACH_M = 350;
const STEP_M = 20;

export function roadStretch(lines: LngLat[][], at: { lat: number; lon: number }): LngLat[][] {
  const kx = 111_320 * Math.cos((at.lat * Math.PI) / 180);
  const ky = 110_540;
  const metres = (p: LngLat) => Math.hypot((p[0] - at.lon) * kx, (p[1] - at.lat) * ky);
  // Walk each road in short steps so long straight segments are measured fairly.
  const walked = lines.map((line) => {
    const points: LngLat[] = [];
    for (let i = 0; i + 1 < line.length; i += 1) {
      const a = line[i]!;
      const b = line[i + 1]!;
      const length = Math.hypot((b[0] - a[0]) * kx, (b[1] - a[1]) * ky);
      const steps = Math.max(1, Math.ceil(length / STEP_M));
      for (let s = 0; s < steps; s += 1)
        points.push([a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps]);
    }
    const last = line[line.length - 1];
    if (last) points.push(last);
    return points;
  });
  const closest = walked.map((points) => Math.min(Infinity, ...points.map(metres)));
  const nearest = Math.min(Infinity, ...closest);
  if (nearest > SNAP_M) return [];
  const out: LngLat[][] = [];
  walked.forEach((points, i) => {
    if (closest[i]! > nearest + BOTH_M) return;
    let run: LngLat[] = [];
    for (const p of [...points, null]) {
      if (p && metres(p) <= REACH_M) run.push(p);
      else {
        if (run.length > 1) out.push(run);
        run = [];
      }
    }
  });
  return out;
}
