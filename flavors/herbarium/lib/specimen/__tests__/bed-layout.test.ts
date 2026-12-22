import {
  BED_SPACING,
  bedFit,
  bedPositions,
  decodeBed,
  encodeBed,
  isBedBoard,
  mergeBed,
} from "@/flavors/herbarium/lib/specimen/bed-layout";
import { buildBuffers } from "@/flavors/herbarium/lib/specimen/buffers";
import {
  encodeGrowth,
  growSpecimen,
  growthParams,
} from "@/flavors/herbarium/lib/specimen/grow";
import { describe, expect, it } from "vitest";

const board = (slug: string, year: number, stack: string[]) =>
  encodeGrowth(growthParams({ slug, year, stack, status: "maintained" }, 2026));

describe("bed boards", () => {
  it("round-trips the plants and drops any that do not decode", () => {
    const plants = [
      { slug: "a", board: board("a", 2022, ["x"]) },
      { slug: "b", board: board("b", 2024, ["x", "y"]) },
    ];
    const encoded = encodeBed(plants);
    expect(isBedBoard(encoded)).toBe(true);
    expect(isBedBoard(plants[0]?.board ?? "")).toBe(false);
    expect(decodeBed(encoded)).toEqual(plants);
    expect(decodeBed(`${encoded}|c~nonsense|~g1`)).toEqual(plants);
  });

  it("spaces the row evenly about the middle", () => {
    expect(bedPositions(3)).toEqual([-BED_SPACING, 0, BED_SPACING]);
    expect(bedPositions(1)).toEqual([0]);
  });
});

describe("mergeBed", () => {
  it("keeps every vertex and tags it with its plant", () => {
    const a = buildBuffers(
      growSpecimen(
        growthParams(
          { slug: "a", year: 2022, stack: ["x"], status: "active" },
          2026
        )
      )
    );
    const b = buildBuffers(
      growSpecimen(
        growthParams(
          { slug: "b", year: 2020, stack: ["x", "y", "z"], status: "archived" },
          2026
        )
      )
    );
    const bed = mergeBed([a, b], [0, 0]);
    expect(bed.lines.vertices).toBe(a.lines.vertices + b.lines.vertices);
    expect(bed.lines.plant[0]).toBe(0);
    expect(bed.lines.plant.at(-1)).toBe(1);
    expect(bed.blades.index.length).toBe(
      a.blades.index.length + b.blades.index.length
    );
    // b's indices point past a's vertices.
    const firstOfB = bed.blades.index[a.blades.index.length] ?? -1;
    expect(firstOfB).toBeGreaterThanOrEqual(a.blades.vertices);
    expect(Math.max(...bed.tubes.index)).toBeLessThan(bed.tubes.vertices);
  });

  it("turns a plant about its stem without moving its height", () => {
    const a = buildBuffers(
      growSpecimen(
        growthParams(
          { slug: "a", year: 2022, stack: ["x"], status: "active" },
          2026
        )
      )
    );
    const bed = mergeBed([a], [Math.PI / 2]);
    expect(bed.lines.position[1]).toBeCloseTo(a.lines.position[1] ?? 0);
    expect(bed.lines.position[0]).toBeCloseTo(a.lines.position[2] ?? 0);
  });
});

describe("bedFit", () => {
  it("fits the whole row, then draws up round the one plant left", () => {
    const xs = bedPositions(5);
    const heights = [1, 2, 3, 1, 1];
    const all = bedFit(heights, xs, 2, 3, null);
    expect(all.x).toBe(0);
    const one = bedFit(heights, xs, 2, 3, 4);
    expect(one.scale).toBeGreaterThan(all.scale);
    expect(one.x).toBeCloseTo(-(xs[4] ?? 0) * one.scale);
  });
});
