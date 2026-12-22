import { sharedStacks } from "@/flavors/drawing-set/components/projects/stack-count";
import {
  coverBounds,
  pxPerUnit,
  ruleStep,
  type DrawingModel,
} from "@/flavors/drawing-set/components/sheet-set/pan-zoom-view";
import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback/projects";

describe("sharedStacks", () => {
  it("keeps stacks used by two or more projects, most used first", () => {
    const stacks = sharedStacks(projects);
    expect(stacks.length).toBeGreaterThan(0);
    for (const { name, count } of stacks) {
      expect(count).toBeGreaterThan(1);
      expect(projects.filter((p) => p.stack.includes(name))).toHaveLength(
        count
      );
    }
    const counts = stacks.map((s) => s.count);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
  });

  it("counts a stack once per project", () => {
    expect(
      sharedStacks([{ stack: ["Rust", "Rust"] }, { stack: ["Rust"] }])
    ).toEqual([{ name: "Rust", count: 2 }]);
  });
});

describe("coverBounds", () => {
  it("lets a zoomed drawing move only as far as its edges", () => {
    expect(coverBounds(400, 250, 2)).toEqual({
      minX: -400,
      maxX: 0,
      minY: -250,
      maxY: 0,
    });
    expect(coverBounds(400, 250, 1)).toEqual({
      minX: 0,
      maxX: 0,
      minY: 0,
      maxY: 0,
    });
  });
});

describe("scale rule", () => {
  it("measures a contained drawing inside its percentage padding", () => {
    const model: DrawingModel = {
      width: 320,
      height: 200,
      fit: "contain",
      inset: 0.04,
      unit: "units",
    };
    // 800 wide frame: 32px padding a side, 736px for 320 units.
    expect(pxPerUnit(model, 800, 600)).toBeCloseTo(736 / 320);
  });
  it("measures a covered image by its longer fit", () => {
    const model: DrawingModel = {
      width: 1600,
      height: 900,
      fit: "cover",
      unit: "px",
    };
    expect(pxPerUnit(model, 800, 500)).toBeCloseTo(500 / 900);
  });
  it("picks a 1, 2, 5 step at least 9px apart", () => {
    expect(ruleStep(2.3)).toBe(5);
    expect(ruleStep(10)).toBe(1);
    expect(ruleStep(0.5)).toBe(20);
    expect(ruleStep(0)).toBe(10);
  });
});
