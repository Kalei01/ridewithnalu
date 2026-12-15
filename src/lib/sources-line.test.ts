import { describe, expect, it } from "vitest";
import { sourcesParts } from "./sources-line";

const NOW = 1_000_000_000_000;

describe("sourcesParts", () => {
  it("names age, TomTom and the timetables", () => {
    expect(
      sourcesParts({ checkedAt: NOW - 3 * 60_000 - 5_000, nowMs: NOW, driveProvider: "tomtom" }),
    ).toEqual(["Checked 3 min ago", "TomTom traffic", "TheBus & Skyline timetables"]);
  });
  it("says just now under a minute, and names Mapbox when it is the source", () => {
    expect(sourcesParts({ checkedAt: NOW - 20_000, nowMs: NOW, driveProvider: "mapbox" })[0]).toBe(
      "Checked just now",
    );
    expect(sourcesParts({ checkedAt: null, nowMs: NOW, driveProvider: "mapbox" })).toEqual([
      "Mapbox route estimate",
      "TheBus & Skyline timetables",
    ]);
  });
  it("drops the timetables when there is no transit part", () => {
    expect(
      sourcesParts({ checkedAt: null, nowMs: NOW, driveProvider: "tomtom", hasTransit: false }),
    ).toEqual(["TomTom traffic"]);
  });
  it("calls a later-departure drive time a forecast", () => {
    expect(
      sourcesParts({ checkedAt: null, nowMs: 0, driveProvider: "tomtom", forecast: true }),
    ).toContain("TomTom traffic forecast");
  });
});
