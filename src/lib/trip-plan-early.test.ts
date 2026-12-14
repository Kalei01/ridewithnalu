import { beforeEach, describe, expect, it } from "vitest";
import type { PlanWithStops, TripPlanInput } from "@/lib/transit-plan.functions";
import { clearEarlyPlan, sameQuestion, startEarlyPlan, takeEarlyPlan } from "./trip-plan-early";

const base: TripPlanInput = {
  arrivalStationId: null,
  arriveByTarget: null,
  browseStations: [],
  vehicleToStation: "vehicle",
  inbound: false,
  now: "2026-12-14T08:00:00.000Z",
  nowSeconds: 36_000,
  planMode: "leave-now",
  scheduleAfterSeconds: 36_000,
  homeStopId: "",
  destStopId: "",
  resolveStops: true,
  tripDirection: {
    inbound: false,
    reverseTrip: false,
    departingFromSavedHome: false,
    arrivingAtSavedHome: false,
    from: { lat: 21.3358, lon: -158.0582 },
    to: { lat: 21.308645, lon: -157.861772 },
  },
};
const real = (over: Partial<TripPlanInput> = {}): TripPlanInput => ({
  ...base,
  resolveStops: undefined,
  homeStopId: "10047",
  destStopId: "2288",
  arrivalStationId: "10047",
  ...over,
});
const answer = (over: Partial<PlanWithStops> = {}): PlanWithStops =>
  ({
    options: [],
    unchecked: { skyline: false, bus: false },
    failed: false,
    overBudget: false,
    timing: { ms: 1 },
    resolvedStops: { homeStopId: "10047", destStopId: "2288" },
    ...over,
  }) as unknown as PlanWithStops;

describe("early trip search", () => {
  beforeEach(() => clearEarlyPlan());

  it("is taken once when the question and the stops match", async () => {
    startEarlyPlan(base, async () => answer(), 1000);
    expect(await takeEarlyPlan(real(), 2000)).not.toBeNull();
    expect(await takeEarlyPlan(real(), 2000)).toBeNull();
  });

  it("is not used for a different question (time, access, mode, ends)", async () => {
    for (const other of [
      real({ scheduleAfterSeconds: 36_060 }),
      real({ vehicleToStation: "none" }),
      real({ planMode: "arrive-by", arriveByTarget: 40_000 }),
      real({ tripDirection: { ...base.tripDirection, to: { lat: 21.28, lon: -157.83 } } }),
    ]) {
      clearEarlyPlan();
      startEarlyPlan(base, async () => answer(), 1000);
      expect(sameQuestion(base, other)).toBe(false);
      expect(await takeEarlyPlan(other, 1500)).toBeNull();
    }
  });

  it("is not used when the server's stops differ from the phone's", async () => {
    startEarlyPlan(
      base,
      async () => answer({ resolvedStops: { homeStopId: "10053", destStopId: "2288" } }),
      1000,
    );
    expect(await takeEarlyPlan(real(), 1500)).toBeNull();
    startEarlyPlan(base, async () => answer(), 1000);
    expect(await takeEarlyPlan(real({ destStopId: "9999" }), 1500)).toBeNull();
  });

  it("is not used when it failed, ran over budget, was refused, or is over a minute old", async () => {
    startEarlyPlan(base, async () => answer({ failed: true }), 1000);
    expect(await takeEarlyPlan(real(), 1500)).toBeNull();
    startEarlyPlan(base, async () => answer({ overBudget: true }), 1000);
    expect(await takeEarlyPlan(real(), 1500)).toBeNull();
    startEarlyPlan(base, async () => Promise.reject(new Error("429")), 1000);
    expect(await takeEarlyPlan(real(), 1500)).toBeNull();
    startEarlyPlan(base, async () => answer(), 1000);
    expect(await takeEarlyPlan(real(), 1000 + 61_000)).toBeNull();
  });
});
