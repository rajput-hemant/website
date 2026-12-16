import { poseFor, poses } from "@/flavors/broadside/lib/scene/poses";
import {
  approach,
  bendForScroll,
  bendPoint,
  FLAT,
  SHEET_H,
} from "@/flavors/broadside/lib/scene/sheet";
import { describe, expect, it } from "vitest";

describe("bendPoint", () => {
  it("leaves a flat sheet flat", () => {
    expect(bendPoint(0.3, -0.4, FLAT)).toEqual([0.3, -0.4, 0]);
  });

  it("keeps the head still and lifts the foot toward the viewer when curled", () => {
    const bend = { ...FLAT, curl: 1.5 };
    const head = bendPoint(0, SHEET_H / 2, bend);
    expect(head).toEqual([0, SHEET_H / 2, 0]);
    const foot = bendPoint(0, -SHEET_H / 2, bend);
    expect(foot[2]).toBeGreaterThan(0.1);
    expect(foot[1]).toBeGreaterThan(-SHEET_H / 2);
  });

  it("twists the sides apart in depth", () => {
    const bend = { ...FLAT, twist: 0.5 };
    const left = bendPoint(-0.5, 0.4, bend);
    const right = bendPoint(0.5, 0.4, bend);
    expect(left[2]).toBeCloseTo(-right[2], 6);
    expect(Math.abs(right[2])).toBeGreaterThan(0.01);
  });

  it("ruffles in depth only while the amplitude is up", () => {
    const calm = bendPoint(0.2, 0.1, { ...FLAT, ruffle: 0, phase: 1 });
    const ruffled = bendPoint(0.2, 0.1, { ...FLAT, ruffle: 0.08, phase: 1 });
    expect(calm[2]).toBe(0);
    expect(Math.abs(ruffled[2])).toBeGreaterThan(0);
  });
});

describe("approach", () => {
  it("converges and reports when it has arrived", () => {
    const state = { value: 0 };
    let moving = true;
    let frames = 0;
    while (moving && frames < 600) {
      moving = approach(state, 1, 0.14, 1 / 60);
      frames++;
    }
    expect(state.value).toBe(1);
    expect(frames).toBeLessThan(600);
    expect(approach(state, 1, 0.14, 1 / 60)).toBe(false);
  });
});

describe("bendForScroll", () => {
  it("rests at the pose's curl and never rolls the sheet up", () => {
    expect(bendForScroll(0, 0.35)).toMatchObject({ curl: 0.35, twist: 0 });
    const fast = bendForScroll(5000, 0.35);
    expect(fast.curl).toBeLessThanOrEqual(2.4);
    expect(bendForScroll(-5000, 0.35).twist).toBeLessThan(0);
  });
});

describe("poses", () => {
  it("falls back to the home pose for another edition's route", () => {
    expect(poseFor("press-route")).toBe(poses.home);
    expect(poseFor("project")).toBe(poses.project);
  });
});
