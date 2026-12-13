import { describe, expect, it, vi } from "vitest";
import { roundedUsage, usageLine, weeklyAnswers } from "./usage-count";

describe("usage count", () => {
  it("rounds down only and hides small or unreadable numbers", () => {
    expect(roundedUsage(127)).toBe(120);
    expect(roundedUsage(50)).toBe(50);
    expect(roundedUsage(49)).toBeNull();
    expect(roundedUsage(999)).toBe(990);
    expect(roundedUsage(1299)).toBe(1200);
    expect(roundedUsage(10_999)).toBe(10_000);
    for (const bad of [null, undefined, NaN, Infinity, "300", -5])
      expect(roundedUsage(bad)).toBeNull();
  });
  it("reads only the answer_shown week total", () => {
    expect(weeklyAnswers({ steps_week: { answer_shown: 127, trip_tried: 300 } })).toBe(127);
    expect(weeklyAnswers({ steps_week: {} })).toBeNull();
    expect(weeklyAnswers(null)).toBeNull();
  });
  it("words it plainly", () => {
    expect(usageLine(120)).toBe("120+ trips checked on Nalu this week");
    expect(usageLine(1200)).toBe("1,200+ trips checked on Nalu this week");
  });
});

describe("weeklyUsage caching", () => {
  it("reads once an hour for everyone and hides on failure", async () => {
    vi.resetModules();
    const { weeklyUsage } = await import("./usage-count.server");
    const read = vi.fn(async () => 127);
    expect(await weeklyUsage(read)).toBe(120);
    expect(await weeklyUsage(read)).toBe(120);
    expect(read).toHaveBeenCalledTimes(1);
    vi.resetModules();
    const fresh = await import("./usage-count.server");
    expect(await fresh.weeklyUsage(async () => null)).toBeNull();
    expect(
      await fresh.weeklyUsage(async () => {
        throw new Error("x");
      }),
    ).toBeNull();
  });
});
