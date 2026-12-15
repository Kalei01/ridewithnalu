import {
  ALA_MOANA,
  DOWNTOWN,
  HNL_AIRPORT,
  UH_MANOA,
  WAIKIKI,
  type GuideDestination,
} from "@/components/guides/destinations";
import { KAPOLEI_POINT } from "@/lib/commute-model";
import type { LiveSample } from "./live-sample";
import { isSamePlace } from "@/lib/link-trip";

/**
 * The two-tap picker's fixed lists ("Where are you?" and "Going to?"). Every point is an exact,
 * checkable place: Nalu's own Kapolei point, or a TheBus/Skyline GTFS stop (stop id in the comment,
 * read from the live stops table Dec 13, 2026). Anything not in these lists is refused by the
 * endpoint, so nobody can use the free check to run arbitrary routes.
 */
export type PickerArea = {
  id: string;
  /** The GTFS stop id the point is read from (absent for Nalu's own Kapolei point). */
  stopId?: string;
  /** Short chip text. */
  label: string;
  /** The real spot the point is (small text under the chip label, and the start's name on the trip). */
  spot: string;
  lat: number;
  lon: number;
};

export const PICKER_AREAS: readonly PickerArea[] = [
  { id: "kapolei", label: "Kapolei", spot: "Kapolei", ...KAPOLEI_POINT }, // Nalu's Kapolei point (the home check's start)
  {
    id: "ewa-beach",
    stopId: "4202",
    label: "ʻEwa Beach TC",
    spot: "ʻEwa Beach Transit Center",
    lat: 21.315235,
    lon: -158.011918,
  }, // GTFS 4202
  {
    id: "waipahu",
    stopId: "4420",
    label: "Waipahu TC",
    spot: "Waipahu Transit Center",
    lat: 21.384941,
    lon: -158.004413,
  }, // GTFS 4420
  {
    id: "mililani",
    stopId: "4418",
    label: "Mililani TC",
    spot: "Mililani Transit Center",
    lat: 21.453461,
    lon: -158.007639,
  }, // GTFS 4418
  {
    id: "pearl-highlands",
    stopId: "10053",
    label: "Pearl Highlands",
    spot: "Pearl Highlands station",
    lat: 21.39669,
    lon: -157.979855,
  }, // GTFS 10053
  {
    id: "kalihi",
    stopId: "4523",
    label: "Kalihi TC",
    spot: "Kalihi Transit Center",
    lat: 21.334465,
    lon: -157.887741,
  }, // GTFS 4523
  {
    id: "town",
    stopId: "2288",
    label: "Alapai (Town)",
    spot: "Alapai Transit Center",
    lat: 21.304159,
    lon: -157.853321,
  }, // GTFS 2288
];

export type PickerDestination = GuideDestination & { id: string; label: string };

/** The exact constants from destinations.ts (GTFS stop locations on the street each guide names). */
export const PICKER_DESTINATIONS: readonly PickerDestination[] = [
  { id: "downtown", label: "Downtown", ...DOWNTOWN },
  { id: "ala-moana", label: "Ala Moana", ...ALA_MOANA },
  { id: "waikiki", label: "Waikīkī", ...WAIKIKI },
  { id: "uh-manoa", label: "UH Mānoa", ...UH_MANOA },
  { id: "airport", label: "Airport", ...HNL_AIRPORT },
];

export const areaById = (id: string | null | undefined) =>
  PICKER_AREAS.find((area) => area.id === id) ?? null;
export const destinationById = (id: string | null | undefined) =>
  PICKER_DESTINATIONS.find((dest) => dest.id === id) ?? null;

/** A pair is allowed only when both ids are on the fixed lists and the two are not the same place. */
export function parsePickerPair(
  from: string | null | undefined,
  to: string | null | undefined,
): { area: PickerArea; destination: PickerDestination } | null {
  const area = areaById(from);
  const destination = destinationById(to);
  if (!area || !destination) return null;
  if (isSamePlace(area, destination)) return null;
  return { area, destination };
}

/** The ONE pair already served by the home page's shared Kapolei-to-downtown check. */
export const isSharedCheckPair = (areaId: string, destinationId: string) =>
  areaId === "kapolei" && destinationId === "downtown";

export const pairCacheKey = (areaId: string, destinationId: string) =>
  `commute-now-v1:${areaId}:${destinationId}`;

/**
 * "Open in Nalu" link. With an area it carries that start (from, fromname); with no area
 * (the rider's own location) it carries only the destination and the app plans from where they are.
 */
export function pickerHref(
  area: PickerArea | null,
  destination: GuideDestination,
  ref: string,
): string {
  const params = new URLSearchParams({
    to: `${destination.lat},${destination.lon}`,
    name: destination.name,
    when: "now",
    ref,
  });
  if (area) {
    params.set("from", `${area.lat},${area.lon}`);
    params.set("fromname", area.spot);
  }
  return `/?${params.toString()}`;
}

/**
 * The funnel tag for an answer shown in the page itself (not yet opened in the app):
 * picker-home-inline, picker-guide-hours-inline, picker-guide-parking-inline. The funnel allows
 * 1-32 characters of a-z, 0-9, - and _; a tag that would not fit is dropped, never cut short.
 */
export function inlineAnswerRef(refTag: string): string | undefined {
  const tag = `${refTag}-inline`;
  return /^[a-z0-9_-]{1,32}$/.test(tag) ? tag : undefined;
}

/** What the endpoint returns: an answer, or "closed" outside the hours Nalu checks live traffic. */
export type CommuteNowResponse =
  /** `aged`: the reading is older than 15 minutes (shared 30 min, or the last answer once the day's cap is spent); its real age is on the sample. */
  { state: "ok"; sample: LiveSample; aged?: true } | { state: "closed" };
