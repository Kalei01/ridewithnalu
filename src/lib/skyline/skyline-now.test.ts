import { describe, expect, it } from "vitest";
import { SKYLINE_STOP_IDS, skylineStationName } from "@/lib/rail/station-names";
import {
  SKYLINE_CENTRAL_NAME,
  SKYLINE_CENTRAL_STOP,
  answerFor,
  composeSkylineDay,
  hoursLine,
  skylineServiceAt,
  tomorrowFor,
  tomorrowSentence,
  readingFrom,
  type SkylineNowData,
  type StopTimeRow,
} from "./skyline-now";
import { dayKeepMs, previousDay, skylineNow } from "./skyline-now.server";

const H = 3600;
const hms = (seconds: number) => {
  const h = Math.floor(seconds / H);
  const m = Math.floor((seconds % H) / 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
};
const at = (
  trip_id: string,
  stop_id: string,
  seconds: number,
  stop_sequence: number,
): StopTimeRow => ({
  trip_id,
  stop_id,
  stop_sequence,
  arrival_time: hms(seconds),
  departure_time: hms(seconds),
});
/** An end-to-end trip: leaves one end at `start`, passes Pearl Highlands, arrives 50 minutes on. */
const trip = (id: string, start: number, toward: "kalihi" | "kapolei"): StopTimeRow[] => {
  const [from, to] = toward === "kalihi" ? ["10047", "10030"] : ["10030", "10047"];
  return [
    at(id, from, start, 1),
    at(id, "10053", start + 20 * 60, 7),
    at(id, to, start + 50 * 60, 13),
  ];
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

describe("composeSkylineDay and readingFrom", () => {
  it("builds windows from trips, merged, with direction from where each trip runs", () => {
    const rows = [
      ...trip("a", 4 * H, "kalihi"),
      ...trip("b", 4 * H + 600, "kapolei"),
      ...trip("c", 14 * H + 300, "kalihi"),
    ];
    const day = composeSkylineDay({
      serviceToday: true,
      frames: { a: [0], b: [0], c: [0] },
      rows,
    })!;
    expect(day.windows).toEqual([
      { start: 4 * H, end: 4 * H + 60 * 60 },
      { start: 14 * H + 300, end: 14 * H + 3300 },
    ]);
    const reading = readingFrom(day, 5, 14 * H);
    expect(reading.upcoming).toEqual([{ departSeconds: 14 * H + 300 + 20 * 60, toward: "kalihi" }]);
    expect(reading.truncated).toBe(false);
  });

  it("a partial trip that runs past the last full-line trip keeps the line running to its end", () => {
    // Last full trip arrives 22:50; a partial trip from Pearl Highlands to Kalihi arrives 23:20.
    const partial = [
      at("p", "10053", 22 * H + 40 * 60, 7),
      at("p", "10033", 22 * H + 50 * 60, 9),
      at("p", "10030", 23 * H + 20 * 60, 13),
    ];
    const rows = [...trip("last", 22 * H, "kalihi"), ...partial];
    const day = composeSkylineDay({ serviceToday: true, frames: { last: [0], p: [0] }, rows })!;
    expect(day.windows).toEqual([{ start: 22 * H, end: 23 * H + 20 * 60 }]);
    const reading = readingFrom(day, 5, 22 * H + 30 * 60);
    expect(answerFor(reading, 5, 22 * H + 55 * 60).state).toBe("running");
    expect(answerFor(reading, 5, 23 * H + 25 * 60).state).toBe("ended");
  });

  it("shifts yesterday's service back a day so 24:30 is 12:30 AM, and drops what already finished", () => {
    const rows = [
      ...trip("late", 24 * H + 1800 - 600, "kalihi"),
      ...trip("early", 20 * H, "kalihi"),
    ];
    const day = composeSkylineDay({
      serviceToday: false,
      frames: { late: [-86400], early: [-86400] },
      rows,
    })!;
    expect(day.windows).toEqual([{ start: 1200, end: 1200 + 50 * 60 }]);
  });

  it("exactly four trains ahead is not truncated; five is", () => {
    const frames = Object.fromEntries([0, 1, 2, 3, 4].map((i) => [`t${i}`, [0]]));
    const four = [0, 1, 2, 3].flatMap((i) => trip(`t${i}`, 15 * H + i * 600, "kalihi"));
    const five = [0, 1, 2, 3, 4].flatMap((i) => trip(`t${i}`, 15 * H + i * 600, "kalihi"));
    expect(
      readingFrom(composeSkylineDay({ serviceToday: true, frames, rows: four })!, 5, 14 * H)
        .truncated,
    ).toBe(false);
    expect(
      readingFrom(composeSkylineDay({ serviceToday: true, frames, rows: five })!, 5, 14 * H)
        .truncated,
    ).toBe(true);
  });

  it("is unavailable (null), never 'no trips', when service exists but nothing is usable or ids look renumbered", () => {
    expect(composeSkylineDay({ serviceToday: true, frames: {}, rows: [] })).toBeNull();
    // Trips exist but none touches an end station.
    const renumbered = [at("a", "99991", 4 * H, 1), at("a", "99992", 5 * H, 2)];
    expect(
      composeSkylineDay({ serviceToday: true, frames: { a: [0] }, rows: renumbered }),
    ).toBeNull();
  });

  it("with no service today and nothing running from yesterday, reports no windows", () => {
    const day = composeSkylineDay({ serviceToday: false, frames: {}, rows: [] })!;
    expect(day.windows).toEqual([]);
    expect(answerFor(readingFrom(day, 5, 14 * H), 5, 14 * H).state).toBe("no-service-today");
  });
});

describe("skylineNow day cache", () => {
  const day = composeSkylineDay({
    serviceToday: true,
    frames: { a: [0] },
    rows: trip("a", 4 * H, "kalihi"),
  })!;
  const at_ = (iso: string) => () => new Date(iso);

  it("reads the timetable once per service date and works out each request from the clock", async () => {
    let builds = 0;
    const build = async () => {
      builds += 1;
      return day;
    };
    // 2026-12-20 is a fresh date for this test file (the shared cache lives for the whole run).
    const first = await skylineNow({ now: at_("2026-12-20T18:00:00Z"), build }); // 8:00 AM HST
    const later = await skylineNow({ now: at_("2026-12-20T22:30:00Z"), build }); // 12:30 PM HST
    // Today and tomorrow are each read once for the date.
    expect(builds).toBe(2);
    expect(first?.checkedSeconds).toBe(8 * H);
    expect(later?.checkedSeconds).toBe(12 * H + 1800);
    const nextDay = await skylineNow({ now: at_("2026-12-21T18:00:00Z"), build });
    // The 12-21 timetable was already read the day before as "tomorrow"; only 12-22 is new.
    expect(builds).toBe(3);
    expect(nextDay?.checkedSeconds).toBe(8 * H);
  });

  it("keeps a day until just after 3 AM Honolulu time", () => {
    expect(dayKeepMs(1 * H)).toBe((2 * H + 600) * 1000);
    expect(dayKeepMs(23 * H)).toBe((4 * H + 600) * 1000);
  });
});

describe("previousDay", () => {
  it("crosses month, year and leap-day boundaries", () => {
    expect(previousDay("2026-12-14")).toBe("2026-12-13");
    expect(previousDay("2026-03-01")).toBe("2026-02-28");
    expect(previousDay("2028-03-01")).toBe("2028-02-29");
    expect(previousDay("2027-01-01")).toBe("2026-12-31");
  });
});

describe("central station", () => {
  it("is a real Skyline station and its name matches the station list", () => {
    expect(SKYLINE_STOP_IDS).toContain(SKYLINE_CENTRAL_STOP);
    expect(skylineStationName(SKYLINE_CENTRAL_STOP)).toContain("Pearl Highlands");
    expect(SKYLINE_CENTRAL_NAME).toContain("Pearl Highlands");
  });
});

describe("hours from the timetable, holidays included", () => {
  const normal = [{ start: 3 * H + 57 * 60, end: 22 * H + 35 * 60 }];
  // A fake holiday calendar: later start, earlier end.
  const holiday = [{ start: 5 * H + 10 * 60, end: 20 * H }];

  it("states today's hours from the day's own windows, never fixed text", () => {
    expect(hoursLine(data({ windows: normal, tomorrow: normal }))).toBe(
      "Today's timetable: about 3:57 AM to 10:35 PM.",
    );
    expect(hoursLine(data({ windows: [{ start: 4 * H, end: 22 * H + 30 * 60 }] }))).toBe(
      "Today's timetable: about 4:00 AM to 10:30 PM.",
    );
  });

  it("says plainly when tomorrow runs a different timetable or none", () => {
    expect(hoursLine(data({ windows: normal, tomorrow: holiday }))).toBe(
      "Today's timetable: about 3:57 AM to 10:35 PM. Tomorrow runs a different timetable: about 5:10 AM to 8:00 PM.",
    );
    expect(hoursLine(data({ windows: normal, tomorrow: [] }))).toContain(
      "Tomorrow's timetable lists no Skyline trips.",
    );
  });

  it("reports a holiday today as its own hours", () => {
    expect(hoursLine(data({ windows: holiday, tomorrow: normal }))).toBe(
      "Today's timetable: about 5:10 AM to 8:00 PM. Tomorrow runs a different timetable: about 3:57 AM to 10:35 PM.",
    );
    expect(hoursLine(data({ windows: [] }))).toBe("Today's timetable lists no Skyline trips.");
  });

  it("checks 'service starts again tomorrow' against tomorrow's calendar", () => {
    const ended = answerFor(data({ windows: normal, tomorrow: holiday }), 1_000_000, 23 * H);
    expect(ended).toEqual({
      state: "ended",
      tomorrow: { kind: "different", startSeconds: 5 * H + 600, endSeconds: 20 * H },
    });
    if (ended.state !== "ended") throw new Error("expected ended");
    expect(tomorrowSentence(ended.tomorrow)).toBe(
      "Tomorrow runs a different timetable: the first train leaves at 5:10 AM.",
    );
    expect(tomorrowSentence(tomorrowFor(data({ windows: normal, tomorrow: [] })))).toBe(
      "Tomorrow's timetable lists no Skyline trips.",
    );
    expect(tomorrowSentence(tomorrowFor(data({ windows: normal, tomorrow: normal })))).toBe(
      "The first train tomorrow leaves at 3:57 AM.",
    );
    // Not read: no promise either way.
    expect(tomorrowSentence(tomorrowFor(data({ windows: normal })))).toMatch(/Check the official/);
  });

  it("answers whether the line is on at a time of day, or unknown", () => {
    expect(skylineServiceAt(normal, 12 * H)).toBe(true);
    expect(skylineServiceAt(normal, 3 * H)).toBe(false);
    expect(skylineServiceAt(holiday, 5 * H)).toBe(false);
    expect(skylineServiceAt(null, 12 * H)).toBeNull();
  });
});
