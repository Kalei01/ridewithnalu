import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./trip-check.server", () => ({ sharedTripCheck: vi.fn() }));

import type { LiveSample } from "./live-sample";

const HST_8AM = Date.UTC(2026, 11, 14, 18, 0, 0);
const HST_10PM = Date.UTC(2026, 11, 15, 8, 0, 0);
const HST_4AM = Date.UTC(2026, 11, 14, 14, 0, 0);

const sampleAt = (checkedAt: number): LiveSample => ({
  checkedAt,
  from: "Kapolei",
  to: "Downtown Honolulu",
  rows: [{ key: "drive", minutes: 40, empty: null }],
  pick: "drive",
  reason: "Drive is faster",
  driveSource: "tomtom",
});

let liveSample: typeof import("./live-sample.server").liveSample;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules(); // each test starts with an empty shared cache
  ({ liveSample } = await import("./live-sample.server"));
});
afterEach(() => vi.useRealTimers());

const at = (ms: number) => {
  vi.setSystemTime(ms);
  return { now: () => new Date(ms) };
};

describe("liveSample caching", () => {
  it("runs one real check for many visitors, then none until 15 minutes pass", async () => {
    const build = vi.fn(async (now: Date) => sampleAt(now.getTime()));
    const first = await Promise.all(
      [1, 2, 3, 4, 5].map(() => liveSample({ ...at(HST_8AM), build })),
    );
    expect(build).toHaveBeenCalledTimes(1);
    expect(first.every((s) => s?.checkedAt === HST_8AM)).toBe(true);

    await liveSample({ ...at(HST_8AM + 14 * 60_000), build });
    expect(build).toHaveBeenCalledTimes(1);

    const later = await liveSample({ ...at(HST_8AM + 16 * 60_000), build });
    expect(build).toHaveBeenCalledTimes(2);
    expect(later?.checkedAt).toBe(HST_8AM + 16 * 60_000);
  });

  it("never returns an older reading as current: a drive time older than 15 minutes is checked again", async () => {
    // The check is cached for 15 minutes, but its drive reading was already 6 minutes old.
    const build = vi
      .fn<(now: Date) => Promise<LiveSample | null>>()
      .mockResolvedValueOnce(sampleAt(HST_8AM - 6 * 60_000))
      .mockResolvedValueOnce(sampleAt(HST_8AM + 11 * 60_000));
    await liveSample({ ...at(HST_8AM), build });
    const result = await liveSample({ ...at(HST_8AM + 11 * 60_000), build });
    expect(build).toHaveBeenCalledTimes(2);
    expect(result?.checkedAt).toBe(HST_8AM + 11 * 60_000);
  });

  it("returns null (card hides) when the provider fails, and doesn't retry for two minutes", async () => {
    const build = vi.fn(async () => null);
    expect(await liveSample({ ...at(HST_8AM), build })).toBeNull();
    expect(await liveSample({ ...at(HST_8AM + 60_000), build })).toBeNull();
    expect(build).toHaveBeenCalledTimes(1);
    await liveSample({ ...at(HST_8AM + 3 * 60_000), build });
    expect(build).toHaveBeenCalledTimes(2);
  });

  it("treats a thrown check as a failure, not an error", async () => {
    const build = vi.fn(async () => {
      throw new Error("down");
    });
    expect(await liveSample({ ...at(HST_8AM), build })).toBeNull();
  });

  it("does not check at all outside 5 AM to 9 PM Honolulu time", async () => {
    const build = vi.fn(async (now: Date) => sampleAt(now.getTime()));
    expect(await liveSample({ ...at(HST_10PM), build })).toBeNull();
    expect(await liveSample({ ...at(HST_4AM), build })).toBeNull();
    expect(build).not.toHaveBeenCalled();
  });
});
