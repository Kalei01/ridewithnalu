import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { decideArrival, decideTrip, verdictMarginMinutes } from "./commute-decision";
import { driveEstimate, transitEstimate, type TripEstimate } from "./trip-estimate";

const nowMs = Date.parse("2026-09-28T16:00:00-10:00");

// Freshness is judged against the clock, so pin it to the moment these trips describe.
beforeAll(() => {
  vi.useFakeTimers();
  vi.setSystemTime(nowMs);
});
afterAll(() => {
  vi.useRealTimers();
});
const at = (hour: number, minute = 0) => (hour * 60 + minute) * 60;
// The engine still supports an arrival allowance; Nalu itself passes none
// (see destination-access.ts), so these tests give it one explicitly.
const downtown = { label: "test allowance", lowMin: 7, typicalMin: 10, highMin: 14 };

function drive(
  trafficMinutes: number,
  low = trafficMinutes - 2,
  high = trafficMinutes + 3,
): TripEstimate {
  return driveEstimate({
    drive: {
      trafficMinutes,
      lowMinutes: low,
      highMinutes: high,
      delayMinutes: trafficMinutes - 38,
      fetchedAt: nowMs,
      trafficBasis: "live",
    },
    access: downtown,
    nowSeconds: at(6),
    nowMs,
    carAvailable: true,
  });
}

function rail(
  arriveMinutesAfterSix: number,
  leaveMinutesAfterSix = 0,
  legs: Array<{
    mode: "walk" | "rail" | "bus" | "drive";
    depart_seconds: number;
    arrive_seconds: number;
    minutes: number;
  }> = [],
): TripEstimate {
  return transitEstimate({
    option: {
      leave_by_seconds: at(6) + leaveMinutesAfterSix * 60,
      arrive_seconds: at(6) + arriveMinutesAfterSix * 60,
      total_minutes: arriveMinutesAfterSix - leaveMinutesAfterSix,
      legs,
    },
    nowSeconds: at(6),
    nowMs,
    scheduleFetchedAt: nowMs,
  });
}

describe("normalized trip estimates", () => {
  it("adds an arrival allowance when one is given", () => {
    // An allowance of 7–14 min (typical 10).
    const item = drive(42, 40, 48);
    expect(item.expectedDurationMinutes).toBe(42); // road time, as shown on the drive tab
    expect(item.doorToDoorMinutes).toBe(52);
    expect(item.arrivalTime).toBe(at(6) + 52 * 60);
    expect(item.earliestArrival).toBe(at(6) + (40 + 7) * 60);
    expect(item.latestArrival).toBe(at(6) + (48 + 14) * 60);
    expect(item.walkingMinutes).toBe(10);
    expect(decideTrip(item, rail(60)).state).toBe("drive");
    expect(decideTrip(item, rail(52)).state).toBe("same");
    // 42 min of road time does not beat a 48 min door-to-door train by itself.
    expect(decideTrip(item, rail(42)).state).toBe("transit");
  });

  it("counts time before a reachable train in the leave-now arrival", () => {
    const item = rail(65, 20);
    expect(item.expectedDurationMinutes).toBe(65);
    expect(item.waitMinutes).toBe(20);
  });

  it("labels direct bus and mixed transit itineraries by their actual modes", () => {
    const directBus = rail(40, 0, [
      { mode: "walk", depart_seconds: at(6), arrive_seconds: at(6, 5), minutes: 5 },
      { mode: "bus", depart_seconds: at(6, 6), arrive_seconds: at(6, 40), minutes: 34 },
    ]);
    expect(directBus.transitLabel).toBe("Bus");
    expect(directBus.transitMode).toBe("walk+bus");

    const mixedRailBus = rail(50, 0, [
      { mode: "walk", depart_seconds: at(6), arrive_seconds: at(6, 3), minutes: 3 },
      { mode: "rail", depart_seconds: at(6, 4), arrive_seconds: at(6, 35), minutes: 31 },
      { mode: "bus", depart_seconds: at(6, 40), arrive_seconds: at(6, 50), minutes: 10 },
    ]);
    expect(mixedRailBus.transitLabel).toBe("Rail + Bus");
    expect(mixedRailBus.transitMode).toBe("walk+rail+bus");

    const directRail = rail(35, 0, [
      { mode: "rail", depart_seconds: at(6), arrive_seconds: at(6, 35), minutes: 35 },
    ]);
    expect(directRail.transitLabel).toBe("Rail");
    expect(directRail.transitMode).toBe("rail");
    expect(rail(55, 0, [
      { mode: "bus", depart_seconds: at(6), arrive_seconds: at(6, 25), minutes: 25 },
      { mode: "walk", depart_seconds: at(6, 25), arrive_seconds: at(6, 28), minutes: 3 },
      { mode: "bus", depart_seconds: at(6, 30), arrive_seconds: at(6, 55), minutes: 25 },
    ]).transitLabel).toBe("Bus + Bus");
  });

  it("keeps walking and bus/rail transfer waits as evidence without double-counting", () => {
    const item = rail(55, 0, [
      { mode: "walk", depart_seconds: at(6), arrive_seconds: at(6, 10), minutes: 10 },
      { mode: "rail", depart_seconds: at(6, 15), arrive_seconds: at(6, 35), minutes: 20 },
      { mode: "bus", depart_seconds: at(6, 46), arrive_seconds: at(6, 55), minutes: 9 },
    ]);
    expect(item.walkingMinutes).toBe(10);
    expect(item.railWaitMinutes).toBe(5);
    expect(item.busWaitMinutes).toBe(11);
    expect(item.transferMinutes).toBe(11);
    expect(item.expectedDurationMinutes).toBe(55);
  });

  it("marks stale traffic and stale timetable separately", () => {
    const oldDrive = driveEstimate({
      drive: {
        trafficMinutes: 42,
        lowMinutes: 40,
        highMinutes: 48,
        delayMinutes: 4,
        fetchedAt: nowMs - 6 * 60_000,
        trafficBasis: "live",
      },
      access: downtown,
      nowSeconds: at(6),
      nowMs,
      carAvailable: true,
    });
    const oldRail = transitEstimate({
      option: null,
      nowSeconds: at(6),
      nowMs,
      scheduleFetchedAt: nowMs - 11 * 60_000,
    });
    expect(oldDrive.source.quality).toBe("stale");
    expect(oldRail.source.quality).toBe("stale");
    const expiredFeed = transitEstimate({
      option: { leave_by_seconds: at(6), arrive_seconds: at(7), total_minutes: 60, legs: [] },
      nowSeconds: at(6),
      nowMs,
      scheduleFetchedAt: nowMs,
      feedExpired: true,
    });
    expect(decideTrip(drive(35), expiredFeed).state).toBe("uncertain");
  });
});

