import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SampleAnswer } from "./SampleAnswer";
import type { LiveSample } from "@/lib/home/live-sample";

const CHECKED = Date.UTC(2026, 11, 14, 18, 12); // 8:12 AM HST
const sample: LiveSample = {
  checkedAt: CHECKED,
  from: "Mililani",
  to: "Airport",
  rows: [
    { key: "drive", minutes: 30, empty: null },
    { key: "skyline", minutes: 41, empty: null },
  ],
  pick: "drive",
  reason: "Drive is faster",
  driveSource: "tomtom",
};
const html = (nowMs: number) =>
  renderToStaticMarkup(<SampleAnswer sample={sample} nowMs={nowMs} openHref="/" />);

describe("SampleAnswer age", () => {
  it("a current reading keeps its pick and live caption", () => {
    const out = html(CHECKED + 5 * 60_000);
    expect(out).toContain("Nalu says: Drive");
    expect(out).toContain("Drive is live road time");
  });

  it("an aged reading makes no pick, says As of, and dates the train and bus minutes", () => {
    const out = html(CHECKED + 40 * 60_000);
    expect(out).not.toContain("Nalu says");
    expect(out).toContain("Here is how they compared");
    expect(out).toContain("As of 8:12 AM");
    expect(out).not.toContain(
      "Drive is live road time (parking not included); Skyline and bus follow",
    );
    expect(out).toContain("41 min at 8:12 AM");
    expect(out).not.toContain("30 min at");
  });
});
