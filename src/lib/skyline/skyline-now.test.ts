import { describe, expect, it } from "vitest";
import { answerFor, composeSkylineNow, type SkylineNowData, type StopTimeRow } from "./skyline-now";

const H = 3600;
const hms = (seconds: number) => {
  const h = Math.floor(seconds / H);
  const m = Math.floor((seconds % H) / 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
};
const at = (trip_id: string, stop_id: string, seconds: number): StopTimeRow => ({
  trip_id,
  stop_id,
  arrival_time: hms(seconds),
  departure_time: hms(seconds),
});
/** An end-to-end trip: leaves one end at `start`, passes Pearl Highlands, arrives 50 minutes on. */
const trip = (id: string, start: number, toward: "kalihi" | "kapolei"): StopTimeRow[] => {
  const [from, to] = toward === "kalihi" ? ["10047", "10030"] : ["10030", "10047"];
  return [at(id, from, start), at(id, "10053", start + 20 * 60), at(id, to, start + 50 * 60)];
};

const data = (over: Partial<SkylineNowData> = {}): SkylineNowData => ({
  checkedAt: 1_000_000,
  checkedSeconds: 14 * H,
  serviceToday: true,
  windows: [{ start: 4 * H, end: 22 * H + 50 * 60 }],
  upcoming: [
    { departSeconds: 14 * H + 600, toward: "kapolei" },
    { departSeconds: 14 * H + 300, toward: "kalihi" },
  ],
  truncated: false,
  ...over,
});

describe("answerFor", () => {
  it("is running mid-day and counts to the soonest train, either direction", () => {
    const a = answerFor(data(), 1_000_000, 14 * H);
    expect(a.state === "running" && a.nextMinutes).toBe(5);
  });

  it("4:00 to 4:15 AM: the line is not 'ended' and is running once the first train left an end", () => {
    const early = data({
      checkedSeconds: 3 * H + 50 * 60,
      windows: [{ start: 4 * H, end: 22 * H + 50 * 60 }],
      upcoming: [{ departSeconds: 4 * H + 20 * 60, toward: "kalihi" }],
    });
    expect(answerFor(early, 1_000_000, 3 * H + 55 * 60)).toEqual({
      state: "not-yet",
      startSeconds: 4 * H,
      minutesUntil: 5,
    });
    const at405 = answerFor(early, 1_000_000, 4 * H + 5 * 60);
    expect(at405.state).toBe("running");
    // Running even though no train has reached Pearl Highlands yet: it is still ahead in the list.
    expect(at405.state === "running" && at405.nextMinutes).toBe(15);
    expect(answerFor(early, 1_000_000, 4 * H + 14 * 60).state).toBe("running");
  });

  it("the last train: running until it reaches the end, then ended", () => {
    const late = data({ checkedSeconds: 22 * H, upcoming: [] });
    const running = answerFor(late, 1_000_000, 22 * H + 40 * 60);
    expect(running.state === "running" && running.nextMinutes).toBeNull();
    expect(answerFor(late, 1_000_000, 22 * H + 51 * 60).state).toBe("ended");
  });

  it("12:30 AM: a trip listed under yesterday's service still counts as running", () => {
    const night = data({
      checkedSeconds: 0,
      windows: [
        { start: 0, end: 50 * 60 },
        { start: 4 * H, end: 22 * H },
      ],
      upcoming: [],
    });
    expect(answerFor(night, 1_000_000, 30 * 60).state).toBe("running");
    const after = answerFor(night, 1_000_000, 70 * 60);
    expect(after).toEqual({ state: "not-yet", startSeconds: 4 * H, minutesUntil: 170 });
  });

  it("asks again, rather than claim a quiet line, when a cut-short list runs out while trains run", () => {
    expect(answerFor(data({ truncated: true }), 1_000_000, 14 * H + 700).state).toBe("refresh");
  });

  it("only says no service when the calendar has none", () => {
    expect(
      answerFor(data({ serviceToday: false, windows: [], upcoming: [] }), 1_000_000, 14 * H).state,
    ).toBe("no-service-today");
  });

  it("hides data older than five minutes or from before midnight", () => {
    expect(answerFor(data(), 1_000_000 + 5 * 60_000 + 1, 14 * H).state).toBe("stale");
    expect(answerFor(data({ checkedSeconds: 23 * H + 3500 }), 1_000_000, 100).state).toBe("stale");
  });
});

describe("composeSkylineNow", () => {
  const base = { nowMs: 5, nowSeconds: 14 * H, serviceToday: true };

  it("builds windows from end-to-end trips, merged, with direction from where each leaves", () => {
    const rows = [
      ...trip("a", 4 * H, "kalihi"),
      ...trip("b", 4 * H + 600, "kapolei"),
      ...trip("c", 14 * H + 300, "kalihi"),
    ];
    const out = composeSkylineNow({ ...base, frames: { a: [0], b: [0], c: [0] }, rows })!;
    expect(out.windows).toEqual([
      { start: 4 * H, end: 4 * H + 60 * 60 },
      { start: 14 * H + 300, end: 14 * H + 3300 },
    ]);
    expect(out.upcoming).toEqual([{ departSeconds: 14 * H + 300 + 20 * 60, toward: "kalihi" }]);
    expect(out.truncated).toBe(false);
  });

  it("shifts yesterday's service back a day so 24:30 is 12:30 AM, and drops what already finished", () => {
    const rows = [
      ...trip("late", 24 * H + 1800 - 600, "kalihi"),
      ...trip("early", 20 * H, "kalihi"),
    ];
    const out = composeSkylineNow({
      ...base,
      nowSeconds: 1800,
      frames: { late: [-86400], early: [-86400] },
      rows,
    })!;
    expect(out.windows).toEqual([{ start: 1200, end: 1200 + 50 * 60 }]);
  });

  it("exactly four trains ahead is not truncated; five is", () => {
    const four = [0, 1, 2, 3].flatMap((i) => trip(`t${i}`, 15 * H + i * 600, "kalihi"));
    const frames = Object.fromEntries([0, 1, 2, 3, 4].map((i) => [`t${i}`, [0]]));
    expect(composeSkylineNow({ ...base, frames, rows: four })!.truncated).toBe(false);
    const five = [0, 1, 2, 3, 4].flatMap((i) => trip(`t${i}`, 15 * H + i * 600, "kalihi"));
    expect(composeSkylineNow({ ...base, frames, rows: five })!.truncated).toBe(true);
  });

  it("is unavailable (null), never 'no trips', when the calendar has service but no trip is usable", () => {
    expect(
      composeSkylineNow({ ...base, frames: { a: [0] }, rows: [at("a", "10053", 4 * H)] }),
    ).toBeNull();
    expect(composeSkylineNow({ ...base, frames: {}, rows: [] })).toBeNull();
  });

  it("with no service today and nothing running from yesterday, reports no windows", () => {
    const out = composeSkylineNow({ ...base, serviceToday: false, frames: {}, rows: [] })!;
    expect(out.windows).toEqual([]);
    expect(answerFor(out, 5, 14 * H).state).toBe("no-service-today");
  });
});
