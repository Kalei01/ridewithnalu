import { describe, expect, it } from "vitest";
import {
  ALA_MOANA,
  DOWNTOWN,
  HNL_AIRPORT,
  UH_MANOA,
  WAIKIKI,
} from "@/components/guides/destinations";
import { KAPOLEI_POINT } from "@/lib/commute-model";
import { parseSharedDestination, parseSharedStart } from "@/lib/share-trip";
import {
  PICKER_AREAS,
  PICKER_DESTINATIONS,
  inlineAnswerRef,
  parsePickerPair,
  pickerHref,
} from "./commute-picker";
import { normalizeRef } from "@/lib/ref-source";

describe("picker lists are exact", () => {
  it("areas are exactly this table (GTFS stop id, real spot, coordinates read from the stops table)", () => {
    expect(
      PICKER_AREAS.map((a) => [a.id, a.stopId ?? null, a.label, a.spot, a.lat, a.lon]),
    ).toEqual([
      ["kapolei", null, "Kapolei", "Kapolei", KAPOLEI_POINT.lat, KAPOLEI_POINT.lon],
      ["ewa-beach", "4202", "ʻEwa Beach TC", "ʻEwa Beach Transit Center", 21.315235, -158.011918],
      ["waipahu", "4420", "Waipahu TC", "Waipahu Transit Center", 21.384941, -158.004413],
      ["mililani", "4418", "Mililani TC", "Mililani Transit Center", 21.453461, -158.007639],
      [
        "pearl-highlands",
        "10053",
        "Pearl Highlands",
        "Pearl Highlands station",
        21.39669,
        -157.979855,
      ],
      ["kalihi", "4523", "Kalihi TC", "Kalihi Transit Center", 21.334465, -157.887741],
      ["town", "2288", "Alapai (Town)", "Alapai Transit Center", 21.304159, -157.853321],
    ]);
  });
  it("destinations reuse the existing constants and nothing else", () => {
    expect(PICKER_DESTINATIONS.map((d) => [d.id, d.lat, d.lon])).toEqual(
      [
        ["downtown", DOWNTOWN],
        ["ala-moana", ALA_MOANA],
        ["waikiki", WAIKIKI],
        ["uh-manoa", UH_MANOA],
        ["airport", HNL_AIRPORT],
      ].map(([id, d]) => [id, (d as typeof DOWNTOWN).lat, (d as typeof DOWNTOWN).lon]),
    );
  });
  it("ids are unique and no area sits on a destination", () => {
    expect(new Set(PICKER_AREAS.map((a) => a.id)).size).toBe(PICKER_AREAS.length);
    for (const a of PICKER_AREAS)
      for (const d of PICKER_DESTINATIONS) expect(parsePickerPair(a.id, d.id)).not.toBeNull();
  });
});

describe("parsePickerPair (endpoint validation)", () => {
  it("accepts a listed pair", () => {
    expect(parsePickerPair("mililani", "airport")?.destination.label).toBe("Airport");
  });
  it.each([
    [null, "downtown"],
    ["kapolei", null],
    ["", ""],
    ["gps", "downtown"],
    ["21.3,-157.8", "downtown"],
    ["kapolei", "21.3,-157.8"],
    ["KAPOLEI", "downtown"],
    ["kapolei", "downtown; drop table"],
  ])("refuses %s -> %s", (from, to) => {
    expect(parsePickerPair(from, to)).toBeNull();
  });
});

describe("pickerHref", () => {
  it("carries both ends, Leave now and the ref tag, and the app can read it back", () => {
    const area = PICKER_AREAS[1]!;
    const href = pickerHref(area, DOWNTOWN, "picker-home");
    const search = href.slice(1);
    const params = new URLSearchParams(search);
    expect(params.get("when")).toBe("now");
    expect(params.get("ref")).toBe("picker-home");
    expect(parseSharedDestination(search)).toMatchObject({ lat: DOWNTOWN.lat, lon: DOWNTOWN.lon });
    expect(parseSharedStart(search)).toEqual({ lat: area.lat, lon: area.lon, name: area.spot });
  });
  it("with no area (own location) carries no start", () => {
    const href = pickerHref(null, DOWNTOWN, "picker-guide-hours");
    expect(parseSharedStart(href.slice(1))).toBeNull();
    expect(new URLSearchParams(href.slice(1)).get("ref")).toBe("picker-guide-hours");
  });
  it("ref tags fit the funnel's 32-character rule", () => {
    for (const tag of ["picker-home", "picker-guide-hours", "picker-guide-parking"])
      expect(tag).toMatch(/^[a-z0-9_-]{1,32}$/);
  });
});

describe("parseSharedStart", () => {
  it("ignores off-island or malformed starts", () => {
    expect(parseSharedStart("from=40.7,-74.0")).toBeNull();
    expect(parseSharedStart("from=abc")).toBeNull();
    expect(parseSharedStart("")).toBeNull();
  });
  it("strips markup from the name", () => {
    expect(parseSharedStart("from=21.3,-157.8&fromname=%3Cb%3EHi")?.name).toBe("bHi");
  });
});

describe("inlineAnswerRef", () => {
  it("tags the three picker placements, each a valid funnel ref", () => {
    for (const tag of ["picker-home", "picker-guide-hours", "picker-guide-parking"]) {
      const ref = inlineAnswerRef(tag);
      expect(ref).toBe(`${tag}-inline`);
      expect(ref && ref.length).toBeLessThanOrEqual(32);
      expect(normalizeRef(ref)).toBe(ref);
    }
  });
  it("drops a tag that would not fit instead of cutting it", () => {
    expect(inlineAnswerRef("picker-a-very-long-placement-name")).toBeUndefined();
  });
});
