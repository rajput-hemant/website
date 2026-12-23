import { drawBed } from "@/flavors/herbarium/lib/specimen/bed-plate";
import {
  encodeGrowth,
  growthParams,
} from "@/flavors/herbarium/lib/specimen/grow";
import { describe, expect, it } from "vitest";

const plants = ["lipi", "calculator", "shellai", "leetcode"].map((slug, i) => ({
  slug,
  board: encodeGrowth(
    growthParams(
      {
        slug,
        year: 2020 + i,
        stack: ["a", "b", "c"].slice(0, i + 1),
        status: i % 2 ? "active" : "maintained",
      },
      2026
    )
  ),
}));

/** Every number pair in a path's data. */
const points = (d: string) =>
  [...d.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)].map((m) => ({
    x: Number(m[1]),
    y: Number(m[2]),
  }));

describe("drawBed", () => {
  it("draws every plant once, in order, inside the whole frame", () => {
    const plate = drawBed(plants, 3);
    expect(plate.viewBox).toBe("-3000 -1000 6000 2000");
    expect(plate.plants.map((p) => p.slug)).toEqual(plants.map((p) => p.slug));
    for (const plant of plate.plants) {
      for (const stem of plant.stems) {
        for (const p of points(stem.d)) {
          expect(Math.abs(p.x)).toBeLessThan(3000);
          expect(Math.abs(p.y)).toBeLessThan(1000);
        }
      }
    }
  });

  it("roots every plant on one soil line, at true relative size", () => {
    const plate = drawBed(plants, 3);
    // The lowest stem point of each plant (its root collar) sits on one
    // line, give or take the slight look down onto the bed.
    const bases = plate.plants.map((plant) =>
      Math.max(...plant.stems.flatMap((s) => points(s.d).map((p) => p.y)))
    );
    const first = bases[0] ?? 0;
    for (const base of bases) expect(Math.abs(base - first)).toBeLessThan(25);
    // The soil is in the bottom tenth of the frame, as the live bed's is.
    expect(first).toBeGreaterThan(800);
  });

  it("is narrower in its frame on a phone's taller slot", () => {
    const wide = drawBed(plants, 3);
    const narrow = drawBed(plants, 2.2);
    expect(narrow.viewBox).toBe("-2200 -1000 4400 2000");
    const span = (plate: typeof wide) => {
      const xs = plate.plants.flatMap((p) =>
        p.stems.flatMap((s) => points(s.d).map((q) => q.x))
      );
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(span(narrow)).toBeLessThanOrEqual(span(wide));
  });
});
