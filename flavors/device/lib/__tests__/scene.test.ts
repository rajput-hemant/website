import {
  anchorsFor,
  dialAngle,
  drawUnderside,
  drawUnit,
  faderTravel,
} from "@/flavors/device/lib/scene/drawing";
import { SHADOW } from "@/flavors/device/lib/scene/model";
import { poseFor, poses, projector } from "@/flavors/device/lib/scene/poses";
import {
  posterPoses,
  posterViewOf,
} from "@/flavors/device/lib/scene/poster-views";
import { describe, expect, it } from "vitest";

describe("device scene drawing", () => {
  it("projects the target to the middle of the slot", () => {
    for (const pose of Object.values(poses)) {
      const p = projector(pose)(pose.target);
      expect(p.x).toBeCloseTo(0.5, 5);
      expect(p.y).toBeCloseTo(0.5, 5);
    }
  });

  it("slides each drawn cap to its stops for a motor test", () => {
    const pose = posterPoses.front;
    const mid = faderTravel(pose, [0.5, 0.5, 0.5]);
    expect(mid).toHaveLength(3);
    for (const t of mid) {
      // Opposite ways along the slot, and a visible distance each way.
      expect(Math.hypot(t.top.x, t.top.y)).toBeGreaterThan(4);
      expect(Math.hypot(t.bottom.x, t.bottom.y)).toBeGreaterThan(4);
      expect(t.top.x * t.bottom.x + t.top.y * t.bottom.y).toBeLessThan(0);
    }
    // A cap already at its top stop has no way up to go.
    for (const t of faderTravel(pose, [1, 1, 1])) {
      expect(Math.hypot(t.top.x, t.top.y)).toBeLessThan(0.5);
    }
  });

  it("falls back to the hero for another edition's route", () => {
    expect(poseFor("jewel")).toBe(poses.home);
  });

  it("keeps the drawn unit and its callouts inside the slot", () => {
    for (const pose of Object.values(poses)) {
      const d = drawUnit(pose);
      for (const shape of d.shapes) {
        for (const pt of shape.hull) {
          expect(pt.x).toBeGreaterThanOrEqual(0);
          expect(pt.x).toBeLessThanOrEqual(d.width);
          expect(pt.y).toBeGreaterThanOrEqual(0);
          expect(pt.y).toBeLessThanOrEqual(d.height);
        }
      }
      for (const a of Object.values(anchorsFor(pose))) {
        expect(a.x).toBeGreaterThan(0);
        expect(a.x).toBeLessThan(100);
      }
    }
  });

  it("keeps the visible floor shadow inside the slot, which clips it", () => {
    // Past 95% of its radius the falloff is too faint to show a cut edge.
    for (const pose of Object.values(poses)) {
      const project = projector(pose);
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        const p = project([
          Math.cos(a) * SHADOW.w * 0.5 * 0.95,
          0,
          Math.sin(a) * SHADOW.d * 0.5 * 0.95,
        ]);
        expect(p.x).toBeGreaterThan(0);
        expect(p.x).toBeLessThan(1);
        expect(p.y).toBeGreaterThan(0);
        expect(p.y).toBeLessThan(1);
      }
    }
  });

  it("turns the dial once round the whole range", () => {
    expect(dialAngle(0, 8)).toBe(0);
    expect(dialAngle(4, 8)).toBeCloseTo(Math.PI);
  });

  it("draws the unit turned over for the underside, with its label and feet inside the slot", () => {
    const d = drawUnderside(posterPoses.underside);
    const ids = d.shapes.map((shape) => shape.id);
    expect(ids[0]).toBe("shell");
    expect(ids).toContain("rating");
    expect(ids.filter((id) => id.startsWith("foot-"))).toHaveLength(4);
    for (const shape of d.shapes) {
      for (const pt of [...shape.hull, ...shape.face]) {
        expect(pt.x).toBeGreaterThanOrEqual(0);
        expect(pt.x).toBeLessThanOrEqual(d.width);
        expect(pt.y).toBeGreaterThanOrEqual(0);
        expect(pt.y).toBeLessThanOrEqual(d.height);
      }
    }
    // The rating plate's leader lands on the label, not on a top face.
    const a = anchorsFor(posterPoses.underside).underside;
    const label = d.shapes.find((shape) => shape.id === "rating");
    const xs = (label?.face ?? []).map((p) => (p.x / d.width) * 100);
    const ys = (label?.face ?? []).map((p) => (p.y / d.height) * 100);
    expect(a.x).toBeGreaterThan(Math.min(...xs));
    expect(a.x).toBeLessThan(Math.max(...xs));
    expect(a.y).toBeGreaterThan(Math.min(...ys));
    expect(a.y).toBeLessThan(Math.max(...ys));
  });

  it("shows the board half opened and the plate turned over on the poster", () => {
    expect(posterViewOf("board")).toBe("board");
    expect(posterViewOf("underside")).toBe("underside");
    expect(posterViewOf("dial")).toBe("front");
    expect(posterViewOf(null)).toBe("front");
    // "Close the case" on the board's feature draws the unit shut.
    expect(posterViewOf("board", 0)).toBe("front");
    expect(posterViewOf("board", null)).toBe("board");
    expect(posterViewOf("dial", 0)).toBe("front");
    expect(posterPoses.board.explode).toBeGreaterThan(0.5);
    const shapes = drawUnit(posterPoses.board).shapes.map((shape) => shape.id);
    expect(shapes).toContain("board");
  });
});
