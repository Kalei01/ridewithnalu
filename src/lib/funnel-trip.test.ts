import { describe, expect, it } from "vitest";
import { advanceFunnelTrip, initialFunnelTrip } from "./funnel-trip";

describe("trip funnel timer", () => {
  it("preserves the first loading timestamp until the answer appears", () => {
    const started = advanceFunnelTrip(initialFunnelTrip, "a", true, false, 1000);
    expect(started.tried).toBe(true);
    const stillLoading = advanceFunnelTrip(started.state, "a", true, true, 3000);
    expect(stillLoading.tried).toBe(false);
    expect(stillLoading.seconds).toBeNull();
    const completed = advanceFunnelTrip(stillLoading.state, "a", false, true, 8500);
    expect(completed.tried).toBe(false);
    expect(completed.seconds).toBe(7.5);
    expect(advanceFunnelTrip(completed.state, "a", false, true, 9000).seconds).toBeNull();
  });
  it("starts a new timer for a changed destination rather than inheriting the previous one", () => {
    const a = advanceFunnelTrip(initialFunnelTrip, "a", true, false, 1000);
    const b = advanceFunnelTrip(a.state, "b", true, false, 5000);
    expect(b.tried).toBe(true);
    expect(advanceFunnelTrip(b.state, "b", false, true, 8000).seconds).toBe(3);
  });
  it("does not record an idle or cleared destination; an immediately available answer is zero seconds", () => {
    const idle = advanceFunnelTrip(initialFunnelTrip, "a", false, false, 1000);
    expect(idle.tried).toBe(false);
    const a = advanceFunnelTrip(idle.state, "a", true, false, 2000);
    const cleared = advanceFunnelTrip(a.state, null, false, false, 3000);
    expect(cleared.tried).toBe(false);
    expect(cleared.seconds).toBeNull();
    expect(advanceFunnelTrip(cleared.state, "a", false, true, 4000)).toMatchObject({
      tried: true,
      seconds: 0,
    });
  });
});
