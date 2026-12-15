import type { DriveTime } from "../drive.functions";
import { inTomtomHours } from "./tomtom-guard";

/** Said instead of "limited right now" after 10 PM, so a planned pause never reads like an outage. */
export const OVERNIGHT_CHECK_NOTE = "Crash and closure checks pause overnight (10 PM–5 AM)";

/** "Crashes and closures checked 12 min ago" (or "just now"), from the incident list's own read time. */
export function incidentAgeNote(
  checkedAt: number | null | undefined,
  nowMs: number,
): string | null {
  if (typeof checkedAt !== "number") return null;
  const minutes = Math.max(0, Math.floor((nowMs - checkedAt) / 60_000));
  return minutes < 1
    ? "Crashes and closures checked just now"
    : `Crashes and closures checked ${minutes} min ago`;
}

/**
 * The one quiet source line when the drive time isn't a normal TomTom answer:
 * what it is, and what is limited as a result. Police reports are mentioned
 * only when some are actually showing. For a TomTom answer whose incident feed was read
 * it says how old that read is.
 */
export function driveSourceNote(
  drive:
    | Pick<DriveTime, "provider" | "incidentsAvailable" | "nearbyIncidents" | "incidentsCheckedAt">
    | null
    | undefined,
  nowMs: number = Date.now(),
): string | null {
  if (!drive) return null;
  const police = (drive.nearbyIncidents ?? []).some((incident) => incident.source === "hpd");
  const tail = police ? "; police reports still show." : ".";
  const blind =
    typeof drive.incidentsCheckedAt === "number"
      ? `${incidentAgeNote(drive.incidentsCheckedAt, nowMs)}, so Nalu won’t call the road clear${tail}`
      : !inTomtomHours(nowMs)
        ? `${OVERNIGHT_CHECK_NOTE}${tail}`
        : `Crash alerts are limited right now${tail}`;
  if (drive.provider === "mapbox") return `Drive time is estimated. ${blind}`;
  if (drive.incidentsAvailable === false) return blind;
  return incidentAgeNote(drive.incidentsCheckedAt, nowMs);
}
