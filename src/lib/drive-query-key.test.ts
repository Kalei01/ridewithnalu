import { describe, expect, it } from "vitest";
import { driveQueryKey } from "./drive-query-key";

describe("driveQueryKey", () => {
  const from = { lat: 21.33, lon: -158.08 };
  const to = { lat: 21.31, lon: -157.86 };

  it("keeps the ['drive', ...] prefix the refresh buttons invalidate", () => {
    expect(driveQueryKey(from, to)).toEqual(["drive", 21.33, -158.08, 21.31, -157.86]);
  });

  it("is the same for equal points and different for another direction", () => {
    expect(driveQueryKey({ ...from }, { ...to })).toEqual(driveQueryKey(from, to));
    expect(driveQueryKey(to, from)).not.toEqual(driveQueryKey(from, to));
  });
});
