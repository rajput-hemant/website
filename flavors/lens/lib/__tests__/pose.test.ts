import {
  aim,
  approach,
  breath,
  LEAN_YAW,
  poseFor,
  project,
  restPose,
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

  it("rests nearly face on, so the word under the glass stays readable", () => {
    for (const route of ["index", "project", "about", "work", "now", "lab"]) {
      const pose = restPose(route, 0.35);
      expect(Math.abs(pose.yaw)).toBeLessThan(0.5);
      expect(Math.abs(pose.pitch)).toBeLessThan(0.3);
    }
    expect(restPose("index", 0)).toEqual(poseFor("index"));
  });

  it("projects a point the way the scene turns the glass", () => {
    const out: [number, number] = [0, 0];
    const still = { yaw: 0, pitch: 0, roll: 0 };
    expect(project(1, 0, 0, still, 8, out)).toEqual([1, 0]);
    // A quarter roll takes +x to +y.
    project(1, 0, 0, { yaw: 0, pitch: 0, roll: Math.PI / 2 }, 8, out);
    expect(out[0]).toBeCloseTo(0);
    expect(out[1]).toBeCloseTo(1);
    // Yaw foreshortens the rim and brings one side nearer, so larger.
    const yawed = { yaw: 0.5, pitch: 0, roll: 0 };
    const left = project(-1, 0, 0, yawed, 8, [0, 0])[0];
    const right = project(1, 0, 0, yawed, 8, [0, 0])[0];
    expect(right).toBeLessThan(1);
    expect(Math.abs(left)).toBeGreaterThan(Math.abs(right));
  });
});
