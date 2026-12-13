import { describe, expect, it } from "vitest";
import {
  DISMISS_DAYS,
  canOfferInstall,
  canOfferSave,
  dismissedRecently,
  pickKeepPrompt,
  placesWithCommute,
} from "./keep-prompts";
import { makeSavedPlace } from "./places/saved-places";

const NOW = Date.UTC(2026, 11, 13);
const DAY = 86_400_000;
const kapolei = { lat: 21.335, lon: -158.05 };
const town = { lat: 21.307, lon: -157.858 };

describe("save prompt", () => {
  const base = { places: [], from: kapolei, to: town, reversed: false, dismissedAt: 0, now: NOW };
  it("shows for a visitor with no saved Home or Work", () => {
    expect(canOfferSave(base)).toBe(true);
  });
  it("never shows when Home or Work already exists", () => {
    const home = makeSavedPlace({ kind: "home", name: "Home", address: "Home", ...kapolei });
    const work = makeSavedPlace({ kind: "work", name: "Work", address: "Work", ...town });
    expect(canOfferSave({ ...base, places: [home] })).toBe(false);
    expect(canOfferSave({ ...base, places: [work] })).toBe(false);
  });
  it("needs exact coordinates, two different places, and the trip as set", () => {
    expect(canOfferSave({ ...base, from: { lat: null, lon: null } })).toBe(false);
    expect(canOfferSave({ ...base, to: kapolei })).toBe(false);
    expect(canOfferSave({ ...base, reversed: true })).toBe(false);
  });
  it("stays hidden for 14 days after Not now", () => {
    expect(canOfferSave({ ...base, dismissedAt: NOW - 13 * DAY })).toBe(false);
    expect(canOfferSave({ ...base, dismissedAt: NOW - 15 * DAY })).toBe(true);
    expect(DISMISS_DAYS).toBe(14);
    expect(dismissedRecently(0, NOW)).toBe(false);
  });
});

describe("install prompt", () => {
  const base = { visits: 2, installed: false, dismissedAt: 0, now: NOW };
  it("never on the first visit", () => {
    expect(canOfferInstall({ ...base, visits: 1 })).toBe(false);
  });
  it("from the second visit, until installed or dismissed", () => {
    expect(canOfferInstall(base)).toBe(true);
    expect(canOfferInstall({ ...base, installed: true })).toBe(false);
    expect(canOfferInstall({ ...base, dismissedAt: NOW - 3 * DAY })).toBe(false);
    expect(canOfferInstall({ ...base, dismissedAt: NOW - 20 * DAY })).toBe(true);
  });
});

describe("one prompt at a time", () => {
  const on = { answerReady: true, tripUnderWay: false, save: true, install: true };
  it("save wins over install, install follows, never before the answer", () => {
    expect(pickKeepPrompt(on)).toBe("save");
    expect(pickKeepPrompt({ ...on, save: false })).toBe("install");
    expect(pickKeepPrompt({ ...on, save: false, install: false })).toBeNull();
    expect(pickKeepPrompt({ ...on, answerReady: false })).toBeNull();
    expect(pickKeepPrompt({ ...on, tripUnderWay: true })).toBeNull();
  });
});

describe("placesWithCommute", () => {
  it("saves start as Home and destination as Work at exact coordinates", () => {
    const next = placesWithCommute([], kapolei, { ...town, name: "Downtown Honolulu" });
    expect(next?.map((p) => [p.kind, p.name, p.lat, p.lon])).toEqual([
      ["home", "Home", kapolei.lat, kapolei.lon],
      ["work", "Downtown Honolulu", town.lat, town.lon],
    ]);
  });
  it("keeps other saved places and never overwrites Home or Work", () => {
    const gym = makeSavedPlace({
      kind: "gym",
      name: "Gym",
      address: "Gym",
      lat: 21.4,
      lon: -157.9,
    });
    expect(placesWithCommute([gym], kapolei, { ...town, name: "Town" })?.length).toBe(3);
    const home = makeSavedPlace({ kind: "home", name: "Home", address: "Home", ...kapolei });
    expect(placesWithCommute([home], town, { ...kapolei, name: "x" })).toBeNull();
  });
});
