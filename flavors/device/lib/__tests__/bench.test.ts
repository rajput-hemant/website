import {
  benchFrames,
  benchPoint,
  SLOTS_MIN,
  slotsFor,
} from "@/flavors/device/lib/bench";
import { describe, expect, it } from "vitest";

describe("the lab's logic board", () => {
  it("has a frame per board and one for no board", () => {
    const frames = benchFrames(["Signature field", "Other"]);
    expect(frames).toHaveLength(3);
    expect(frames[0]?.on.length).toBeGreaterThan(0);
    // The selected board's strip cell is in the signal colour.
    expect(frames[0]?.signal.length).toBeGreaterThan(0);
    expect(frames[2]?.signal).toBe("");
    expect(frames[0]?.on).not.toBe(frames[1]?.on);
  });

  it("sets the slots side by side along the board's back edge, spares empty", () => {
    const one = slotsFor(1);
    expect(one).toHaveLength(SLOTS_MIN);
    const four = slotsFor(4);
    expect(four).toHaveLength(4);
    for (const slots of [one, four]) {
      for (let i = 1; i < slots.length; i++) {
        const a = slots[i - 1];
        const b = slots[i];
        expect((b?.x ?? 0) - ((a?.x ?? 0) + (a?.w ?? 0))).toBeCloseTo(14, 0);
      }
      const end = slots.at(-1);
      expect((end?.x ?? 0) + (end?.w ?? 0)).toBeLessThanOrEqual(572.1);
    }
  });

  it("draws the board in the unit's three-quarter view", () => {
    // The long edge climbs to the right; the front comes down the page.
    const [x0, y0] = benchPoint(0, 0);
    const [x1, y1] = benchPoint(100, 0);
    const [x2, y2] = benchPoint(0, 100);
    expect(x1).toBeGreaterThan(x0);
    expect(y1).toBeLessThan(y0);
    expect(y2).toBeGreaterThan(y0);
    expect(x2).toBeGreaterThan(x0);
    // Height stands straight up.
    expect(benchPoint(10, 10, 30)[1]).toBeCloseTo(benchPoint(10, 10)[1] - 30);
    expect(benchPoint(10, 10, 30)[0]).toBe(benchPoint(10, 10)[0]);
  });
});
