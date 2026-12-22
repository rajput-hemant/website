import {
  createFollow,
  landFollow,
  plateTarget,
  stepFollow,
} from "@/flavors/broadside/lib/follow";
import { drift, driftLean } from "@/flavors/broadside/lib/scene/drift";
import { describe, expect, it } from "vitest";

const dock = { left: 1100, top: 200, width: 300, height: 400 };
const viewport = { width: 1440, height: 900 };

describe("plateTarget", () => {
  it("puts the plate to the right of the pointer, measured from the dock", () => {
    const out = plateTarget(400, 450, dock, viewport, 28, { x: 0, y: 0 });
    // Centre at 400 + 28 + 150 = 578; the dock's centre is 1250.
    expect(out.x).toBe(578 - 1250);
    expect(out.y).toBe(450 - 400);
  });

  it("flips to the left of the pointer near the right edge", () => {
    const out = plateTarget(1300, 450, dock, viewport, 28, { x: 0, y: 0 });
    expect(out.x).toBe(1300 - 28 - 150 - 1250);
  });

  it("keeps the plate inside the viewport vertically", () => {
    const top = plateTarget(400, 5, dock, viewport, 28, { x: 0, y: 0 });
    expect(top.y + 400).toBe(212);
    const bottom = plateTarget(400, 899, dock, viewport, 28, { x: 0, y: 0 });
    expect(bottom.y + 400).toBe(900 - 212);
  });
});

describe("stepFollow", () => {
  it("travels toward the target, reports speed, then lands and stops", () => {
    const f = createFollow();
    f.tx = 300;
    expect(stepFollow(f, 1 / 60)).toBe(true);
    expect(f.x).toBeGreaterThan(0);
    expect(f.vx).toBeGreaterThan(0);
    let frames = 0;
    while (stepFollow(f, 1 / 60)) frames++;
    expect(frames).toBeLessThan(200);
    expect(f.x).toBe(300);
    expect(f.vx).toBe(0);
  });

  it("lands at once with motion off", () => {
    const f = createFollow();
    f.tx = -50;
    f.ty = 20;
    landFollow(f);
    expect([f.x, f.y, f.vx, f.vy]).toEqual([-50, 20, 0, 0]);
    expect(stepFollow(f, 1 / 60)).toBe(false);
  });
});

describe("drift", () => {
  it("starts still and clamps the lean a fast flick asks for", () => {
    expect(drift.vx).toBe(0);
    expect(driftLean(0)).toBe(0);
    expect(driftLean(100_000)).toBe(0.35);
    expect(driftLean(-100_000)).toBe(-0.35);
  });
});
