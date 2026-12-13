/**
 * A trip opened from a link (a guide's destination button, the home page's live
 * card, a shared link) must show an answer with nothing asked first. This file
 * holds the small, testable pieces: which screen shows while the start point is
 * found, the quick start points when location isn't available, and the rule that
 * other questions wait until a later visit.
 */

export type LinkTripStatus = "pending" | "needs-start" | "done";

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

/** Common Oʻahu starting points for a rider who can't share location. Coordinates at the town center or main entrance. */
export const START_PICKS: StartPick[] = [
  { name: "Kapolei", address: "Ka Makana Aliʻi, Kapolei", lat: 21.3359, lon: -158.0568 },
  { name: "ʻEwa Beach", address: "ʻEwa Beach", lat: 21.3156, lon: -158.0072 },
  { name: "Mililani", address: "Mililani Town Center", lat: 21.4513, lon: -158.0153 },
  { name: "Pearl City", address: "Pearl Ridge Center, Pearl City", lat: 21.3972, lon: -157.9753 },
  {
    name: "Ala Moana Center",
    address: "1450 Ala Moana Blvd, Honolulu",
    lat: 21.2911,
    lon: -157.8435,
  },
  { name: "Waikīkī", address: "Kalākaua Ave, Honolulu", lat: 21.2766, lon: -157.827 },
  { name: "Kailua", address: "Kailua town", lat: 21.3906, lon: -157.7394 },
];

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
