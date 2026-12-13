import { describe, expect, it, beforeEach, vi } from "vitest";
import {
  START_PICKS,
  accessIsLinkDefault,
  isLinkTripVisit,
  isSamePlace,
  linkTripScreen,
  markLinkTripVisit,
  nextLinkStatus,
  showCarDefaultNote,
} from "./link-trip";
import { parseSharedDestination } from "./share-trip";

describe("linkTripScreen", () => {
  it("shows the destination and checking rows while the start is found", () => {
    expect(linkTripScreen({ hasLink: true, tripUnderWay: false, status: "pending" })).toBe(
      "locating",
    );
  });
  it("asks where the rider is starting when location isn't available", () => {
    expect(linkTripScreen({ hasLink: true, tripUnderWay: false, status: "needs-start" })).toBe(
      "pick-start",
    );
  });
  it("gets out of the way once the trip is built, with no link, or on a trip under way", () => {
    expect(linkTripScreen({ hasLink: true, tripUnderWay: false, status: "done" })).toBe("none");
    expect(linkTripScreen({ hasLink: false, tripUnderWay: false, status: "pending" })).toBe("none");
    expect(linkTripScreen({ hasLink: true, tripUnderWay: true, status: "pending" })).toBe("none");
  });
});

describe("START_PICKS", () => {
  it("are all on Oʻahu (the same bounds shared links use)", () => {
    for (const pick of START_PICKS)
      expect(parseSharedDestination(`?to=${pick.lat},${pick.lon}`), pick.name).not.toBeNull();
  });
  it("pins every coordinate to the exact place it is named for", () => {
    expect(START_PICKS.map((p) => [p.name, p.lat, p.lon])).toEqual([
      ["Kapolei", 21.3358, -158.0798],
      ["Ala Moana Center", 21.289919, -157.844622],
      ["Waikīkī", 21.28041, -157.827239],
      ["UH Mānoa", 21.301841, -157.820555],
      ["Honolulu airport (HNL)", 21.333777, -157.920954],
    ]);
  });
});

describe("isSamePlace", () => {
  const dest = { lat: 21.308645, lon: -157.861772 };
  it("is true within 150 m and false beyond", () => {
    expect(isSamePlace({ lat: 21.3087, lon: -157.8618 }, dest)).toBe(true);
    expect(isSamePlace({ lat: 21.3358, lon: -158.0798 }, dest)).toBe(false);
  });
});

describe("car default note", () => {
  it("the flag is set only for the link default, never for a rider's own answer", () => {
    expect(accessIsLinkDefault("link-default")).toBe(true);
    expect(accessIsLinkDefault("rider-chose")).toBe(false);
  });
  it("shows only while the link default car answer stands", () => {
    expect(showCarDefaultNote({ fromLinkDefault: true, access: "vehicle" })).toBe(true);
    expect(showCarDefaultNote({ fromLinkDefault: false, access: "vehicle" })).toBe(false);
    expect(showCarDefaultNote({ fromLinkDefault: true, access: "bus" })).toBe(false);
    expect(showCarDefaultNote({ fromLinkDefault: true, access: null })).toBe(false);
  });
});

describe("link trip visit", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      sessionStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
      },
    });
  });
  it("is false until a trip link opens the visit, then true", () => {
    expect(isLinkTripVisit()).toBe(false);
    markLinkTripVisit();
    expect(isLinkTripVisit()).toBe(true);
  });
});

describe("nextLinkStatus", () => {
  it("a picked start goes pending, then done when built", () => {
    expect(nextLinkStatus("needs-start", "start-chosen", true)).toBe("pending");
    expect(nextLinkStatus("pending", "built", true)).toBe("done");
  });
  it("'Try my location again' goes back to checking, and back to the picker if still denied", () => {
    expect(nextLinkStatus("needs-start", "start-chosen", false)).toBe("pending");
    expect(nextLinkStatus("pending", "location-unavailable", false)).toBe("needs-start");
  });
  it("a failed build asks for a start again", () => {
    expect(nextLinkStatus("pending", "failed", false)).toBe("needs-start");
  });
  it("the same place ends the wait without a trip", () => {
    expect(nextLinkStatus("pending", "same-place", false)).toBe("done");
  });
  it("unavailable location asks for a start, unless one is already being used", () => {
    expect(nextLinkStatus("pending", "location-unavailable", false)).toBe("needs-start");
    expect(nextLinkStatus("pending", "location-unavailable", true)).toBe("pending");
    expect(nextLinkStatus("done", "location-unavailable", true)).toBe("done");
  });
  it("giving up only moves a still-waiting trip", () => {
    expect(nextLinkStatus("pending", "gave-up", false)).toBe("needs-start");
    expect(nextLinkStatus("pending", "gave-up", true)).toBe("pending");
    expect(nextLinkStatus("done", "gave-up", false)).toBe("done");
    expect(nextLinkStatus("needs-start", "gave-up", false)).toBe("needs-start");
  });
});
