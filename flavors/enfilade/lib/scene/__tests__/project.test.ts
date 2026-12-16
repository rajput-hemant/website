import type { Vantage } from "@/flavors/enfilade/lib/scene/hall";
import { projector } from "@/flavors/enfilade/lib/scene/project";
import { describe, expect, it } from "vitest";

const view: Vantage = { position: [0, 0, 10], target: [0, 0, 0], fov: 60 };

describe("enfilade plate projector", () => {
  it("puts the target at the centre of the plate", () => {
    const p = projector(view, 1600, 1000);
    const at = p.toPlate(p.toCamera([0, 0, 0]));
    expect(at?.[0]).toBeCloseTo(800);
    expect(at?.[1]).toBeCloseTo(500);
  });

  it("keeps right on the right and up at the top", () => {
    const p = projector(view, 1600, 1000);
    const right = p.toPlate(p.toCamera([1, 0, 0]));
    const up = p.toPlate(p.toCamera([0, 1, 0]));
    expect(right?.[0]).toBeGreaterThan(800);
    expect(up?.[1]).toBeLessThan(500);
  });

  it("hides what is behind the camera and clips what crosses it", () => {
    const p = projector(view, 1600, 1000);
    expect(p.toPlate(p.toCamera([0, 0, 20]))).toBeNull();
    expect(p.scaleAt([0, 0, 20])).toBe(0);
    expect(
      p.polygon([
        [-1, 0, 11],
        [1, 0, 11],
        [1, 1, 12],
      ])
    ).toBeNull();
    const crossing = p.polygon([
      [-1, -1, 0],
      [1, -1, 0],
      [1, -1, 20],
      [-1, -1, 20],
    ]);
    expect(crossing).not.toBeNull();
    expect(crossing ?? "").not.toContain("NaN");
  });

  it("drops a polygon that lands wholly off the plate", () => {
    const p = projector(view, 1600, 1000);
    const square = (x: number) =>
      p.polygon([
        [x, -1, 0],
        [x + 1, -1, 0],
        [x + 1, 1, 0],
        [x, 1, 0],
      ]);
    expect(square(-0.5)).not.toBeNull();
    expect(square(40)).toBeNull();
    expect(square(-41)).toBeNull();
  });

  it("draws nearer things larger", () => {
    const p = projector(view, 1600, 1000);
    expect(p.scaleAt([0, 0, 5])).toBeGreaterThan(p.scaleAt([0, 0, -5]));
  });

  it("matches the 3D camera's fitted lens on a narrow plate", () => {
    const wide = projector(view, 1600, 1000);
    const tall = projector(view, 800, 1000);
    // The same metre takes the same share of the width once the lens opens.
    const w = wide.scaleAt([0, 0, 0]) / 1600;
    const t = tall.scaleAt([0, 0, 0]) / 800;
    expect(t).toBeCloseTo(w);
  });
});
