import { beforeEach, describe, expect, it, vi } from "vitest";

const drive = (minutes: number) => ({
  trafficMinutes: minutes,
  typicalChecked: true,
  typicalMinutes: 30,
  delayMinutes: 0,
  corridorLabel: "H-1",
  fetchedAt: 0,
  path: [],
  trafficSections: [],
  trafficBasis: "live" as const,
});

const sharedTripCheck = vi.fn();
const freshDrive = vi.fn();
vi.mock("./trip-check.server", () => ({ sharedTripCheck }));
vi.mock("./fresh-drive.server", () => ({ freshDrive }));
vi.mock("@/lib/transit-plan.server", () => ({ plannerClient: vi.fn() }));
vi.mock("@/lib/weather.functions", () => ({ getHourly: vi.fn(), periodAt: vi.fn() }));

const HST_8AM = Date.UTC(2026, 11, 14, 18, 0, 0);
const HST_11PM = Date.UTC(2026, 11, 15, 9, 0, 0);

let liveTraffic: typeof import("./home-live.server").liveTraffic;
beforeEach(async () => {
  vi.resetModules();
  sharedTripCheck.mockReset();
  freshDrive.mockReset();
  ({ liveTraffic } = await import("./home-live.server"));
});

describe("home strip drive readings", () => {
  it("eastbound is the picker's shared Kapolei to Downtown reading, no second route", async () => {
    sharedTripCheck.mockResolvedValue({ drive: drive(41) });
    const east = await liveTraffic("eastbound", HST_8AM);
    expect(east?.minutes).toBe(41);
    expect(freshDrive).not.toHaveBeenCalled();
  });

  it("westbound is read once and shared for 10 minutes", async () => {
    vi.useFakeTimers();
    freshDrive.mockResolvedValue(drive(33));
    const at = (ms: number) => {
      vi.setSystemTime(HST_8AM + ms);
      return HST_8AM + ms;
    };
    await liveTraffic("westbound", at(0));
    await liveTraffic("westbound", at(9 * 60_000));
    expect(freshDrive).toHaveBeenCalledTimes(1);
    await liveTraffic("westbound", at(11 * 60_000));
    vi.useRealTimers();
    expect(freshDrive).toHaveBeenCalledTimes(2);
  });

  it("shows no drive line, and asks TomTom for nothing, 10 PM to 5 AM", async () => {
    expect(await liveTraffic("eastbound", HST_11PM)).toBeNull();
    expect(await liveTraffic("westbound", HST_11PM)).toBeNull();
    expect(sharedTripCheck).not.toHaveBeenCalled();
    expect(freshDrive).not.toHaveBeenCalled();
  });
});
