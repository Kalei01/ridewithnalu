import { describe, expect, it } from "vitest";
import { landmark, freewayReference, trafficPlace, trafficReports } from "./traffic-now";
import { trafficSpot } from "./traffic-spots";
import { trafficHeadline, type TrafficNow } from "./traffic-view";

const NOW = Date.UTC(2026, 11, 28, 6, 14); // 8:14 PM HST, Dec 27
const row = (type: string, address: string, location?: string, time = "08:00:00 PM") => ({
  type,
  address,
  location,
  date: "12/27/2026",
  time,
  area: "Aiea",
});

describe("trafficPlace", () => {
  it("reads the police freeway cross-reference", () => {
    expect(trafficPlace("218 H1E FWY", "H1E PALI OFF")).toBe("H-1 eastbound at the Pali off-ramp");
    expect(trafficPlace("127 H1w Fwy", "H1W KAAMILO OP")).toBe(
      "H-1 westbound near the Kaamilo overpass",
    );
    expect(trafficPlace("Kunia Onto H1e", "KUNIA ONTO H1E")).toBe(
      "Ramp from Kunia onto H-1 eastbound",
    );
  });
  it("drops house numbers from street reports", () => {
    expect(trafficPlace("2040 Kuhio Ave", "AMBASSADOR HOTEL")).toBe("Kuhio Avenue");
  });
});

describe("trafficReports", () => {
  it("gives every police type a plain label", () => {
    const out = trafficReports(
      [
        row("MVC", "410 Manono St"),
        row("Hazardous Driver", "105 H1e Fwy"),
        row("Traffic Complaint", "Lime St / Hauoli St"),
        row("Stalled/Hazard Veh", "127 H1w Fwy", "H1W KAAMILO OP"),
      ],
      NOW,
      3 * 3600_000,
    );
    expect(out.map((r) => r.label).sort()).toEqual([
      "Accident",
      "Stalled or hazard vehicle",
      "Traffic complaint",
      "Unsafe driver reported",
    ]);
  });
  it("drops reports older than the window", () => {
    expect(trafficReports([row("MVC", "410 Manono St", "", "01:00:00 PM")], NOW, 3600_000)).toEqual(
      [],
    );
  });
});

describe("police shorthand", () => {
  it("spells out codes, exits and numbered streets", () => {
    expect(trafficPlace("578 H3e Fwy", "HARANO TUNNEL H3E")).toBe(
      "H-3 eastbound near Harano Tunnel",
    );
    expect(trafficPlace("111 H1w Fwy", "H1W EXIT10 PC")).toBe(
      "H-1 westbound at exit 10 (Pearl City)",
    );
    expect(trafficPlace("1340 10th Ave", null)).toBe("10th Avenue");
    expect(trafficPlace("Houghtailing St / H1e Fwy", null)).toContain("H-1 eastbound");
  });
  it("keeps the direction for the map", () => {
    expect(freewayReference("H1W KAAMILO OP")?.lookup).toBe("H1 WB / KAAMILO");
  });
  it("leaves a freeway report with no known exit off the map", async () => {
    const [report] = trafficReports([row("MVC", "127 H1w Fwy", "H1W NOWHERE OFF")], NOW, 3600_000);
    const deps = { fetcher: fetch, tomtomKey: "", mapboxToken: "", now: NOW, offline: true };
    expect(await trafficSpot(report!, deps, { left: 0 })).toBeUndefined();
  });
});

describe("trafficHeadline", () => {
  const data: TrafficNow = {
    checked: true,
    checkedAtMs: NOW,
    nowMs: NOW,
    newestMs: NOW - 60 * 60_000,
    stale: false,
    reports: [],
  };
  it("does not claim no accidents when the last good police feed is stale", () => {
    expect(trafficHeadline({ ...data, newestMs: NOW - 5 * 60_000, stale: true })).toContain(
      "couldn’t update",
    );
  });
  it("identifies cached accident reports as last available, not current", () => {
    const reports = trafficReports([row("MVC", "410 Manono St")], NOW, 3 * 3600_000);
    expect(trafficHeadline({ ...data, reports, stale: true })).toContain("Last available");
    expect(trafficHeadline({ ...data, reports, stale: false })).toContain("1 accident reported");
  });
  it("does not claim no accidents when the feed has gone quiet", () => {
    expect(trafficHeadline(data)).toContain("can’t tell");
    expect(trafficHeadline({ ...data, newestMs: NOW - 5 * 60_000 })).toContain("No accidents");
  });
});

describe("landmark", () => {
  it("keeps places a driver knows and drops codes and homes", () => {
    expect(landmark("LOWES IWILEI")).toBe("Lowes Iwilei");
    expect(landmark("BY ZIPPYS KAHALA ON WAIALAE")).toBe("Zippys Kahala on Waialae");
    expect(landmark("BS 3872")).toBeUndefined();
    expect(landmark("WINDWARD VILLA CONDO")).toBeUndefined();
    expect(landmark("H1E PALI OFF")).toBeUndefined();
  });
});

describe("landmark notes", () => {
  it("drops free text about vehicles, lanes, people and homes", () => {
    for (const note of [
      "LEFT LANE BLOCKED",
      "VEH INTO POLE",
      "SEE CAD",
      "CONTACT MR LEE",
      "BLUE TOYOTA TACOMA",
      "SMITH RESIDENCE",
      "MAYOR WRIGHT HOUSING",
      "WAENA APARTMENTS",
    ])
      expect(landmark(note), note).toBeUndefined();
  });
});
