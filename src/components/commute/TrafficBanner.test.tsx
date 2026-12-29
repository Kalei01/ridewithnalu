import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { TrafficNow, TrafficReport } from "@/lib/traffic-view";
import { TrafficBanner } from "./TrafficBanner";

const useTrafficNow = vi.hoisted(() => vi.fn());
vi.mock("@/components/commute/use-traffic-now", () => ({ useTrafficNow }));
vi.mock("@/components/commute/RoadworkTile", () => ({ RoadworkTile: () => null }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

const now = Date.UTC(2026, 11, 28, 20);
const data: TrafficNow = {
  checked: true,
  checkedAtMs: now - 60_000,
  nowMs: now,
  newestMs: now - 60_000,
  stale: false,
  reports: [],
};

function html(value: TrafficNow | undefined, isError = false, mapIncidentIds: string[] = []) {
  useTrafficNow.mockReturnValue({ data: value, isLoading: false, isError });
  return renderToStaticMarkup(<TrafficBanner mapIncidentIds={new Set(mapIncidentIds)} />);
}

describe("TrafficBanner police feed updates", () => {
  it("shows no accidents only for a current feed", () => {
    expect(html(data)).toContain("No accidents reported");
    const stale = html({ ...data, stale: true });
    expect(stale).not.toContain("No accidents reported");
    expect(stale).not.toContain("border-primary/60");
    expect(stale).toContain("Couldn’t update police reports");
    expect(stale).toContain("That doesn’t mean the roads are clear.");
  });
  it("keeps available accident rows but marks them as cached", () => {
    const stale = html({
      ...data,
      stale: true,
      reports: [
        {
          id: "fixture-1",
          kind: "collision",
          label: "Accident",
          place: "H-1 eastbound",
          area: "Honolulu",
          freeway: true,
          atMs: now - 5 * 60_000,
        },
      ],
    });
    expect(stale).toContain("H-1 eastbound");
    expect(stale).toContain("Last available police reports");
    expect(stale).toContain("couldn’t update");
    expect(stale).not.toContain("No other road accidents reported");
  });
  it("distinguishes a network refresh failure from a quiet feed", () => {
    const stale = html(data, true);
    expect(stale).toContain("Couldn’t update police reports");
    expect(stale).not.toContain("No recent police reports");
    expect(html(undefined, true)).toContain("Police reports unavailable");
  });
});

const placed: TrafficReport = {
  id: "fixture-placed",
  kind: "collision",
  label: "Accident",
  place: "H-1 eastbound",
  area: "Honolulu",
  freeway: true,
  atMs: now - 5 * 60_000,
  spot: { lat: 21.28, lon: -157.83, radiusM: 80, exact: true },
};

describe("TrafficBanner map availability", () => {
  it("shows map navigation only when the actual nearby map contains that report", () => {
    const current = { ...data, reports: [placed] };
    const remote = html(current);
    expect(remote).toContain("H-1 eastbound");
    expect(remote).not.toContain('aria-label="Show on map"');
    expect(remote).toContain('aria-label="View report"');
    expect(html(current, false, [placed.id])).toContain('aria-label="Show on map"');
  });
});
