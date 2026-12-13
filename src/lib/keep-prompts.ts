/**
 * "Keep this" prompts shown after a rider's first answer: save the trip as
 * their commute, or add Nalu to the Home Screen. Pure rules live here so the
 * show / don't-show decisions are testable; screens only render the result.
 * At most one prompt is ever picked.
 */
import {
  findByKind,
  hasValidCoordinates,
  makeSavedPlace,
  upsertPlace,
  type SavedPlace,
} from "@/lib/places/saved-places";
import { isSamePlace } from "@/lib/link-trip";

export const DISMISS_DAYS = 14;
export const VISITS_KEY = "nalu-visits-v1";
export const INSTALL_DISMISSED_KEY = "nalu-install-dismissed-v1";
export const SAVE_DISMISSED_KEY = "nalu-keep-dismissed-v1";
const VISIT_COUNTED_KEY = "nalu-visit-counted-v1";

export type KeepPrompt = "save" | "install" | null;

/** True while a "Not now" from `dismissedAt` (ms since epoch, 0 = never) still holds. */
export function dismissedRecently(dismissedAt: number, now: number): boolean {
  return (
    Number.isFinite(dismissedAt) && dismissedAt > 0 && now - dismissedAt < DISMISS_DAYS * 86_400_000
  );
}

type Point = { lat: number | null; lon: number | null };

/** A phone location fix this rough could be the wrong building. */
export const MAX_START_ACCURACY_M = 50;

export type StartInfo = {
  /** The start is a stand-in from a link or picker, not the rider's own place. */
  standIn?: boolean | undefined;
  name?: string | null | undefined;
  accuracyM?: number | null | undefined;
};

/**
 * What to call the start in the prompt. A typed, searched or picked start has
 * its own name. A GPS start is "where you are now", offered only for a sharp
 * fix (a number, 50 m or better). Anything else (no name, no accuracy) is not offered.
 */
export function startLabel(start: StartInfo): { label: string; gps: boolean } | null {
  if (start.standIn) return null;
  const name = start.name?.trim();
  if (name) return { label: name, gps: false };
  const accuracy = start.accuracyM;
  if (typeof accuracy === "number" && Number.isFinite(accuracy) && accuracy <= MAX_START_ACCURACY_M)
    return { label: "where you are now", gps: true };
  return null;
}

/**
 * The trip can be kept as Home -> Work only when there is no saved Home or Work
 * yet, both ends have exact coordinates, they are different places, and the trip
 * runs start -> destination as the rider set it (not the Work -> Home toggle).
 */
export function canOfferSave(input: {
  places: SavedPlace[];
  from: Point;
  to: Point;
  reversed: boolean;
  start: StartInfo;
  /** The destination is a tapped transit stop: a stop isn't a workplace. */
  destIsTappedStop: boolean;
  /** Signed-in riders: places have finished syncing (never offer while loading). */
  placesSyncReady: boolean;
  dismissedAt: number;
  now: number;
}): boolean {
  if (!input.placesSyncReady || input.destIsTappedStop) return false;
  // A picker or link start is a stand-in (a transit center), never the rider's Home.
  if (input.start.standIn) return false;
  if (!startLabel(input.start)) return false;
  if (findByKind(input.places, "home") || findByKind(input.places, "work")) return false;
  if (input.reversed) return false;
  if (!hasValidCoordinates(input.from) || !hasValidCoordinates(input.to)) return false;
  if (isSamePlace(input.from, input.to)) return false;
  return !dismissedRecently(input.dismissedAt, input.now);
}

/** Home Screen suggestion: second visit or later, not installed, not dismissed in the last 14 days. */
export function canOfferInstall(input: {
  visits: number;
  installed: boolean;
  dismissedAt: number;
  now: number;
}): boolean {
  if (input.installed) return false;
  if (input.visits < 2) return false;
  return !dismissedRecently(input.dismissedAt, input.now);
}

/** One prompt at a time: saving the commute first, the Home Screen suggestion after. */
export function pickKeepPrompt(input: {
  answerReady: boolean;
  tripUnderWay: boolean;
  save: boolean;
  install: boolean;
}): KeepPrompt {
  if (!input.answerReady || input.tripUnderWay) return null;
  if (input.save) return "save";
  if (input.install) return "install";
  return null;
}

/**
 * The saved-places list with this trip's start as Home and its destination as
 * Work, at the exact coordinates. Returns null (nothing to write) if a Home or
 * Work already exists: saved places are never overwritten.
 */
export function placesWithCommute(
  places: SavedPlace[],
  from: { lat: number; lon: number; name?: string },
  to: { lat: number; lon: number; name: string; address?: string },
  now = new Date().toISOString(),
): SavedPlace[] | null {
  if (findByKind(places, "home") || findByKind(places, "work")) return null;
  const name = to.name.trim() || "Work";
  // A named start is saved under the name shown; a GPS fix has no name worth keeping.
  const homeName = from.name?.trim() || "Home";
  let next = upsertPlace(
    places,
    makeSavedPlace(
      { kind: "home", name: homeName, address: homeName, lat: from.lat, lon: from.lon },
      now,
    ),
    now,
  );
  next = upsertPlace(
    next,
    makeSavedPlace(
      { kind: "work", name, address: to.address?.trim() || name, lat: to.lat, lon: to.lon },
      now,
    ),
    now,
  );
  return next;
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* private mode: the prompt may show again */
  }
}

export function readDismissedAt(key: string): number {
  return Number(read(key) ?? "0");
}
export function markDismissed(key: string) {
  write(key, String(Date.now()));
}

/**
 * Counts this visit once per browser session and returns the total so far
 * (1 on a phone's first visit). Safe to call from several components.
 */
export function countVisit(): number {
  let counted = false;
  try {
    counted = window.sessionStorage.getItem(VISIT_COUNTED_KEY) === "1";
    if (!counted) window.sessionStorage.setItem(VISIT_COUNTED_KEY, "1");
  } catch {
    /* no session storage: count every call */
  }
  const before = Number(read(VISITS_KEY) ?? "0") || 0;
  if (counted) return Math.max(before, 1);
  const next = before + 1;
  write(VISITS_KEY, String(next));
  return next;
}

export function isInstalledApp(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}
export function isIosDevice(): boolean {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes("Mac") && navigator.maxTouchPoints > 1);
}
