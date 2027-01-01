import { catalogue } from "@/flavors/herbarium/lib/herbarium";
import { plateOfBoard } from "@/flavors/herbarium/lib/specimen/plate";
import { describe, expect, it } from "vitest";

import type { Project } from "@/lib/data/types";

import { drawSheet, scaleWidth, sheetRatio } from "../drawn-sheet";

const project: Project = {
  id: "p",
  slug: "p",
  name: "Project",
  tagline: "",
  description: [],
  stack: ["TypeScript", "React"],
  featured: false,
  status: "active",
  year: 2022,
};

describe("a sheet drawn on the server", () => {
  const [entry] = catalogue([project], "HR", 2026);
  const board = entry?.board ?? "";

  it("carries its board, its plate and its scale", () => {
    const drawn = drawSheet(board);
    expect(drawn.board).toBe(board);
    expect(drawn.plate).not.toBeNull();
    expect(drawn.scale).toMatch(/^\d+(\.\d+)?cqw$/);
  });

  it("sets one season at the plate's scale, by the slot's shape", () => {
    const drawing = plateOfBoard(board);
    expect(drawing).not.toBeNull();
    if (!drawing) return;
    const [, , w = 1, h = 1] = drawing.viewBox.split(" ").map(Number);
    const share = Math.min(drawing.season / w, (5 / 4) * (drawing.season / h));
    expect(scaleWidth(drawing, sheetRatio(false))).toBe(
      `${(share * 100).toFixed(2)}cqw`
    );
    expect(drawSheet(board, true).scale).toBe(
      scaleWidth(drawing, sheetRatio(true))
    );
  });

  it("draws nothing for a board it cannot read", () => {
    expect(drawSheet("nonsense")).toMatchObject({ plate: null, scale: null });
  });
});
