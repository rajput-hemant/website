import { sharedStacks } from "@/flavors/drawing-set/components/projects/stack-count";
import { coverBounds } from "@/flavors/drawing-set/components/sheet-set/pan-zoom-view";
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
