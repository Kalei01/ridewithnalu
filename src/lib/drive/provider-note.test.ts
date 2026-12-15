import { expect, it } from "vitest";
import { driveSourceNote, incidentAgeNote } from "./provider-note";

const DAY = Date.UTC(2026, 11, 14, 18, 0); // 8 AM HST
const NIGHT = Date.UTC(2026, 11, 15, 9, 0); // 11 PM HST

const police = [{ source: "hpd" as const, description: "x", road: null, delayMinutes: null }];

it("says nothing for a normal TomTom answer", () => {
  expect(driveSourceNote({ provider: "tomtom", incidentsAvailable: true })).toBeNull();
  expect(driveSourceNote(null)).toBeNull();
});

it("is honest about the fallback and mentions police reports only when some show", () => {
  expect(driveSourceNote({ provider: "mapbox", incidentsAvailable: false }, DAY)).toBe(
    "Drive time is estimated. Crash alerts are limited right now.",
  );
  expect(
    driveSourceNote(
      { provider: "mapbox", incidentsAvailable: false, nearbyIncidents: police },
      DAY,
    ),
  ).toBe("Drive time is estimated. Crash alerts are limited right now; police reports still show.");
  expect(driveSourceNote({ provider: "tomtom", incidentsAvailable: false }, DAY)).toBe(
    "Crash alerts are limited right now.",
  );
});

it("after 10 PM the pause is said as a pause, not an outage", () => {
  expect(driveSourceNote({ provider: "tomtom", incidentsAvailable: false }, NIGHT)).toBe(
    "Crash and closure checks pause overnight (10 PM–5 AM).",
  );
});

it("shows how old the incident read is, and refuses to call the road clear on an old one", () => {
  expect(incidentAgeNote(DAY - 12 * 60_000, DAY)).toBe("Crashes and closures checked 12 min ago");
  expect(
    driveSourceNote(
      { provider: "tomtom", incidentsAvailable: true, incidentsCheckedAt: DAY - 7 * 60_000 },
      DAY,
    ),
  ).toBe("Crashes and closures checked 7 min ago");
  expect(
    driveSourceNote(
      { provider: "tomtom", incidentsAvailable: false, incidentsCheckedAt: DAY - 25 * 60_000 },
      DAY,
    ),
  ).toBe("Crashes and closures checked 25 min ago, so Nalu won’t call the road clear.");
});
