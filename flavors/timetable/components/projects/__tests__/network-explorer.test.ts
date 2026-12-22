import {
  openAt,
  zoomAround,
} from "@/flavors/timetable/components/projects/network-explorer";
import { describe, expect, it } from "vitest";

describe("openAt", () => {
  it("centres a map that fits its frame", () => {
    expect(openAt(1400, 1000, 1, 100)).toBe(200);
  });

  it("opens a narrow frame at the left edge when the focus is on screen there", () => {
    // 390 frame, 1384 map at 0.8: the focus at 290 map px is 232 px in.
    expect(openAt(390, 1384, 0.8, 290)).toBe(24);
  });

  it("centres a narrow frame on a focus further in", () => {
    // The focus at 700 map px is 560 px in: centred, it lands mid-frame.
    expect(openAt(390, 1384, 0.8, 700)).toBeCloseTo(195 - 560);
  });

  it("never opens past the map's edges", () => {
    expect(openAt(390, 1384, 0.8, 0)).toBe(24);
    expect(openAt(390, 1384, 0.8, 1384)).toBe(390 - 1384 * 0.8 - 24);
  });
});

describe("zoomAround", () => {
  it("keeps the point under the zoom where it was", () => {
    const t = { x: -40, y: 10, scale: 1 };
    const next = zoomAround(t, 1.25, 200, 120);
    // The map point under (200, 120) before and after the zoom.
    const before = { x: (200 - t.x) / t.scale, y: (120 - t.y) / t.scale };
    const after = {
      x: (200 - next.x) / next.scale,
      y: (120 - next.y) / next.scale,
    };
    expect(next.scale).toBe(1.25);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it("stops at the zoom limits", () => {
    expect(zoomAround({ x: 0, y: 0, scale: 2.2 }, 1.25, 0, 0).scale).toBe(2.2);
    expect(
      zoomAround({ x: 0, y: 0, scale: 0.64 }, 0.8, 0, 0).scale
    ).toBeCloseTo(0.64);
  });
});