describe("expected-outcome decision", () => {
  it("selects clearly faster driving", () =>
    expect(decideTrip(drive(30), rail(60)).state).toBe("drive"));
  it("selects clearly faster transit", () =>
    expect(decideTrip(drive(55), rail(48)).state).toBe("transit"));
  it("calls overlapping arrival ranges a toss-up", () => {
    // Drive 52 min door to door vs transit 55 min.
    expect(decideTrip(drive(42, 40, 48), rail(55)).state).toBe("same");
  });
  it("does not flip modes for a small ETA fluctuation", () => {
    const config = { tossUpMinutes: 5, switchMarginMinutes: 3 };
    // Drive 47 min door to door vs transit 50: keep the earlier transit call.
    expect(decideTrip(drive(37, 36, 38), rail(50), "transit", config).state).toBe("transit");
    // A clear 13 min drive lead does switch.
    const item = decideTrip(drive(37, 36, 38), rail(60), "transit", config);
    expect(item.state).toBe("drive");
    expect(item.differenceMinutes).toBe(13);
    expect(decideTrip(drive(40, 39, 41), rail(70), "transit").state).toBe("drive");
  });
  it("uses an incident and delay only when grounded in a transit win", () => {
    const item = driveEstimate({
      drive: {
        trafficMinutes: 60,
        lowMinutes: 58,
        highMinutes: 62,
        delayMinutes: 22,
        fetchedAt: nowMs,
        trafficBasis: "live",
      },
      access: downtown,
      nowSeconds: at(6),
      nowMs,
      carAvailable: true,
      majorIncident: true,
    });
    const decision = decideTrip(item, rail(48));
    expect(decision.state).toBe("transit");
    expect(decision.primary.kind).toBe("major_incident");
  });
  it("explains a large transit connection wait", () => {
    const transit = rail(65, 0, [
      { mode: "rail", depart_seconds: at(6), arrive_seconds: at(6, 30), minutes: 30 },
      { mode: "bus", depart_seconds: at(6, 42), arrive_seconds: at(7, 5), minutes: 23 },
    ]);
    expect(decideTrip(drive(30), transit).supporting?.kind).toBe("transfer_wait");
  });
  it("does not call an unavailable source slower", () => {
    const brokenRail = transitEstimate({
      option: null,
      nowSeconds: at(6),
      nowMs,
      scheduleFetchedAt: null,
      failed: true,
    });
    expect(decideTrip(drive(35), brokenRail).state).toBe("uncertain");
    expect(decideTrip(drive(35), brokenRail).differenceMinutes).toBeNull();
  });
  it("distinguishes unavailable car, unavailable rail, and both unavailable", () => {
    const noCar = driveEstimate({
      drive: null,
      access: downtown,
      nowSeconds: at(6),
      nowMs,
      carAvailable: false,
    });
    const noService = transitEstimate({
      option: null,
      nowSeconds: at(6),
      nowMs,
      scheduleFetchedAt: nowMs,
    });
    expect(decideTrip(noCar, rail(50)).state).toBe("transit");
    expect(decideTrip(drive(35), noService).state).toBe("drive");
    expect(decideTrip(noCar, noService).state).toBe("none");
  });
  it("downgrades stale traffic rather than claiming a certain winner", () => {
    const item = { ...drive(35), source: { ...drive(35).source, quality: "stale" as const } };
    expect(decideTrip(item, rail(55)).state).toBe("uncertain");
    const noService = { ...rail(50), availability: "service-unavailable" as const };
    expect(decideTrip(item, noService).state).toBe("uncertain");
  });
});

