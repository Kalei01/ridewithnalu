/**
 * Where a report is, only when the report itself can be placed. No guessing from
 * the police district: a circle miles from the real spot is worse than no map.
 */
import { placeHpdAddress, type GeoDeps } from "./drive/hpd-geolocate";
import { placeOnFreeway } from "./drive/hpd-freeways";
import { freewayReference, type PlacedInput } from "./traffic-now";
import type { TrafficReport } from "./traffic-view";

/** About a city block, so a map never points at one house. */
const round = (value: number) => Math.round(value * 1000) / 1000;

export async function trafficSpot(
  report: PlacedInput,
  deps: GeoDeps,
  budget: { left: number },
): Promise<TrafficReport["spot"]> {
  const reference =
    (report.location ? freewayReference(report.location) : null) ??
    freewayReference(report.address);
  if (reference) {
    const found = reference.lookup ? placeOnFreeway(reference.lookup) : null;
    if (!found || found.match !== "exit") return undefined;
    return {
      ...found.point,
      radiusM: found.verified || found.accurate ? 150 : 800,
      exact: found.verified,
    };
  }
  // A freeway named some other way has no known spot along it.
  if (report.freeway) return undefined;
  // No district is passed, so an address that can't be found stays unplaced.
  const { geo } = await placeHpdAddress(report.address, null, deps, budget);
  if (!geo || (geo.how !== "intersection" && geo.how !== "address")) return undefined;
  return { lat: round(geo.point.lat), lon: round(geo.point.lon), radiusM: 300, exact: false };
}
