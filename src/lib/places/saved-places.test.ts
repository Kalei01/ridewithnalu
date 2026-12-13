import { describe, expect, it } from "vitest";
import { makeSavedPlace, mergeSavedPlaces } from "./saved-places";

const kapolei = { lat: 21.335, lon: -158.05 };
const mk = (id: string, kind: "home" | "work" | "custom", updatedAt: string, name = id) => ({
  ...makeSavedPlace({ id, kind, name, address: name, ...kapolei }),
  updatedAt,
});

describe("mergeSavedPlaces", () => {
  it("keeps one Home and one Work, the newer of each", () => {
    const merged = mergeSavedPlaces(
      [mk("old-home", "home", "2026-01-01T00:00:00Z"), mk("w1", "work", "2026-03-01T00:00:00Z")],
      [mk("new-home", "home", "2026-02-01T00:00:00Z"), mk("w2", "work", "2026-02-01T00:00:00Z")],
    );
    expect(merged.map((p) => p.id)).toEqual(["new-home", "w1"]);
  });

  it("on an equal timestamp the phone (local) copy wins, by id and by kind", () => {
    const t = "2026-02-01T00:00:00Z";
    const sameId = mergeSavedPlaces(
      [mk("a", "custom", t, "account")],
      [mk("a", "custom", t, "phone")],
    );
    expect(sameId).toHaveLength(1);
    expect(sameId[0]?.name).toBe("phone");
    const sameKind = mergeSavedPlaces([mk("h1", "home", t)], [mk("h2", "home", t)]);
    expect(sameKind.map((p) => p.id)).toEqual(["h2"]);
  });
});
