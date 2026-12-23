import {
  between,
  COMPOSED_ASPECT,
  copyEye,
  encodePlan,
  eyeAt,
  fitFov,
  HALL,
  parsePlan,
  plinthAt,
  vantage,
  walkEase,
  walkPoint,
  walkSeconds,
  workItem,
  workOf,
  type Plan,
  type Station,
} from "@/flavors/enfilade/lib/scene/hall";
import { describe, expect, it } from "vitest";

describe("enfilade hall", () => {
  it("round-trips a hang through the board attribute", () => {
    const plan: Plan = {
      focus: 2,
      works: [
        {
          form: "monolith",
          material: "bronze",
          height: 5,
          tools: 2,
          patina: 0,
        },
        { form: "ring", material: "plaster", height: 9, tools: 8, patina: 9 },
        {
          form: "colonnade",
          material: "frame",
          height: 4,
          tools: 0,
          patina: 3,
        },
        { form: "slab", material: "basalt", height: 7, tools: 5, patina: 6 },
      ],
    };
    const board = encodePlan(plan);
    expect(board).toBe("2:mb520rp989cf403bk756");
    expect(parsePlan(board)).toEqual(plan);
  });

  it("reads anything malformed as an empty hall", () => {
    const empty = { focus: 0, works: [] };
    expect(parsePlan(null)).toEqual(empty);
    expect(parsePlan("")).toEqual(empty);
    expect(parsePlan("1:zz500")).toEqual(empty);
    expect(parsePlan("x:mb500")).toEqual(empty);
    // The old three-character works no longer parse.
    expect(parsePlan("1:mb5")).toEqual(empty);
    // A focus past the last work lights nothing.
    expect(parsePlan("4:mb500").focus).toBe(0);
  });

  it("names works for hover and reads them back", () => {
    expect(workItem(3)).toBe("work:3");
    expect(workOf("work:3")).toBe(3);
    expect(workOf("work:0")).toBeNull();
    expect(workOf("nav:3")).toBeNull();
    expect(workOf(null)).toBeNull();
  });

  it("stands each plinth inside its bay, against its own wall", () => {
    for (const n of [1, 2, 3, 4]) {
      const side = n % 2 === 1 ? -1 : 1;
      const { x, z } = plinthAt(n, side);
      expect(Math.sign(x)).toBe(side);
      expect(Math.abs(x)).toBeLessThan(HALL.width / 2);
      const centre = -(n - 1) * HALL.bay;
      expect(Math.abs(z - centre)).toBeLessThan(HALL.bay / 2);
    }
  });

  it("looks at each work from across its bay, at eye height", () => {
    const station: Station = { kind: "work", n: 3, side: -1 };
    const view = vantage(station);
    const { x } = plinthAt(3, -1);
    expect(Math.sign(view.position[0])).toBe(1);
    expect(view.target[0]).toBeLessThan(0);
    expect(view.position[2]).toBeGreaterThan(view.target[2]);
    expect(Math.abs(view.target[0])).toBeLessThan(Math.abs(x) + 1);
    expect(view.position[1]).toBeGreaterThan(1.4);
    expect(view.position[1]).toBeLessThan(1.8);
  });

  it("looks down the axis from the entrance and back from the exit", () => {
    const entrance = vantage({ kind: "entrance" });
    const exit = vantage({ kind: "exit", bays: 4 });
    expect(entrance.target[2]).toBeLessThan(entrance.position[2]);
    expect(exit.target[2]).toBeGreaterThan(exit.position[2]);
    expect(exit.position[2]).toBeLessThan(entrance.position[2]);
  });

  it("lifts the plan above the walls", () => {
    const plan = vantage({ kind: "plan", bays: 9 });
    expect(plan.position[1]).toBeGreaterThan(HALL.height * 4);
  });

  it("walks with a docent's ease, slow at both ends", () => {
    expect(walkEase(0)).toBe(0);
    expect(walkEase(1)).toBe(1);
    expect(walkEase(0.5)).toBeCloseTo(0.5);
    expect(walkEase(0.1)).toBeLessThan(0.1);
    expect(walkEase(0.9)).toBeGreaterThan(0.9);
    expect(walkEase(-1)).toBe(0);
    expect(walkEase(2)).toBe(1);
  });

  it("starts and ends a walk on its two vantages, dipping between", () => {
    const a = vantage({ kind: "entrance" });
    const b = vantage({ kind: "work", n: 2, side: 1 });
    expect(between(a, b, 0)).toEqual(a);
    const end = between(a, b, 1);
    expect(end.position[0]).toBeCloseTo(b.position[0]);
    expect(end.position[1]).toBeCloseTo(b.position[1]);
    expect(end.target[2]).toBeCloseTo(b.target[2]);
    const mid = between(a, b, 0.5);
    const straight = (a.position[1] + b.position[1]) / 2;
    expect(mid.position[1]).toBeLessThan(straight);
  });

  it("walks in place: the eye is written into, never replaced", () => {
    const a = vantage({ kind: "entrance" });
    const b = vantage({ kind: "exit", bays: 4 });
    const eye = eyeAt(a);
    const { position, target } = eye;
    for (const t of [0.25, 0.5, 1]) {
      expect(walkPoint(a, b, t, eye)).toBe(eye);
      expect(eye.position).toBe(position);
      expect(eye.target).toBe(target);
    }
    expect(eye.position[2]).toBeCloseTo(b.position[2]);
    copyEye(eye, a);
    expect(eye).toEqual(eyeAt(a));
  });

  it("takes longer for longer walks, within bounds", () => {
    const a = vantage({ kind: "entrance" });
    const near = vantage({ kind: "work", n: 1, side: -1 });
    const far = vantage({ kind: "work", n: 9, side: -1 });
    expect(walkSeconds(a, a)).toBeCloseTo(0.9);
    expect(walkSeconds(a, far)).toBeGreaterThan(walkSeconds(a, near));
    expect(walkSeconds(a, far)).toBeLessThanOrEqual(2.4);
  });

  it("opens the lens for narrow frames and keeps it for wide ones", () => {
    expect(fitFov(40, COMPOSED_ASPECT)).toBe(40);
    expect(fitFov(40, 21 / 9)).toBe(40);
    expect(fitFov(40, 4 / 5)).toBeGreaterThan(40);
    expect(fitFov(40, 0.01)).toBeLessThanOrEqual(100);
    expect(fitFov(40, 0)).toBe(40);
  });
});
