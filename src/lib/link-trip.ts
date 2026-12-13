/**
 * A trip opened from a link (a guide's destination button, the home page's live
 * card, a shared link) must show an answer with nothing asked first. This file
 * holds the small, testable pieces: which screen shows while the start point is
 * found, the quick start points when location isn't available, and the rule that
 * other questions wait until a later visit.
 */

import { ALA_MOANA, HNL_AIRPORT, UH_MANOA, WAIKIKI } from "@/components/guides/destinations";
import { KAPOLEI_POINT } from "@/lib/commute-model";

export type LinkTripStatus = "pending" | "needs-start" | "done";

export type LinkTripEvent =
  /** The rider picked or searched a start, and the trip is being built. */
  | "start-chosen"
  /** The trip was built (from a located or a picked start). */
  | "built"
  /** The located start is the destination itself: there is no trip, nothing more to ask. */
  | "same-place"
  /** Building the trip failed: ask for a start again. */
  | "failed"
  /** Location is unavailable (no support, denied, error): ask for a start unless one was already taken. */
  | "location-unavailable"
  /** Location never answered in time: ask for a start only if we are still waiting. */
  | "gave-up";

/** The next link-trip status after something happens. `startTaken`: a start is already being used. */
export function nextLinkStatus(
  status: LinkTripStatus,
  event: LinkTripEvent,
  startTaken: boolean,
): LinkTripStatus {
  switch (event) {
    case "start-chosen":
      return "pending";
    case "built":
    case "same-place":
      return "done";
    case "failed":
      return "needs-start";
    case "location-unavailable":
      return startTaken ? status : "needs-start";
    case "gave-up":
      return status === "pending" && !startTaken ? "needs-start" : status;
  }
}

/**
 * What the rider sees for a link-opened trip:
 * - "locating": the destination and "checking" rows while we find where they are
 * - "pick-start": location isn't available, so ask where they're starting (quick picks + search)
 * - "none": normal screens (no link, a trip already under way, or the trip is built)
 */
export function linkTripScreen(input: {
  hasLink: boolean;
  tripUnderWay: boolean;
  status: LinkTripStatus;
}): "none" | "locating" | "pick-start" {
  if (!input.hasLink || input.tripUnderWay || input.status === "done") return "none";
  return input.status === "needs-start" ? "pick-start" : "locating";
}

export type StartPick = { name: string; address: string; lat: number; lon: number };

/**
 * Starting points for a rider who can't share location. Every coordinate is one
 * already in the repo and tied to a named place (a guide destination, a bus
 * stop at the spot, or Nalu's own Kapolei point). `address` says what the point is.
 */
export const START_PICKS: StartPick[] = [
  { name: "Kapolei", address: "Kapolei (Nalu's Kapolei point)", ...KAPOLEI_POINT },
  {
    name: "Ala Moana Center",
    address: "Bus stop at Ala Moana Center",
    lat: ALA_MOANA.lat,
    lon: ALA_MOANA.lon,
  },
  { name: "Waikīkī", address: "Kūhiō Ave + Seaside Ave", lat: WAIKIKI.lat, lon: WAIKIKI.lon },
  { name: "UH Mānoa", address: "Maile Way + University Ave", lat: UH_MANOA.lat, lon: UH_MANOA.lon },
  {
    name: "Honolulu airport (HNL)",
    address: "Lelepaua Skyline station",
    lat: HNL_AIRPORT.lat,
    lon: HNL_AIRPORT.lon,
  },
];

/** True when a start is within ~150 m of the destination: there is no trip to plan. */
export function isSamePlace(
  from: { lat: number; lon: number },
  to: { lat: number; lon: number },
): boolean {
  const apart = Math.hypot(
    (from.lat - to.lat) * 111_000,
    (from.lon - to.lon) * 111_000 * Math.cos((from.lat * Math.PI) / 180),
  );
  return apart < 150;
}

/**
 * Whether the "include driving" answer came from the link rather than the rider.
 * Only the link default sets it; any answer the rider gives clears it.
 */
export function accessIsLinkDefault(source: "link-default" | "rider-chose"): boolean {
  return source === "link-default";
}

/** The "Planned with a car" note shows only while the car answer is the link's own default. */
export function showCarDefaultNote(input: {
  fromLinkDefault: boolean;
  access: string | null;
}): boolean {
  return input.fromLinkDefault && input.access === "vehicle";
}

/** How long "Checking…" waits for location before the way out becomes a clear button. */
export const SLOW_LOCATION_MS = 5000;
/** If location never answers at all, the picker opens by itself after this. */
export const LOCATION_GIVE_UP_MS = 18_000;

const VISIT_KEY = "nalu-link-trip-visit";

/** Remember (for this visit only) that the rider arrived on a trip link. */
export function markLinkTripVisit() {
  try {
    window.sessionStorage.setItem(VISIT_KEY, "1");
  } catch {
    /* private mode */
  }
}

/**
 * True when this visit opened on a trip link. The alerts question and the email
 * question hold off for the visit; both ask on a later open instead.
 */
export function isLinkTripVisit(): boolean {
  try {
    return typeof window !== "undefined" && window.sessionStorage.getItem(VISIT_KEY) === "1";
  } catch {
    return false;
  }
}
