import { describe, expect, it } from "vitest";
import { answerFor, composeSkylineNow, type SkylineNowData } from "./skyline-now";

const H = 3600;
const row = (departure_seconds: number, direction_id: number, terminus: string) => ({
  departure_seconds,
  direction_id,
  direction_terminus: terminus,
});
const TO_KAPOLEI = "KUALAKAI STATION";
const TO_KALIHI = "KAHAUIKI STATION";

const data = (over: Partial<SkylineNowData> = {}): SkylineNowData => ({
  checkedAt: 1_000_000,
  checkedSeconds: 14 * H,
  firstToday: 4 * H + 20 * 60,
  upcoming: [
    { departSeconds: 14 * H + 600, toward: "kapolei" },
    { departSeconds: 14 * H + 300, toward: "kalihi" },
  ],
  truncated: false,
  ...over,
});

describe("answerFor", () => {
  it("says running and counts to the soonest train, either direction", () => {
    const a = answerFor(data(), 1_000_000, 14 * H);
    expect(a.state).toBe("running");
    if (a.state === "running") {
      expect(a.nextMinutes).toBe(5);
      expect(a.next[0]?.toward).toBe("kalihi");
    }
  });

  it("is not running before the timetable's first train, using that first train's time", () => {
    const early = data({
      checkedSeconds: 3 * H,
      upcoming: [{ departSeconds: 4 * H + 20 * 60, toward: "kalihi" }],
    });
    const a = answerFor(early, 1_000_000, 3 * H + 1800);
    expect(a).toEqual({ state: "not-yet", firstSeconds: 4 * H + 20 * 60, minutesUntil: 50 });
  });

  it("says ended when the day's list is used up and was not cut short", () => {
    const a = answerFor(data({ upcoming: [] }), 1_000_000, 23 * H);
    expect(a.state).toBe("ended");
  });

  it("asks again, rather than claiming the service ended, when a cut-short list runs out", () => {
    const a = answerFor(data({ truncated: true }), 1_000_000, 14 * H + 700);
    expect(a.state).toBe("refresh");
  });

  it("ignores trains that already left", () => {
    const a = answerFor(data({ truncated: true }), 1_000_000, 14 * H + 400);
    expect(a.state === "running" && a.next.length).toBe(1);
  });

  it("reports no service when the timetable has none today", () => {
    expect(answerFor(data({ firstToday: null, upcoming: [] }), 1_000_000, 14 * H).state).toBe(
      "no-service-today",
    );
  });

  it("hides data older than five minutes or from before midnight", () => {
    expect(answerFor(data(), 1_000_000 + 5 * 60_000 + 1, 14 * H).state).toBe("stale");
    expect(answerFor(data({ checkedSeconds: 23 * H + 3500 }), 1_000_000, 100).state).toBe("stale");
  });
});

describe("composeSkylineNow", () => {
  it("takes direction from the end station, first train from the day's list, and flags a full list", () => {
    const later = [
      row(14 * H, 0, TO_KALIHI),
      row(14 * H + 600, 0, TO_KALIHI),
      row(14 * H + 1200, 0, TO_KALIHI),
      row(14 * H + 1800, 0, TO_KALIHI),
      row(14 * H + 300, 1, TO_KAPOLEI),
    ];
    const out = composeSkylineNow({
      nowMs: 5,
      nowSeconds: 14 * H,
      later,
      dayFirst: [row(4 * H + 1200, 0, TO_KALIHI), row(4 * H + 600, 1, TO_KAPOLEI)],
    });
    expect(out.firstToday).toBe(4 * H + 600);
    expect(out.upcoming.map((t) => t.toward)).toEqual([
      "kalihi",
      "kapolei",
      "kalihi",
      "kalihi",
      "kalihi",
    ]);
    expect(out.truncated).toBe(true);
  });

  it("drops a direction whose end station cannot be named and has no first train without data", () => {
    const out = composeSkylineNow({
      nowMs: 1,
      nowSeconds: 0,
      later: [row(100, 0, "Somewhere")],
      dayFirst: [],
    });
    expect(out.upcoming).toEqual([]);
    expect(out.firstToday).toBeNull();
  });
});
