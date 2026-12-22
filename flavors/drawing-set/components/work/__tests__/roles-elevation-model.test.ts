import { skillUse } from "@/flavors/drawing-set/components/about/skills-matrix";
import { rolesElevation } from "@/flavors/drawing-set/components/work/roles-elevation-model";
import { describe, expect, it } from "vitest";

const role = (id: string, startDate: string, endDate?: string) => ({
  id,
  company: id,
  title: "",
  startDate,
  endDate,
});

describe("rolesElevation", () => {
  const now = new Date(2026, 5, 15);

  it("stacks overlapping roles in lanes, oldest lowest", () => {
    const drawing = rolesElevation(
      [
        role("c", "2025-06-01"),
        role("b", "2024-09-01", "2025-07-01"),
        role("a", "2024-01-01", "2024-12-01"),
      ],
      now
    );
    expect(drawing.lanes).toBe(2);
    const lane = (id: string) => drawing.bars.find((b) => b.id === id)?.lane;
    expect(lane("a")).toBe(1);
    expect(lane("b")).toBe(0);
    // c starts after a ends, so it reuses a's lane.
    expect(lane("c")).toBe(1);
    expect(drawing.bars.find((b) => b.id === "c")?.current).toBe(true);
  });

  it("runs the axis from the first start past now, with each January", () => {
    const drawing = rolesElevation(
      [role("a", "2024-03-01", "2025-02-01")],
      now
    );
    expect(drawing.from).toBe(2024 * 12 + 2);
    expect(drawing.to).toBe(2026 * 12 + 6);
    expect(drawing.years.map((y) => y.year)).toEqual([2025, 2026]);
  });
});

describe("skillUse", () => {
  it("ticks whole names, case aside, with the Drizzle alias", () => {
    const use = skillUse(
      ["React", "Drizzle ORM", "Vue"],
      [
        { slug: "x", stack: ["react three fiber", "Drizzle"] },
        { slug: "y", stack: ["React"] },
      ]
    );
    expect(use.get("React")).toEqual([false, true]);
    expect(use.get("Drizzle ORM")).toEqual([true, false]);
    expect(use.get("Vue")).toEqual([false, false]);
  });
});
