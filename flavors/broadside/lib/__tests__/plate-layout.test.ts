import { coverPlate } from "@/flavors/broadside/lib/plates";
import {
  fitSize,
  layoutPlate,
  PLATE_H,
  PLATE_W,
} from "@/flavors/broadside/lib/scene/plate-layout";
import { describe, expect, it } from "vitest";

/** A fixed-advance font: every glyph is 0.6 of the size wide. */
const measure = (text: string, size: number) => text.length * size * 0.6;

describe("fitSize", () => {
  it("shrinks the title until its longest line fits, but not below the floor", () => {
    expect(fitSize(["Hi"], measure, 168, 56)).toBe(168);
    const size = fitSize(["Collaborative"], measure, 168, 56);
    expect(size).toBeLessThan(168);
    expect(measure("Collaborative", size)).toBeLessThanOrEqual(PLATE_W - 80);
    expect(fitSize(["x".repeat(80)], measure, 168, 56)).toBe(56);
  });
});

describe("layoutPlate", () => {
  it("keeps the numeral inside the lime block and the block above the footer", () => {
    const layout = layoutPlate(coverPlate("Ada Lovelace", "London"), measure);
    expect(layout.block.y + layout.block.h).toBeLessThanOrEqual(880);
    expect(layout.numeral.y).toBeLessThanOrEqual(
      layout.block.y + layout.block.h
    );
    expect(layout.footer.y).toBeLessThan(PLATE_H);
    expect(layout.header.left).toBe("Nº 00");
    expect(layout.title.length).toBeGreaterThan(0);
  });

  it("stacks title lines downward and prints at most three stack names", () => {
    const layout = layoutPlate(
      {
        slug: "x",
        n: "03",
        title: "Real time collaborative editor",
        kicker: "In service",
        stack: ["A", "B", "C", "D"],
        year: "2024",
      },
      measure
    );
    const ys = layout.title.map((line) => line.y);
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);
    expect(layout.footer.right.split("/").length).toBe(3);
    expect(layout.block.y).toBeGreaterThan(ys[ys.length - 1] ?? 0);
  });
});
