import { describe, expect, it } from "vitest";
import { parseSharedDestination, parseSharedTiming } from "@/lib/share-trip";
import { normalizeRef, refFromUrl } from "@/lib/ref-source";
import { ALA_MOANA, DOWNTOWN, HNL_AIRPORT, UH_MANOA, WAIKIKI, tripHref } from "./destinations";

describe("tripHref", () => {
  it("keeps the old one-argument form: only the destination", () => {
    const href = tripHref(DOWNTOWN);
    expect(href.startsWith("/?")).toBe(true);
    expect(href).not.toContain("ref=");
    expect(href).not.toContain("when=");
  });

  it.each([DOWNTOWN, ALA_MOANA, WAIKIKI, UH_MANOA, HNL_AIRPORT])(
    "$name opens the same place with a guide tag and Leave now",
    (place) => {
      const search = tripHref(place, { ref: "guide-parking", when: "now" }).slice(1);
      expect(parseSharedDestination(search)).toEqual({
        lat: place.lat,
        lon: place.lon,
        name: place.name,
      });
      expect(parseSharedTiming(search)).toEqual({ mode: "leave-now" });
      expect(refFromUrl(search)).toBe("guide-parking");
    },
  );

  it("uses link tags the funnel accepts", () => {
    expect(normalizeRef("guide-parking")).toBe("guide-parking");
    expect(normalizeRef("guide-hours")).toBe("guide-hours");
  });
});
