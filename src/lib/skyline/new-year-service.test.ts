import { describe, expect, it } from "vitest";
import { nyeSkylineNoticeAt, nyeSkylineScheduleGapAt } from "./new-year-service";

describe("2026 New Year's Eve Skyline announcement", () => {
  it("shows in advance and expires at the announced service end in HST", () => {
    expect(nyeSkylineNoticeAt(new Date("2026-12-29T23:59:59-10:00"))).toBe(false);
    expect(nyeSkylineNoticeAt(new Date("2026-12-30T00:00:00-10:00"))).toBe(true);
    expect(nyeSkylineNoticeAt(new Date("2027-01-01T01:29:59-10:00"))).toBe(true);
    expect(nyeSkylineNoticeAt(new Date("2027-01-01T01:30:00-10:00"))).toBe(false);
  });

  it("only qualifies late-night claims on this one service night, across midnight", () => {
    for (const iso of [
      "2026-12-30T23:00:00-10:00",
      "2026-12-31T20:59:59-10:00",
      "2027-01-01T01:30:00-10:00",
      "2027-12-31T23:00:00-10:00",
    ])
      expect(nyeSkylineScheduleGapAt(new Date(iso))).toBe(false);
    for (const iso of [
      "2026-12-31T21:00:00-10:00",
      "2026-12-31T23:59:59-10:00",
      "2027-01-01T00:00:00-10:00",
      "2027-01-01T01:29:59-10:00",
      "2027-01-01T11:29:59Z",
    ])
      expect(nyeSkylineScheduleGapAt(new Date(iso))).toBe(true);
  });
});