describe("arrival-first decision", () => {
  it("recognizes both feasible options and the leave-later/arrive-earlier tradeoff", () => {
    const driving = {
      ...drive(40),
      leaveTime: at(6, 40),
      arrivalTime: at(7, 26),
      latestArrival: at(7, 30),
    };
    const transit = {
      ...rail(77),
      leaveTime: at(6, 22),
      arrivalTime: at(7, 17),
      latestArrival: at(7, 23),
    };
    const decision = decideArrival(driving, transit, at(7, 30));
    expect(decision.state).toBe("same");
    expect(decision.driveMarginMinutes).toBe(4);
    expect(decision.transitMarginMinutes).toBe(13);
  });
  it("handles only drive, only transit, and neither feasible", () => {
    const lateDrive = { ...drive(50), arrivalTime: at(7, 40), latestArrival: at(7, 45) };
    const onTimeDrive = { ...drive(30), arrivalTime: at(7, 20), latestArrival: at(7, 25) };
    const lateRail = { ...rail(90), arrivalTime: at(7, 40), latestArrival: at(7, 45) };
    const onTimeRail = { ...rail(75), arrivalTime: at(7, 15), latestArrival: at(7, 25) };
    expect(decideArrival(onTimeDrive, lateRail, at(7, 30)).state).toBe("drive");
    expect(decideArrival(lateDrive, onTimeRail, at(7, 30)).state).toBe("transit");
    expect(decideArrival(lateDrive, lateRail, at(7, 30)).state).toBe("none");
  });
  it("does not claim a reliable arrival verdict from stale or weak future traffic", () => {
    const driving = { ...drive(40), leaveTime: at(6, 40), arrivalTime: at(7, 26) };
    const transit = { ...rail(77), leaveTime: at(6, 22), arrivalTime: at(7, 17) };
    expect(
      decideArrival(
        { ...driving, source: { ...driving.source, quality: "stale" } },
        transit,
        at(7, 30),
      ).state,
    ).toBe("uncertain");
    expect(
      decideArrival(
        { ...driving, source: { ...driving.source, quality: "limited" } },
        transit,
        at(7, 30),
      ).state,
    ).toBe("uncertain");
  });
});

describe("verdictMarginMinutes", () => {
  it("credits the chosen mode only when it is actually faster", () => {
    expect(verdictMarginMinutes("drive", 30, 45)).toBe(15);
    expect(verdictMarginMinutes("transit", 45, 30)).toBe(15);
  });

  it("drops the margin when the verdict kept an earlier, now-slower call", () => {
    // Earlier call was Drive, transit is now 6 min faster: never say "Drive · 6 min faster".
    expect(verdictMarginMinutes("drive", 40, 34)).toBeNull();
    expect(verdictMarginMinutes("transit", 34, 40)).toBeNull();
  });

  it("reports the gap for a toss-up and nothing without both times", () => {
    expect(verdictMarginMinutes("same", 30, 33)).toBe(3);
    expect(verdictMarginMinutes("drive", null, 30)).toBeNull();
    expect(verdictMarginMinutes("uncertain", 30, 40)).toBeNull();
  });
});

