import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LiveSample } from "./live-sample";

vi.mock("./trip-check.server", () => ({ sharedTripCheck: vi.fn(), checkTripNow: vi.fn() }));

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

  it("caches each pair for 30 minutes and keeps pairs apart", async () => {
    const build = vi.fn(async (_a: string, _d: string, now: Date) => sampleAt(now.getTime()));
    await Promise.all(
      [1, 2, 3].map(() => commuteNow("mililani", "airport", { ...at(HST_8AM), build })),
    );
    expect(build).toHaveBeenCalledTimes(1);
    await commuteNow("mililani", "airport", { ...at(HST_8AM + 29 * 60_000), build });
    expect(build).toHaveBeenCalledTimes(1);
    await commuteNow("waipahu", "airport", { ...at(HST_8AM + 29 * 60_000), build });
    expect(build).toHaveBeenCalledTimes(2);
    await commuteNow("mililani", "airport", { ...at(HST_8AM + 31 * 60_000), build });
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

  describe("daily cap on fresh checks", () => {
    const min = (n: number) => HST_8AM + n * 60_000;
    const pairs = [
      ["mililani", "airport"],
      ["waipahu", "airport"],
      ["town", "waikiki"],
    ] as const;

    it("stops fresh checks once the cap is spent and says no more than the cap went out", async () => {
      const build = vi.fn(async (_a: string, _d: string, now: Date) => sampleAt(now.getTime()));
      for (const [a, d] of pairs) await commuteNow(a, d, { ...at(min(0)), build, cap: 2 });
      expect(build).toHaveBeenCalledTimes(2);
      // the third pair had nothing earlier to show
      expect(await commuteNow("town", "waikiki", { ...at(min(3)), build, cap: 2 })).toBeNull();
    });

    it("serves the last answer with its real age once capped (up to 60 min), never older", async () => {
      const build = vi.fn(async (_a: string, _d: string, now: Date) => sampleAt(now.getTime()));
      await commuteNow("mililani", "airport", { ...at(min(0)), build, cap: 1 });
      // 40 min later: the 30-min share is over, the cap is spent -> the 40-minute-old answer, labelled aged
      const old = await commuteNow("mililani", "airport", { ...at(min(40)), build, cap: 1 });
      expect(build).toHaveBeenCalledTimes(1);
      expect(old).toMatchObject({ state: "ok", aged: true });
      expect(old && old !== "invalid" && old.state === "ok" && old.sample.checkedAt).toBe(min(0));
      // 61 min after the reading: nothing is served
      expect(await commuteNow("mililani", "airport", { ...at(min(61)), build, cap: 1 })).toBeNull();
    });

    it("a fresh answer inside 15 minutes is not marked aged", async () => {
      const build = vi.fn(async (_a: string, _d: string, now: Date) => sampleAt(now.getTime()));
      const result = await commuteNow("mililani", "airport", { ...at(min(0)), build });
      expect(result).toEqual({ state: "ok", sample: sampleAt(min(0)) });
      const later = await commuteNow("mililani", "airport", { ...at(min(20)), build });
      expect(later).toMatchObject({ state: "ok", aged: true });
    });

    it("counts a new Honolulu day separately and never counts Kapolei to Downtown", async () => {
      const build = vi.fn(async (_a: string, _d: string, now: Date) => sampleAt(now.getTime()));
      const shared = vi.fn(async () => sampleAt(HST_8AM));
      await commuteNow("kapolei", "downtown", { ...at(min(0)), build, shared, cap: 1 });
      await commuteNow("mililani", "airport", { ...at(min(0)), build, shared, cap: 1 });
      expect(build).toHaveBeenCalledTimes(1);
      const nextDay = min(0) + 24 * 3600_000;
      await commuteNow("waipahu", "airport", { ...at(nextDay), build, shared, cap: 1 });
      expect(build).toHaveBeenCalledTimes(2);
    });
  });
});
