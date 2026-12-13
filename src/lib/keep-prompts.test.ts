import { describe, expect, it } from "vitest";
import {
  DISMISS_DAYS,
  canOfferInstall,
  startLabel,
  canOfferSave,
  dismissedRecently,
  pickKeepPrompt,
  placesWithCommute,
} from "./keep-prompts";
import { makeSavedPlace, mergeSavedPlaces } from "./places/saved-places";

const NOW = Date.UTC(2026, 11, 13);
const DAY = 86_400_000;
const kapolei = { lat: 21.335, lon: -158.05 };
const town = { lat: 21.307, lon: -157.858 };

describe("save prompt", () => {
  const base = {
    places: [],
    from: kapolei,
    to: town,
    reversed: false,
    start: { name: "Kapolei Library" },
    destIsTappedStop: false,
    placesSyncReady: true,
    dismissedAt: 0,
    now: NOW,
  };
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

describe("start label and GPS accuracy", () => {
  const base = {
    places: [],
    from: kapolei,
    to: town,
    reversed: false,
    start: {},
    destIsTappedStop: false,
    placesSyncReady: true,
    dismissedAt: 0,
    now: NOW,
  };
  it("a named start is shown by its name, no accuracy check", () => {
    expect(startLabel({ name: " Kapolei Library ", accuracyM: 900 })).toEqual({
      label: "Kapolei Library",
      gps: false,
    });
  });
  it("a GPS start is offered only with a number at 50 m or better", () => {
    expect(startLabel({ accuracyM: 50 })).toEqual({ label: "where you are now", gps: true });
    expect(startLabel({ accuracyM: 51 })).toBeNull();
    expect(startLabel({ accuracyM: null })).toBeNull();
    expect(startLabel({})).toBeNull();
    expect(canOfferSave({ ...base, start: { accuracyM: 30 } })).toBe(true);
    expect(canOfferSave({ ...base, start: { accuracyM: 120 } })).toBe(false);
  });
  it("hides for a tapped transit stop and while places are syncing", () => {
    const named = { ...base, start: { name: "Home St" } };
    expect(canOfferSave({ ...named, destIsTappedStop: true })).toBe(false);
    expect(canOfferSave({ ...named, placesSyncReady: false })).toBe(false);
  });
});

describe("merging account and phone places", () => {
  it("keeps one Home and one Work, the newer of each", () => {
    const mk = (id: string, kind: "home" | "work", updatedAt: string) => ({
      ...makeSavedPlace({ id, kind, name: id, address: id, ...kapolei }),
      updatedAt,
    });
    const merged = mergeSavedPlaces(
      [mk("old-home", "home", "2026-01-01T00:00:00Z"), mk("w1", "work", "2026-03-01T00:00:00Z")],
      [mk("new-home", "home", "2026-02-01T00:00:00Z"), mk("w2", "work", "2026-02-01T00:00:00Z")],
    );
    expect(merged.map((p) => p.id)).toEqual(["new-home", "w1"]);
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
    const next = placesWithCommute(
      [],
      { ...kapolei, name: "Kapolei Library" },
      { ...town, name: "Downtown Honolulu" },
    );
    expect(next?.map((p) => [p.kind, p.name, p.address, p.lat, p.lon])).toEqual([
      ["home", "Kapolei Library", "Kapolei Library", kapolei.lat, kapolei.lon],
      ["work", "Downtown Honolulu", "Downtown Honolulu", town.lat, town.lon],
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
