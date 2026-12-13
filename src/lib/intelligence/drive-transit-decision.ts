import { activeRegion } from "@/lib/region";
import { formatDriveMinutes } from "../drive/traffic-summary";

/** What the verdict says when the car is out of the picture. */
export const CAR_UNAVAILABLE_TEXT = "Your car isn't available for this trip";

export type DecisionMode = "drive" | "transit";
export type TransitDecisionMode =
  "walk" | "bus" | "rail" | "walk+bus" | "walk+rail" | "rail+bus" | "walk+rail+bus";

export type DecisionQuality = "good" | "limited" | "stale" | "unavailable";
export type DecisionAvailability =
  "available" | "service-unavailable" | "car-unavailable" | "data-error";

export type DecisionModeEstimate = {
  mode: DecisionMode;
  transitMode?: TransitDecisionMode | undefined;
  label?: string | undefined;
  availability: DecisionAvailability;
  quality: DecisionQuality;
  expectedMinutes: number | null;
  leaveTime: number | null;
  arrivalTime: number | null;
  earliestArrival: number | null;
  latestArrival: number | null;
  uncertaintyMinutes: number | null;
  trafficDelayMinutes: number | null;
  majorIncident: boolean;
  railWaitMinutes: number;
  busWaitMinutes: number;
  transferMinutes: number;
  /** Shortest scheduled connection, in minutes. Under TIGHT_CONNECTION_MINUTES is a real risk. */
  tightestConnectionMinutes?: number | null | undefined;
  /** Drive may be present as a reference route while ineligible as a user action. */
  eligible?: boolean | undefined;
  /** Thinner evidence than a full reading (no usual-time baseline or incidents unchecked): never "high" confidence. */
  partialEvidence?: boolean | undefined;
};

export type DriveTransitDecision = {
  state: "drive" | "transit" | "same" | "none" | "uncertain";
  confidence: "high" | "moderate" | "low";
  differenceMinutes: number | null;
  primary: { kind: EvidenceKind; text: string };
  supporting: { kind: EvidenceKind; text: string } | null;
};

export type EvidenceKind =
  | "time_advantage"
  | "traffic_delay"
  | "major_incident"
  | "rail_wait"
  | "bus_wait"
  | "transfer_wait"
  | "arrival_margin"
  | "data_quality"
  | "service_availability";

export type ArrivalDecision = DriveTransitDecision & {
  driveMarginMinutes: number | null;
  transitMarginMinutes: number | null;
};

const evidence = (kind: EvidenceKind, text: string) => ({ kind, text });

/** A scheduled transfer with less slack than this can be missed by a small delay. */
export const TIGHT_CONNECTION_MINUTES = 3;

function hasTightConnection(transit: DecisionModeEstimate): boolean {
  return (
    transit.tightestConnectionMinutes !== null &&
    transit.tightestConnectionMinutes !== undefined &&
    transit.tightestConnectionMinutes < TIGHT_CONNECTION_MINUTES
  );
}

function tightConnectionText(transit: DecisionModeEstimate): string {
  const slack = Math.round(transit.tightestConnectionMinutes ?? 0);
  return slack <= 0
    ? "One connection leaves right as you arrive, so it's easy to miss"
    : `One connection has only ${slack} min to transfer`;
}

/**
 * Provider-neutral drive-vs-transit reasoning.
 *
 * This function intentionally knows nothing about TomTom, GTFS, TheBus,
 * Supabase, React, or UI wording beyond the user-facing reason strings.
 * Providers are converted into DecisionModeEstimate at the adapter boundary.
 */
