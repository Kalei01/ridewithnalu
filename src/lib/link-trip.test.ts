import { describe, expect, it, beforeEach, vi } from "vitest";
import { START_PICKS, isLinkTripVisit, linkTripScreen, markLinkTripVisit } from "./link-trip";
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
