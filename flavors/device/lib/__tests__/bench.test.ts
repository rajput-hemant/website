import { benchFrames, slotsFor } from "@/flavors/device/lib/bench";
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

  it("sets the slots side by side along the board's edge", () => {
    const one = slotsFor(1);
    expect(one).toHaveLength(1);
    expect(one[0]?.w).toBe(140);
    const four = slotsFor(4);
    for (let i = 1; i < four.length; i++) {
      const a = four[i - 1];
      const b = four[i];
      expect((b?.x ?? 0) - ((a?.x ?? 0) + (a?.w ?? 0))).toBeCloseTo(12, 5);
    }
    const end = four[3];
    expect((end?.x ?? 0) + (end?.w ?? 0)).toBeLessThanOrEqual(580.01);
  });
});
