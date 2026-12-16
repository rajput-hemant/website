import {
  aim,
  approach,
  breath,
  LEAN_YAW,
  poseFor,
  SCROLL_YAW,
  type Pose,
} from "@/flavors/lens/lib/scene/pose";
import { describe, expect, it } from "vitest";

describe("lens pose", () => {
  it("has a pose per page and falls back to the index", () => {
    expect(poseFor("work")).not.toEqual(poseFor("index"));
    expect(poseFor("nowhere")).toEqual(poseFor("index"));
  });

  it("turns with scroll and leans toward the pointer, clamped", () => {
    const base = poseFor("index");
    const out: Pose = { yaw: 0, pitch: 0, roll: 0 };
    const result = aim(base, 1, 1, 0, out);
    expect(result).toBe(out);
    expect(out.yaw).toBeCloseTo(base.yaw + SCROLL_YAW + LEAN_YAW);
    aim(base, 5, 9, 0, out);
    expect(out.yaw).toBeCloseTo(base.yaw + SCROLL_YAW + LEAN_YAW);
    aim(base, 0.5, 0, 1, out);
    expect(out.pitch).toBeLessThan(base.pitch);
  });

  it("approaches a target at the same pace at any frame rate", () => {
    let at60 = 0;
    for (let i = 0; i < 60; i++) at60 = approach(at60, 1, 0.1, 1 / 60);
    let at120 = 0;
    for (let i = 0; i < 120; i++) at120 = approach(at120, 1, 0.1, 1 / 120);
    expect(at60).toBeCloseTo(at120, 5);
    expect(approach(0.99995, 1, 0.1, 1 / 60)).toBe(1);
  });

  it("breathes in the middle of a re-form only", () => {
    expect(breath(0)).toBe(0);
    expect(breath(0.5)).toBeCloseTo(1);
    expect(breath(1)).toBeCloseTo(0);
    expect(breath(2)).toBeCloseTo(0);
  });
});
