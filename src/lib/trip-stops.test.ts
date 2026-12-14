import { describe, expect, it, vi } from "vitest";
import { createTripStopFinder, type StopRpc } from "./trip-stops";

const ORIGIN = { lat: 21.3358, lon: -158.0582 };
const DEST = { lat: 21.308645, lon: -157.861772 };

function fakeRpc(overrides: { failOnce?: boolean } = {}) {
  let failed = false;
  const calls: string[] = [];
  const rpc: StopRpc = async (name, args) => {
    calls.push(`${name}:${String(args["p_toward_rail"] ?? "")}`);
    if (overrides.failOnce && !failed && name === "directional_dest_stop") {
      failed = true;
      return { data: null, error: new Error("boom") };
    }
    return { data: [{ stop_id: `${name}-${String(args["p_toward_rail"] ?? "")}` }], error: null };
  };
  return { rpc, calls };
}

describe("trip stop finder", () => {
  it("finds the three stops, the same ones a plain lookup would", async () => {
    const { rpc } = fakeRpc();
    const stops = await createTripStopFinder(rpc).find(ORIGIN, DEST);
    expect(stops.rail?.stop_id).toBe("nearest_stop-");
    expect(stops.out?.stop_id).toBe("directional_dest_stop-false");
    expect(stops.back?.stop_id).toBe("directional_dest_stop-true");
  });

  it("asks the destination once when it was warmed before the start was known", async () => {
    const { rpc, calls } = fakeRpc();
    const finder = createTripStopFinder(rpc);
    finder.warmDestination(DEST);
    expect(calls).toEqual(["directional_dest_stop:false", "directional_dest_stop:true"]);
    await finder.find(ORIGIN, DEST);
    expect(calls.filter((c) => c.startsWith("directional")).length).toBe(2);
    expect(calls.filter((c) => c.startsWith("nearest")).length).toBe(1);
  });

  it("starts the destination and the start lookups together", async () => {
    const order: string[] = [];
    const rpc: StopRpc = (name) => {
      order.push(name);
      return new Promise((resolve) => setTimeout(() => resolve({ data: [], error: null }), 5));
    };
    await createTripStopFinder(rpc).find(ORIGIN, DEST);
    expect(order.slice(0, 3).sort()).toEqual([
      "directional_dest_stop",
      "directional_dest_stop",
      "nearest_stop",
    ]);
  });

  it("does not remember a failed destination answer", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { rpc, calls } = fakeRpc({ failOnce: true });
    const finder = createTripStopFinder(rpc);
    const first = await finder.find(ORIGIN, DEST);
    expect(first.out).toBeUndefined();
    const second = await finder.find(ORIGIN, DEST);
    expect(second.out?.stop_id).toBe("directional_dest_stop-false");
    expect(calls.filter((c) => c.startsWith("directional")).length).toBe(4);
    spy.mockRestore();
  });

  it("keeps different destinations apart", async () => {
    const { rpc, calls } = fakeRpc();
    const finder = createTripStopFinder(rpc);
    await finder.find(ORIGIN, DEST);
    await finder.find(ORIGIN, { lat: 21.28, lon: -157.83 });
    expect(calls.filter((c) => c.startsWith("directional")).length).toBe(4);
  });
});