describe("Arrive By counts parking for the drive", () => {
  it("does not call a drive on time when parking makes it late", () => {
    // 6:25, need to be downtown by 7:00. 30 min of road + ~10 min to park and walk in.
    const late = driveEstimate({
      drive: { trafficMinutes: 30, lowMinutes: 28, highMinutes: 33, delayMinutes: 0, fetchedAt: nowMs, trafficBasis: "live" },
      access: downtown,
      nowSeconds: at(6, 25),
      leaveAtSeconds: at(6, 25),
      nowMs,
      carAvailable: true,
      targetArrivalSeconds: at(7),
    });
    expect(late.arrivalTime).toBe(at(7, 5));
    expect(late.arrivalMarginMinutes).toBe(-5);
    const decision = decideArrival(late, rail(60), at(7));
    expect(decision.driveMarginMinutes).toBe(-5);
  });
});

describe("transit uses timetable evidence, not invented slack", () => {
  it("arrives at the scheduled time with no made-up range", () => {
    const item = rail(50);
    expect(item.earliestArrival).toBe(at(6, 50));
    expect(item.latestArrival).toBe(at(6, 50));
    expect(item.uncertaintyMinutes).toBe(0);
    expect(item.tightestConnectionMinutes).toBeNull();
  });

  it("measures connection slack after the walk between vehicles", () => {
    const item = rail(55, 0, [
      { mode: "rail", depart_seconds: at(6), arrive_seconds: at(6, 30), minutes: 30 },
      { mode: "walk", depart_seconds: at(6, 30), arrive_seconds: at(6, 33), minutes: 3 },
      { mode: "bus", depart_seconds: at(6, 35), arrive_seconds: at(6, 55), minutes: 20 },
    ]);
    expect(item.tightestConnectionMinutes).toBe(2);
  });

  it("does not treat a tight transfer as safe if things run late", () => {
    // Both on time by 7:00. Transit has a 1 min connection; drive's late end still makes it.
    const transit = rail(50, 0, [
      { mode: "rail", depart_seconds: at(6), arrive_seconds: at(6, 30), minutes: 30 },
      { mode: "bus", depart_seconds: at(6, 31), arrive_seconds: at(6, 50), minutes: 19 },
    ]);
    const car = drive(30, 28, 34); // door: 40 typical, latest 34 + 14 = 48 min
    const decision = decideArrival(car, transit, at(7));
    expect(decision.state).toBe("drive");
  });
});

describe("evidence age is measured against the clock", () => {
  it("treats a drive time fetched long ago as stale at decision time", () => {
    const fresh = drive(30); // fetched at nowMs, looks current when built
    vi.setSystemTime(nowMs + 30 * 60_000);
    try {
      expect(decideTrip(fresh, rail(60)).state).toBe("uncertain");
    } finally {
      vi.setSystemTime(nowMs);
    }
  });
});

describe("Mapbox fallback drive evidence", () => {
  const sample = (extra: Record<string, unknown>) =>
    driveEstimate({
      drive: {
        trafficMinutes: 28,
        lowMinutes: 28,
        highMinutes: 28,
        delayMinutes: 0,
        fetchedAt: nowMs,
        trafficBasis: "live",
        ...extra,
      },
      access: { label: "none", lowMin: 0, typicalMin: 0, highMin: 0 },
      nowSeconds: at(6),
      nowMs,
      carAvailable: true,
    });

  it("is marked partial and the verdict is never 'high' confidence", () => {
    for (const extra of [
      { provider: "mapbox" },
      { provider: "tomtom", typicalChecked: false, incidentsAvailable: false },
    ]) {
      const thin = sample(extra);
      expect(thin.source.partial).toBe(true);
      expect(decideTrip(thin, rail(70)).state).toBe("drive");
      expect(decideTrip(thin, rail(70)).confidence).toBe("moderate");
    }
    // A TomTom future estimate never has a baseline; a live TomTom baseline miss with incidents
    // checked is still real context: both stay "high".
    for (const extra of [
      { provider: "tomtom", trafficBasis: "future-estimate", typicalChecked: false, incidentsAvailable: false },
      { provider: "tomtom", typicalChecked: false, incidentsAvailable: true },
    ]) {
      const normal = sample(extra);
      expect(normal.source.partial).toBeUndefined();
      expect(decideTrip(normal, rail(70)).confidence).toBe("high");
    }
    const full = sample({ provider: "tomtom", typicalChecked: true, incidentsAvailable: true });
    expect(full.source.partial).toBeUndefined();
    expect(decideTrip(full, rail(70)).confidence).toBe("high");
  });
});
