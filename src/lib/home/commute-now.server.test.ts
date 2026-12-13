import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LiveSample } from "./live-sample";

vi.mock("./home-race.server", () => ({ sharedTripCheck: vi.fn(), checkTripNow: vi.fn() }));

const HST_8AM = Date.UTC(2026, 11, 14, 18, 0, 0);
const HST_10PM = Date.UTC(2026, 11, 15, 8, 0, 0);

const sampleAt = (checkedAt: number): LiveSample => ({
  checkedAt,
  from: "A",
  to: "B",
  rows: [{ key: "drive", minutes: 40, empty: null }],
  pick: "drive",
  reason: "Drive is faster",
  driveSource: "tomtom",
});

let commuteNow: typeof import("./commute-now.server").commuteNow;
beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  ({ commuteNow } = await import("./commute-now.server"));
});
afterEach(() => vi.useRealTimers());
const at = (ms: number) => {
  vi.setSystemTime(ms);
  return { now: () => new Date(ms) };
};

describe("commuteNow", () => {
  it("refuses ids that are not on the fixed lists", async () => {
    const build = vi.fn();
    expect(await commuteNow("kapolei", "mars", { ...at(HST_8AM), build })).toBe("invalid");
    expect(await commuteNow(null, "downtown", { ...at(HST_8AM), build })).toBe("invalid");
    expect(build).not.toHaveBeenCalled();
  });

  it("caches each pair for 15 minutes and keeps pairs apart", async () => {
    const build = vi.fn(async (_a: string, _d: string, now: Date) => sampleAt(now.getTime()));
    await Promise.all(
      [1, 2, 3].map(() => commuteNow("mililani", "airport", { ...at(HST_8AM), build })),
    );
    expect(build).toHaveBeenCalledTimes(1);
    await commuteNow("mililani", "airport", { ...at(HST_8AM + 14 * 60_000), build });
    expect(build).toHaveBeenCalledTimes(1);
    await commuteNow("waipahu", "airport", { ...at(HST_8AM + 14 * 60_000), build });
    expect(build).toHaveBeenCalledTimes(2);
    await commuteNow("mililani", "airport", { ...at(HST_8AM + 16 * 60_000), build });
    expect(build).toHaveBeenCalledTimes(3);
  });

  it("does not repeat a failed check for two minutes", async () => {
    const build = vi.fn(async () => null);
    expect(await commuteNow("town", "waikiki", { ...at(HST_8AM), build })).toBeNull();
    expect(await commuteNow("town", "waikiki", { ...at(HST_8AM + 60_000), build })).toBeNull();
    expect(build).toHaveBeenCalledTimes(1);
    await commuteNow("town", "waikiki", { ...at(HST_8AM + 3 * 60_000), build });
    expect(build).toHaveBeenCalledTimes(2);
  });

  it("Kapolei to Downtown uses the home page's shared check, never a second one", async () => {
    const build = vi.fn();
    const shared = vi.fn(async () => sampleAt(HST_8AM));
    const result = await commuteNow("kapolei", "downtown", { ...at(HST_8AM), build, shared });
    expect(result).toMatchObject({ state: "ok" });
    expect(shared).toHaveBeenCalledTimes(1);
    expect(build).not.toHaveBeenCalled();
  });

  it("checks nothing outside 5 AM to 9 PM Honolulu", async () => {
    const build = vi.fn();
    const shared = vi.fn();
    expect(await commuteNow("kapolei", "downtown", { ...at(HST_10PM), build, shared })).toEqual({
      state: "closed",
    });
    expect(await commuteNow("kalihi", "uh-manoa", { ...at(HST_10PM), build, shared })).toEqual({
      state: "closed",
    });
    expect(build).not.toHaveBeenCalled();
    expect(shared).not.toHaveBeenCalled();
  });
});
