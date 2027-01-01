import {
  clipLine,
  clipPolygon,
  windowOf,
} from "@/flavors/raking/lib/garden/clip";
import { describe, expect, it } from "vitest";

const win = windowOf(100, 50, 10);

describe("clipLine", () => {
  it("keeps a line wholly inside as it is", () => {
    const line: [number, number][] = [
      [0, 0],
      [50, 20],
      [100, 50],
    ];
    expect(clipLine(line, win)).toEqual([line]);
  });

  it("cuts a line where it leaves and where it comes back", () => {
    const runs = clipLine(
      [
        [50, 20],
        [-1e7, 20],
        [50, 30],
      ],
      win
    );
    expect(runs).toHaveLength(2);
    expect(runs[0]?.[1]?.[0]).toBeCloseTo(-10);
    expect(runs[1]?.[0]?.[0]).toBeCloseTo(-10);
    expect(runs[1]?.[1]).toEqual([50, 30]);
  });

  it("drops a line wholly off the picture", () => {
    expect(
      clipLine(
        [
          [-500, -500],
          [-400, -600],
        ],
        win
      )
    ).toEqual([]);
  });

  it("keeps a segment that passes through with both ends outside", () => {
    const runs = clipLine(
      [
        [-1e6, 25],
        [1e6, 25],
      ],
      win
    );
    expect(runs).toHaveLength(1);
    expect(runs[0]?.[0]?.[0]).toBeCloseTo(-10);
    expect(runs[0]?.[1]?.[0]).toBeCloseTo(110);
  });
});

describe("clipPolygon", () => {
  it("cuts a fill to the window's edge", () => {
    const poly = clipPolygon(
      [
        [50, 25],
        [-1e6, 0],
        [-1e6, 50],
      ],
      win
    );
    expect(poly.length).toBeGreaterThanOrEqual(3);
    for (const [x, y] of poly) {
      expect(x).toBeGreaterThanOrEqual(-10);
      expect(y).toBeGreaterThanOrEqual(-10);
      expect(y).toBeLessThanOrEqual(60);
    }
  });

  it("is empty for a fill wholly off the picture", () => {
    expect(
      clipPolygon(
        [
          [300, 0],
          [400, 0],
          [350, 40],
        ],
        win
      )
    ).toEqual([]);
  });
});
