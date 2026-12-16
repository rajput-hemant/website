import {
  createSheetMotion,
  type MotionInput,
} from "@/flavors/broadside/lib/scene/motion";
import { poses } from "@/flavors/broadside/lib/scene/poses";
import { describe, expect, it } from "vitest";

const frame = (over: Partial<MotionInput> = {}): MotionInput => ({
  live: true,
  dt: 1 / 60,
  dy: 0,
  pose: poses.home,
  pointer: null,
  ruffleTarget: 0,
  ...over,
});

describe("createSheetMotion", () => {
  it("is still at rest, so the clock can sleep", () => {
    const motion = createSheetMotion(poses.home);
    expect(motion.step(frame())).toBe(false);
    expect(motion.bend.curl).toBe(poses.home.curl);
  });

  it("leans toward the pointer and settles once it stops", () => {
    const motion = createSheetMotion(poses.home);
    const pointer = { px: 1, py: 0 };
    expect(motion.step(frame({ pointer }))).toBe(true);
    let frames = 0;
    while (motion.step(frame({ pointer })) && frames < 1000) frames++;
    expect(frames).toBeLessThan(1000);
    expect(motion.yaw).toBeCloseTo(poses.home.yaw + 0.16, 3);
  });

  it("curls with scroll velocity and comes back", () => {
    const motion = createSheetMotion(poses.home);
    motion.step(frame({ dy: 40 }));
    expect(motion.bend.curl).toBeGreaterThan(poses.home.curl);
    let frames = 0;
    while (motion.step(frame()) && frames < 2000) frames++;
    expect(frames).toBeLessThan(2000);
    expect(motion.bend.curl).toBeCloseTo(poses.home.curl, 3);
  });

  it("snaps to the pose with motion off and reports nothing moving", () => {
    const motion = createSheetMotion(poses.home);
    motion.step(frame({ dy: 80, ruffleTarget: 1 }));
    expect(motion.step(frame({ live: false, pose: poses.about }))).toBe(false);
    expect(motion.yaw).toBe(poses.about.yaw);
    expect(motion.ruffle).toBe(0);
  });

  it("reuses one bend object", () => {
    const motion = createSheetMotion(poses.home);
    const bend = motion.bend;
    motion.step(frame({ dy: 10 }));
    expect(motion.bend).toBe(bend);
  });
});
