import { openAt } from "@/flavors/timetable/components/projects/network-explorer";
import { describe, expect, it } from "vitest";

describe("openAt", () => {
  it("centres a map that fits its frame", () => {
    expect(openAt(1400, 1000, 1, 100)).toBe(200);
  });

  it("centres a narrow frame on the focus", () => {
    // 390 frame, 1384 map at 0.8: the focus at 290 map px lands mid-frame.
    expect(openAt(390, 1384, 0.8, 290)).toBeCloseTo(195 - 232);
  });

  it("never opens past the map's edges", () => {
    expect(openAt(390, 1384, 0.8, 0)).toBe(24);
    expect(openAt(390, 1384, 0.8, 1384)).toBe(390 - 1384 * 0.8 - 24);
  });
});
