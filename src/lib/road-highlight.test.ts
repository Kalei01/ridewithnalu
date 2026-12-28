import { describe, expect, it } from "vitest";
import { roadStretch, type Road } from "./road-highlight";

const at = { lat: 21.3, lon: -157.85, freeway: false };
const street = (lat: number, freeway = false): Road => ({
  line: [
    [-157.87, lat],
    [-157.83, lat],
  ],
  freeway,
});

describe("roadStretch", () => {
  it("highlights only the road at the report, and only nearby", () => {
    const found = roadStretch([street(21.3), street(21.302)], at);
    expect(found).toHaveLength(1);
    expect(found[0]!.every(([lon, lat]) => lat === 21.3 && Math.abs(lon - at.lon) < 0.0036)).toBe(
      true,
    );
  });
  it("draws nothing when no road is close", () => {
    expect(roadStretch([street(21.302)], at)).toEqual([]);
  });
  it("keeps a freeway report off the street that crosses it, and off the other side", () => {
    const cross: Road = {
      line: [
        [-157.85, 21.29],
        [-157.85, 21.31],
      ],
      freeway: false,
    };
    const found = roadStretch([street(21.3, true), street(21.30022, true), cross], {
      ...at,
      freeway: true,
    });
    expect(found).toHaveLength(1);
    expect(found[0]!.every(([, lat]) => lat === 21.3)).toBe(true);
  });
  it("follows a road cut into pieces", () => {
    const pieces: Road[] = [
      {
        line: [
          [-157.852, 21.3],
          [-157.85, 21.3],
        ],
        freeway: true,
      },
      {
        line: [
          [-157.85, 21.3],
          [-157.848, 21.3],
        ],
        freeway: true,
      },
      {
        line: [
          [-157.848, 21.3],
          [-157.846, 21.3],
        ],
        freeway: true,
      },
    ];
    expect(roadStretch(pieces, { ...at, freeway: true })).toHaveLength(3);
  });
});
