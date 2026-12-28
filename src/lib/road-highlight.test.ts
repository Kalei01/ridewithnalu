import { describe, expect, it } from "vitest";
import { roadStretch, type LngLat } from "./road-highlight";

const at = { lat: 21.3, lon: -157.85 };
const road: LngLat[] = [
  [-157.87, 21.3],
  [-157.83, 21.3],
];
const parallel: LngLat[] = [
  [-157.87, 21.302],
  [-157.83, 21.302],
];

describe("roadStretch", () => {
  it("highlights only the road at the report, and only nearby", () => {
    const found = roadStretch([road, parallel], at);
    expect(found).toHaveLength(1);
    expect(found[0]!.every(([lon, lat]) => lat === 21.3 && Math.abs(lon - at.lon) < 0.0036)).toBe(
      true,
    );
  });
  it("draws nothing when no road is close", () => {
    expect(roadStretch([parallel], at)).toEqual([]);
  });
});
