import { describe, expect, it, vi } from "vitest";

const planned = vi.fn();
vi.mock("@/lib/rate-limit.server", () => ({ rateLimit: () => ({}) }));
vi.mock("./transit-plan.server", () => ({
  plannerClient: vi.fn(),
  planTripOnServer: async (ctx: unknown) => {
    planned(ctx);
    return {
      options: [],
      unchecked: { skyline: false, bus: false },
      failed: false,
      overBudget: false,
      timing: { ms: 1 },
    };
  },
}));

const { planTripResolvingStops } = await import("./transit-plan.functions");
import type { TripPlanInput } from "./transit-plan.functions";
import type { StopRpc } from "./trip-stops";

const input = (
  over: Partial<TripPlanInput["tripDirection"]> = {},
  inbound = false,
): TripPlanInput => ({
  arrivalStationId: null,
  arriveByTarget: null,
  browseStations: [],
  vehicleToStation: "vehicle",
  inbound,
  now: "2026-12-14T08:00:00.000Z",
  nowSeconds: 36_000,
  planMode: "leave-now",
  scheduleAfterSeconds: 36_000,
  homeStopId: "",
  destStopId: "",
  resolveStops: true,
  tripDirection: {
    inbound,
    reverseTrip: false,
    departingFromSavedHome: false,
    arrivingAtSavedHome: false,
    from: { lat: 21.3358, lon: -158.0582 },
    to: { lat: 21.308645, lon: -157.861772 },
    ...over,
  },
});

const rpc: StopRpc = async (name, args) => ({
  data: [
    {
      stop_id: name === "nearest_stop" ? "10047" : args["p_toward_rail"] === true ? "back" : "2288",
    },
  ],
  error: null,
});

describe("trip search that finds its own stops", () => {
  it("plans with the stops it found, the home station also being the arrival station", async () => {
    const answer = await planTripResolvingStops(input(), rpc);
    expect(answer.resolvedStops).toEqual({ homeStopId: "10047", destStopId: "2288" });
    const ctx = planned.mock.calls.at(-1)?.[0] as {
      arrivalStationId: string;
      setup: { homeStopId: string; destStopId: string };
    };
    expect(ctx.setup.homeStopId).toBe("10047");
    expect(ctx.setup.destStopId).toBe("2288");
    expect(ctx.arrivalStationId).toBe("10047");
  });

  it("refuses inbound and reversed trips, which the phone resolves itself", async () => {
    await expect(planTripResolvingStops(input({}, true), rpc)).rejects.toThrow();
    await expect(planTripResolvingStops(input({ reverseTrip: true }), rpc)).rejects.toThrow();
  });
});