export function decideDriveVsTransit(
  drive: DecisionModeEstimate,
  transit: DecisionModeEstimate,
  previous: "drive" | "transit" | null = null,
  config: { tossUpMinutes?: number; switchMarginMinutes?: number } = {},
): DriveTransitDecision {
  const tossUp = config.tossUpMinutes ?? 5;
  const switchMargin = config.switchMarginMinutes ?? 3;
  const unavailable = [drive, transit].filter(
    (item) =>
      item.availability !== "available" || (item.mode === "drive" && item.eligible === false),
  );

  if (unavailable.some((item) => item.availability === "data-error")) {
    return {
      state: "uncertain",
      confidence: "low",
      differenceMinutes: null,
      primary: evidence(
        "data_quality",
        `${unavailable.find((item) => item.availability === "data-error")?.mode === "drive" ? "Drive time" : "Transit data"} is unavailable right now`,
      ),
      supporting: null,
    };
  }

  if (unavailable.length === 2) {
    const driveReferenceOnly = drive.eligible === false && transit.availability !== "available";
    return {
      state: "none",
      confidence: "low",
      differenceMinutes: null,
      primary: evidence(
        "service_availability",
        driveReferenceOnly
          ? "No usable transit trip is available right now; Drive is shown as a reference because your car isn't available"
          : "Neither option is available right now",
      ),
      supporting: null,
    };
  }

  if (unavailable.length === 1) {
    const winner: "drive" | "transit" = unavailable[0]?.mode === "drive" ? "transit" : "drive";
    const remaining = winner === "drive" ? drive : transit;

    if (remaining.quality === "stale") {
      return {
        state: "uncertain",
        confidence: "low",
        differenceMinutes: null,
        primary: evidence("data_quality", "The latest travel information is too old to rely on"),
        supporting: null,
      };
    }

    return {
      state: winner,
      confidence:
        remaining.quality === "limited" ? "low" : remaining.partialEvidence ? "moderate" : "high",
      differenceMinutes: null,
      primary: evidence(
        "service_availability",
        winner === "drive"
          ? activeRegion().hasTransit
            ? "There isn't a transit trip you can take right now"
            : "Nalu has driving times here; bus and train times are coming later"
          : CAR_UNAVAILABLE_TEXT,
      ),
      supporting: null,
    };
  }

  if (drive.quality === "stale" || transit.quality === "stale") {
    return {
      state: "uncertain",
      confidence: "low",
      differenceMinutes: null,
      primary: evidence(
        "data_quality",
        `${drive.quality === "stale" ? "Traffic" : "Transit"} information is too old for a reliable comparison`,
      ),
      supporting: null,
    };
  }

  const driveMinutes = drive.expectedMinutes as number;
  const transitMinutes = transit.expectedMinutes as number;
  const difference = Math.round(Math.abs(driveMinutes - transitMinutes));
  const faster: "drive" | "transit" = driveMinutes < transitMinutes ? "drive" : "transit";
  const intervalsOverlap =
    (drive.earliestArrival as number) <= (transit.latestArrival as number) &&
    (transit.earliestArrival as number) <= (drive.latestArrival as number);

  const wideUncertainty =
    Math.max(drive.uncertaintyMinutes ?? 0, transit.uncertaintyMinutes ?? 0) > 15;
  const limitedData = drive.quality === "limited" || transit.quality === "limited";

  if (limitedData && difference < tossUp * 2) {
    return {
      state: "uncertain",
      confidence: "low",
      differenceMinutes: difference,
      primary: evidence("data_quality", "One side doesn't have enough current information yet"),
      supporting: null,
    };
  }

  if (previous && previous !== faster && difference < tossUp + switchMargin) {
    return {
      state: previous,
      confidence: "low",
      differenceMinutes: null,
      primary: evidence(
        "time_advantage",
        "The times are close, so Nalu is keeping the previous call for now",
      ),
      supporting: null,
    };
  }

  if (difference < tossUp) {
    return {
      state: "same",
      confidence: wideUncertainty ? "low" : "moderate",
      differenceMinutes: difference,
      primary: evidence("time_advantage", "They're about the same time"),
      supporting: null,
    };
  }

  let primary = evidence(
    "time_advantage",
    `${faster === "drive" ? "Drive" : (transit.label ?? "Transit")} gets you there about ${formatDriveMinutes(difference)} sooner`,
  );
  let supporting: { kind: EvidenceKind; text: string } | null = null;

  if (faster === "transit" && drive.majorIncident)
    supporting = evidence("major_incident", "There's a reported crash or slowdown on the drive");
  else if (faster === "transit" && (drive.trafficDelayMinutes ?? 0) >= 5)
    supporting = evidence(
      "traffic_delay",
      `Traffic is adding about ${Math.round(drive.trafficDelayMinutes as number)} min to the drive`,
    );
  else if (faster === "drive" && transit.transferMinutes >= 8)
    supporting = evidence(
      "transfer_wait",
      `Changing rides adds about ${Math.round(transit.transferMinutes)} min`,
    );
  else if (faster === "drive" && transit.busWaitMinutes >= 10)
    supporting = evidence(
      "bus_wait",
      `The bus is adding about ${Math.round(transit.busWaitMinutes)} min of waiting`,
    );
  else if (faster === "drive" && transit.railWaitMinutes >= 10)
    supporting = evidence(
      "rail_wait",
      `The next train is adding about ${Math.round(transit.railWaitMinutes)} min`,
    );

  if (faster === "transit" && !supporting && hasTightConnection(transit))
    supporting = evidence("transfer_wait", tightConnectionText(transit));

  if (
    faster === "transit" &&
    drive.majorIncident &&
    (drive.trafficDelayMinutes ?? 0) >= difference
  ) {
    [primary, supporting] = [supporting as typeof primary, primary];
  }

  return {
    state: faster,
    confidence:
      wideUncertainty || intervalsOverlap || drive.partialEvidence || transit.partialEvidence
        ? "moderate"
        : "high",
    differenceMinutes: difference,
    primary,
    supporting,
  };
}

