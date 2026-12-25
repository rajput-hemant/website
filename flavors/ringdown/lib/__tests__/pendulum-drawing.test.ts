import {
  bobBands,
  bobShadow,
  bracketDrawing,
  onCard,
  onStage,
  PENDULUM,
} from "@/flavors/ringdown/lib/harmonograph/pendulum-drawing";
import { describe, expect, it } from "vitest";

describe("the drawn tuning pendulum", () => {
  it("projects with the scene's view: right is right, up is up, near falls lower", () => {
    expect(onStage([1, 0, 0]).x).toBeCloseTo(Math.cos(PENDULUM.yaw), 3);
    expect(onStage([0, 1, 0]).y).toBeCloseTo(-Math.cos(PENDULUM.pitch), 3);
    // Seen a little from above, a point nearer the reader sits lower.
    expect(onStage([0, 0, 1]).y).toBeGreaterThan(0);
  });

  it("casts the shadow on the card, down and to the right along the lamp", () => {
    const [, , z] = onCard([0, 0, 0]);
    expect(z).toBe(PENDULUM.ground);
    const off = onStage(onCard([0, 0, 0]));
    expect(off.x).toBeGreaterThan(1);
    expect(off.y).toBeGreaterThan(0);
    expect(bobShadow().dx).toBe(off.x);
  });

  it("turns the bob in eight bands, tail first and collar last", () => {
    const bands = bobBands();
    expect(bands).toHaveLength(8);
    expect(bands[0]?.steel).toBe(true);
    expect(bands[1]?.steel).toBe(true);
    expect(bands.slice(2).every((b) => !b.steel)).toBe(true);
    // The drum is cut along its turning on the shaded side.
    expect(bands[4]?.lines.length ?? 0).toBeGreaterThan(0);
  });

  it("holds the cock with two screws either side of the pivot", () => {
    const { screws } = bracketDrawing();
    expect(screws).toHaveLength(2);
    expect(screws[0]?.x ?? 0).toBeLessThan(0);
    expect(screws[1]?.x ?? 0).toBeGreaterThan(0);
  });
});
