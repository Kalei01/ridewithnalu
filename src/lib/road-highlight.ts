/**
 * Finds the stretch of road a traffic report sits on, from road lines already on
 * the map. Pure geometry: it never invents a road where none is close, and it
 * keeps a freeway report on the freeway (and a street report off it).
 */
export type LngLat = [number, number];
export type Road = { line: LngLat[]; freeway: boolean };

/** A report farther than this from every suitable road gets no line. */
const SNAP_M = 60;
/** At an intersection, streets this much farther than the closest one count too. */
const BOTH_M = 20;
/** On a freeway only the closest carriageway counts (the other side is farther than this). */
const SAME_SIDE_M = 8;
/** How far along the road the highlight runs, each way from the report. */
const REACH_M = 350;
const STEP_M = 20;
/** Pieces of one road, cut at tile or speed boundaries, start this close to each other. */
const JOIN_M = 6;

export function roadStretch(
  roads: Road[],
  at: { lat: number; lon: number; freeway: boolean },
  reachM = REACH_M,
): LngLat[][] {
  const kx = 111_320 * Math.cos((at.lat * Math.PI) / 180);
  const ky = 110_540;
  const between = (a: LngLat, b: LngLat) => Math.hypot((a[0] - b[0]) * kx, (a[1] - b[1]) * ky);
  const here: LngLat = [at.lon, at.lat];
  const box = (reachM + 100) / ky;
  // Walk only the roads that pass nearby, in short steps so long segments are measured fairly.
  const near = roads
    .filter(
      (r) =>
        r.freeway === at.freeway &&
        r.line.some((p, i) => {
          const q = r.line[i + 1] ?? p;
          return (
            Math.min(p[0], q[0]) - box * 1.1 <= at.lon &&
            Math.max(p[0], q[0]) + box * 1.1 >= at.lon &&
            Math.min(p[1], q[1]) - box <= at.lat &&
            Math.max(p[1], q[1]) + box >= at.lat
          );
        }),
    )
    .map((r) => {
      const points: LngLat[] = [];
      for (let i = 0; i + 1 < r.line.length; i += 1) {
        const a = r.line[i]!;
        const b = r.line[i + 1]!;
        const steps = Math.max(1, Math.ceil(between(a, b) / STEP_M));
        for (let s = 0; s < steps; s += 1)
          points.push([a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps]);
      }
      const last = r.line[r.line.length - 1];
      if (last) points.push(last);
      return { points, closest: Math.min(Infinity, ...points.map((p) => between(p, here))) };
    });
  const nearest = Math.min(Infinity, ...near.map((r) => r.closest));
  if (nearest > SNAP_M) return [];
  const chosen = new Set(
    near.filter((r) => r.closest <= nearest + (at.freeway ? SAME_SIDE_M : BOTH_M)),
  );
  // Follow the same road on into its next pieces.
  for (let grew = true; grew;) {
    grew = false;
    const ends = [...chosen].flatMap((r) => [r.points[0]!, r.points[r.points.length - 1]!]);
    for (const r of near) {
      if (chosen.has(r)) continue;
      const own = [r.points[0]!, r.points[r.points.length - 1]!];
      if (own.some((p) => ends.some((e) => between(p, e) <= JOIN_M))) {
        chosen.add(r);
        grew = true;
      }
    }
  }
  const out: LngLat[][] = [];
  for (const r of chosen) {
    let run: LngLat[] = [];
    for (const p of [...r.points, null]) {
      if (p && between(p, here) <= reachM) run.push(p);
      else {
        if (run.length > 1) out.push(run);
        run = [];
      }
    }
  }
  return out;
}
