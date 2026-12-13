import { describe, expect, it } from "vitest";
import type { Leg, Option } from "@/lib/commute-model";
import { composeLiveSample, inSampleHours, sampleAgeMinutes, sampleIsCurrent } from "./live-sample";

const leg = (mode: Leg["mode"], a: number, b: number, extra: Partial<Leg> = {}): Leg => ({
  kind: "connect",
  mode,
  route_short: null,
  route_long: null,
  headsign: null,
  from: "A",
  to: "B",
  depart_seconds: a,
  arrive_seconds: b,
  minutes: Math.round((b - a) / 60),
  ...extra,
});
const opt = (legs: Leg[]): Option => ({
  leave_by_seconds: legs[0]!.depart_seconds!,
  depart_seconds: legs[0]!.depart_seconds!,
  arrive_seconds: legs.at(-1)!.arrive_seconds!,
  total_minutes: 0,
  legs,
});

const NOW_S = 8 * 3600; // 8:00 AM
const NOW_MS = Date.UTC(2026, 11, 14, 18, 0, 0); // 8:00 AM HST
const from = { name: "Kapolei", lat: 21.3358, lon: -158.0798 };
const to = { name: "Downtown Honolulu", lat: 21.308645, lon: -157.861772 };
const drive = (minutes: number, extra: Record<string, unknown> = {}) => ({
  trafficMinutes: minutes,
  lowMinutes: minutes,
  highMinutes: minutes,
  delayMinutes: 0,
  fetchedAt: NOW_MS - 60_000,
  trafficBasis: "live" as const,
  ...extra,
});
const skyline = opt([leg("walk", NOW_S, NOW_S + 300), leg("rail", NOW_S + 600, NOW_S + 3600)]);
const bus = opt([leg("bus", NOW_S + 300, NOW_S + 5400, { route_short: "A" })]);
const base = {
  options: [skyline, bus],
  skylineUnchecked: false,
  busUnchecked: false,
  from,
  to,
  nowMs: NOW_MS,
  nowSeconds: NOW_S,
};

describe("composeLiveSample", () => {
  it("takes the pick and its reason from the central verdict (Skyline faster)", () => {
    const sample = composeLiveSample({ ...base, drive: drive(75) })!;
    expect(sample.pick).toBe("skyline");
    expect(sample.reason).toBeTruthy();
    expect(sample.rows.map((r) => [r.key, r.minutes])).toEqual([
      ["drive", 75],
      ["skyline", 60],
      ["bus", 90],
    ]);
  });

  it("picks Drive when it is clearly faster", () => {
    const sample = composeLiveSample({ ...base, drive: drive(30) })!;
    expect(sample.pick).toBe("drive");
  });

  it("makes no confident call when the drive time is the Mapbox fallback", () => {
    const sample = composeLiveSample({ ...base, drive: drive(30, { provider: "mapbox" }) })!;
    expect(sample.pick).toBeNull();
    expect(sample.reason).toBeNull();
    expect(sample.driveSource).toBe("mapbox");
    expect(sample.rows[0]?.minutes).toBe(30);
  });

  it("shows nothing without a live drive reading or any transit trip", () => {
    expect(composeLiveSample({ ...base, drive: null })).toBeNull();
    expect(
      composeLiveSample({ ...base, drive: drive(30, { trafficBasis: "future-estimate" }) }),
    ).toBeNull();
    expect(composeLiveSample({ ...base, drive: drive(30), options: [] })).toBeNull();
  });

  it("marks a failed search as unchecked, not as 'no trip'", () => {
    const sample = composeLiveSample({
      ...base,
      drive: drive(30),
      options: [bus],
      skylineUnchecked: true,
    })!;
    expect(sample.rows[1]).toEqual({ key: "skyline", minutes: null, empty: "unchecked" });
    const none = composeLiveSample({ ...base, drive: drive(30), options: [bus] })!;
    expect(none.rows[1]?.empty).toBe("none");
  });

  it("names no winner when a search failed (a way may be missing)", () => {
    const sample = composeLiveSample({
      ...base,
      drive: drive(30),
      options: [bus],
      skylineUnchecked: true,
    })!;
    expect(sample.pick).toBeNull();
    expect(sample.reason).toBeNull();
  });

  it("hides the card when the timetable has expired", () => {
    expect(composeLiveSample({ ...base, drive: drive(30), feedExpired: true })).toBeNull();
  });

  it("flags a Skyline trip that includes a bus", () => {
    const mixed = opt([
      leg("rail", NOW_S + 600, NOW_S + 3000),
      leg("bus", NOW_S + 3100, NOW_S + 3600),
    ]);
    const sample = composeLiveSample({ ...base, drive: drive(75), options: [mixed, bus] })!;
    expect(sample.rows[1]?.withBus).toBe(true);
    expect(sample.rows[2]?.withBus).toBeUndefined();
  });

  it("flags a Skyline trip that starts with a drive to the station", () => {
    const parkRide = opt([
      leg("drive", NOW_S, NOW_S + 600),
      leg("rail", NOW_S + 900, NOW_S + 3300),
    ]);
    const withCar = composeLiveSample({ ...base, drive: drive(75), options: [parkRide, bus] })!;
    expect(withCar.rows[1]?.withCar).toBe(true);
    const plain = composeLiveSample({ ...base, drive: drive(75) })!;
    expect(plain.rows[1]?.withCar).toBeUndefined();
  });

  it("reports the older of the drive and timetable readings", () => {
    const sample = composeLiveSample({
      ...base,
      drive: drive(30, { fetchedAt: NOW_MS - 240_000 }),
    })!;
    expect(sample.checkedAt).toBe(NOW_MS - 240_000);
  });
});

describe("staleness and hours", () => {
  it("is current for 15 minutes, then not", () => {
    const sample = { checkedAt: NOW_MS };
    expect(sampleIsCurrent(sample, NOW_MS + 15 * 60_000)).toBe(true);
    expect(sampleIsCurrent(sample, NOW_MS + 15 * 60_000 + 1)).toBe(false);
    expect(sampleAgeMinutes(sample, NOW_MS + 7.9 * 60_000)).toBe(7);
    expect(sampleAgeMinutes(sample, NOW_MS - 5000)).toBe(0);
  });

  it("checks only from 5 AM to 9 PM", () => {
    expect(inSampleHours(4)).toBe(false);
    expect(inSampleHours(5)).toBe(true);
    expect(inSampleHours(20)).toBe(true);
    expect(inSampleHours(21)).toBe(false);
  });
});