/**
 * Arrival-first reasoning uses the same normalized mode estimates.
 * Feasibility is evaluated before convenience or departure-time tradeoffs.
 */
export function decideDriveVsTransitArrival(
  drive: DecisionModeEstimate,
  transit: DecisionModeEstimate,
  targetSeconds: number,
): ArrivalDecision {
  const driveMargin = drive.arrivalTime === null ? null : (targetSeconds - drive.arrivalTime) / 60;
  const transitMargin =
    transit.arrivalTime === null ? null : (targetSeconds - transit.arrivalTime) / 60;

  const result = (decision: DriveTransitDecision): ArrivalDecision => ({
    ...decision,
    driveMarginMinutes: driveMargin,
    transitMarginMinutes: transitMargin,
  });

  if (drive.availability === "data-error" || transit.availability === "data-error") {
    return result({
      state: "uncertain",
      confidence: "low",
      differenceMinutes: null,
      primary: evidence("data_quality", "One arrival time isn't available right now"),
      supporting: null,
    });
  }

  if (drive.quality === "stale" || transit.quality === "stale") {
    return result({
      state: "uncertain",
      confidence: "low",
      differenceMinutes: null,
      primary: evidence("data_quality", "One arrival time is too old to rely on"),
      supporting: null,
    });
  }

  const driveFeasible = drive.eligible !== false && driveMargin !== null && driveMargin >= 0;
  const transitFeasible = transitMargin !== null && transitMargin >= 0;

  if (
    (drive.quality === "limited" || transit.quality === "limited") &&
    (driveMargin === null || transitMargin === null || Math.abs(driveMargin - transitMargin) < 10)
  ) {
    return result({
      state: "uncertain",
      confidence: "low",
      differenceMinutes: null,
      primary: evidence(
        "data_quality",
        "Future traffic and transit times are too uncertain to compare reliably",
      ),
      supporting: null,
    });
  }

  if (!driveFeasible && !transitFeasible) {
    return result({
      state: "none",
      confidence: "low",
      differenceMinutes: null,
      primary: evidence("arrival_margin", "Neither option is expected to get you there on time"),
      supporting: null,
    });
  }

  if (driveFeasible !== transitFeasible) {
    const winner: "drive" | "transit" = driveFeasible ? "drive" : "transit";
    return result({
      state: winner,
      confidence: "moderate",
      differenceMinutes: null,
      primary: evidence(
        "arrival_margin",
        `${winner === "drive" ? "Drive" : (transit.label ?? "Transit")} is the option that can get you there on time`,
      ),
      supporting: null,
    });
  }

  const driveProtected =
    drive.eligible !== false && (drive.latestArrival ?? Infinity) <= targetSeconds;
  // Transit has no measured late range; its real risk is a tight transfer.
  const transitProtected =
    (transit.latestArrival ?? Infinity) <= targetSeconds && !hasTightConnection(transit);

  if (driveProtected !== transitProtected) {
    const winner: "drive" | "transit" = driveProtected ? "drive" : "transit";
    return result({
      state: winner,
      confidence: "moderate",
      differenceMinutes: null,
      primary: evidence(
        "arrival_margin",
        `${winner === "drive" ? "Drive" : (transit.label ?? "Transit")} still gets you there on time if things run a little late`,
      ),
      supporting: null,
    });
  }

  const later = (drive.leaveTime as number) - (transit.leaveTime as number);
  const earlier = (transit.arrivalTime as number) - (drive.arrivalTime as number);

  if (later >= 0 && earlier >= 0 && (later >= 5 * 60 || earlier >= 5 * 60)) {
    return result({
      state: "drive",
      confidence: "moderate",
      differenceMinutes: Math.round(earlier / 60),
      primary: evidence(
        "arrival_margin",
        "You can leave later and still get there no later by car",
      ),
      supporting: null,
    });
  }

  if (later <= 0 && earlier <= 0 && (-later >= 5 * 60 || -earlier >= 5 * 60)) {
    return result({
      state: "transit",
      confidence: "moderate",
      differenceMinutes: Math.round(-earlier / 60),
      primary: evidence(
        "arrival_margin",
        `You can leave later and still get there no later by ${(transit.label ?? "transit").toLowerCase()}`,
      ),
      supporting: null,
    });
  }

  return result({
    state: "same",
    confidence: driveProtected && transitProtected ? "moderate" : "low",
    differenceMinutes: Math.round(Math.abs(earlier) / 60),
    primary: evidence(
      "arrival_margin",
      "Both can get you there on time; one lets you leave later while the other gets you there sooner",
    ),
    supporting: null,
  });
}
