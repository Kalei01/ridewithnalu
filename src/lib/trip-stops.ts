/**
 * The three database lookups that find a trip's transit stops: the rail station nearest the start
 * and the two directional stops near the destination. The destination's lookups need only the
 * destination, so a link trip starts them the moment the page opens, while the phone is still
 * finding where the rider is. Same questions, same answers; only the start moment moves earlier.
 */
export type StopRow = {
  stop_id: string;
  stop_name?: string | null;
  distance_m?: number | string | null;
};
export type Point = { lat: number; lon: number };
type RpcName = "nearest_stop" | "directional_dest_stop";
type RpcResult = { data: StopRow[] | null; error: unknown };
export type StopRpc = (name: RpcName, args: Record<string, unknown>) => PromiseLike<RpcResult>;

export type TripStops = {
  rail: StopRow | undefined;
  out: StopRow | undefined;
  back: StopRow | undefined;
};

const pointKey = (p: Point) => `${p.lat.toFixed(6)},${p.lon.toFixed(6)}`;

export function createTripStopFinder(rpc: StopRpc) {
  const destinations = new Map<string, Promise<Pick<TripStops, "out" | "back">>>();

  function destinationStops(destination: Point): Promise<Pick<TripStops, "out" | "back">> {
    const key = pointKey(destination);
    const known = destinations.get(key);
    if (known) return known;
    const lookup = (async () => {
      const [arriving, boarding] = await Promise.all([
        rpc("directional_dest_stop", {
          p_lat: destination.lat,
          p_lon: destination.lon,
          p_toward_rail: false,
        }),
        rpc("directional_dest_stop", {
          p_lat: destination.lat,
          p_lon: destination.lon,
          p_toward_rail: true,
        }),
      ]);
      for (const result of [arriving, boarding])
        if (result.error) {
          // A failed answer is never remembered: the next ask runs the lookup again.
          destinations.delete(key);
          console.error("Stop lookup error", result.error);
        }
      return { out: arriving.data?.[0], back: boarding.data?.[0] };
    })();
    destinations.set(key, lookup);
    // A lookup that throws (offline) is forgotten too, and the caller still sees the error.
    lookup.catch(() => destinations.delete(key));
    return lookup;
  }

  return {
    /** Start the destination's lookups now, before the start point is known. */
    warmDestination(destination: Point) {
      destinationStops(destination).catch(() => undefined);
    },
    /** Rail station near the start plus the destination's stops, all in parallel. */
    async find(origin: Point, destination: Point): Promise<TripStops> {
      const [station, stops] = await Promise.all([
        rpc("nearest_stop", { p_lat: origin.lat, p_lon: origin.lon, p_rail_only: true }),
        destinationStops(destination),
      ]);
      if (station.error) console.error("Stop lookup error", station.error);
      return { rail: station.data?.[0], ...stops };
    },
  };
}
