import {
  anchorsFor,
  dialAngle,
  drawUnit,
} from "@/flavors/device/lib/scene/drawing";
import { poseFor, poses, projector } from "@/flavors/device/lib/scene/poses";
import { describe, expect, it } from "vitest";

describe("device scene drawing", () => {
  it("projects the target to the middle of the slot", () => {
    for (const pose of Object.values(poses)) {
      const p = projector(pose)(pose.target);
      expect(p.x).toBeCloseTo(0.5, 5);
      expect(p.y).toBeCloseTo(0.5, 5);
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

  it("turns the dial once round the whole range", () => {
    expect(dialAngle(0, 8)).toBe(0);
    expect(dialAngle(4, 8)).toBeCloseTo(Math.PI);
  });
});
