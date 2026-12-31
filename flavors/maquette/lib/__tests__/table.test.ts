import {
  blockAt,
  SITE_D,
  SITE_W,
  tableBoard,
  type Block,
  type Board,
  type TableItem,
} from "@/flavors/maquette/lib/model";
import { drawModel, focusYaw } from "@/flavors/maquette/lib/scene/axo";
import { poses } from "@/flavors/maquette/lib/scene/poses";
import { frameShadow, lightAt } from "@/flavors/maquette/lib/sun";
import { describe, expect, it } from "vitest";

const cards = (n: number): TableItem[] =>
  Array.from({ length: n }, (_, k) => ({
    id: `card:${k}`,
    storeys: 1 + (k % 2),
    material: k % 2 ? "card" : "wood",
  }));

describe("tableBoard", () => {
  it("sets cards out five across, a bay apart, on a site cut to fit", () => {
    const board = tableBoard(cards(7), { cols: 2, rows: 1 });
    expect(board.blocks).toHaveLength(7);
    expect(board.site).toEqual({ w: 16, d: 5 });
    expect(board.blocks.map((b) => [b.i, b.j])).toEqual([
      [1, 1],
      [4, 1],
      [7, 1],
      [10, 1],
      [13, 1],
      [1, 3],
      [4, 3],
    ]);
    for (const b of board.blocks) {
      expect(b.i + b.cols).toBeLessThanOrEqual(board.site?.w ?? SITE_W);
      expect(b.j + b.rows).toBeLessThanOrEqual(board.site?.d ?? SITE_D);
    }
  });

  it("holds a full board of twenty cards on the full site and leaves the rest off", () => {
    expect(tableBoard(cards(20), { cols: 2, rows: 1 }).blocks).toHaveLength(20);
    const over = tableBoard(cards(40), { cols: 2, rows: 1 });
    expect(over.blocks).toHaveLength(25);
    expect(over.site).toEqual({ w: SITE_W, d: SITE_D });
  });

  it("sets one test block on a base cut to it and keeps an empty table small", () => {
    const tests = tableBoard(cards(1), { cols: 3, rows: 2 });
    expect(tests.site).toEqual({ w: 5, d: 4 });
    expect(tests.blocks[0]).toMatchObject({ i: 1, j: 1 });
    expect(tableBoard([], { cols: 2, rows: 1 })).toEqual({
      blocks: [],
      focus: null,
      site: { w: 4, d: 3 },
    });
  });

  it("finds the block standing on a bay", () => {
    const board = tableBoard(cards(3), { cols: 2, rows: 1 });
    expect(blockAt(board, 5, 1)?.id).toBe("card:1");
    expect(blockAt(board, 3, 1)).toBeNull();
  });
});

describe("drawModel's storeys built", () => {
  const board: Board = {
    focus: null,
    site: { w: 12, d: 7 },
    blocks: [0, 1, 2].map((k): Block => ({
      id: `r${k}`,
      cols: 4,
      rows: 3,
      storeys: 1,
      material: k === 2 ? "wood" : "card",
      i: 3 + (k % 2),
      j: 2,
      base: k,
    })),
  };
  it("draws the storeys above the one being read in hidden line only", () => {
    const light = lightAt(600, false);
    const all = drawModel(board, poses.work, light);
    const some = drawModel(board, poses.work, light, 800, 500, new Set(), {
      built: 1,
    });
    expect(all.blocks.every((b) => !b.planned)).toBe(true);
    expect(all.shadows).toHaveLength(3);
    const planned = some.blocks.filter((b) => b.planned);
    expect(planned.map((b) => b.id).sort()).toEqual(["r1", "r2"]);
    for (const b of planned) {
      expect(b.faces).toEqual([]);
      expect(b.ghost).not.toBe("");
    }
    expect(some.shadows).toHaveLength(1);
  });
});

describe("frameShadow", () => {
  it("throws a line from every column and an edge from every slab above the ground", () => {
    const d = frameShadow(
      { x: 0, y: 0, w: 40, h: 20 },
      30,
      { cols: 2, rows: 1, storeys: 3 },
      lightAt(600, false)
    );
    // Six columns on a two by one grid, two slabs between three storeys.
    expect(d.match(/l/g)).toHaveLength(6);
    expect(d.match(/z/g)).toHaveLength(2);
  });
});

describe("the index's chosen piece", () => {
  const board = tableBoard(cards(6), { cols: 2, rows: 1 });
  it("swings the camera toward the piece, never past the swing", () => {
    const west = board.blocks[0]?.id ?? "";
    const east = board.blocks[4]?.id ?? "";
    expect(focusYaw(board, -0.25, null)).toBe(-0.25);
    expect(focusYaw(board, -0.25, west)).toBeLessThan(-0.25);
    expect(focusYaw(board, -0.25, east)).toBeGreaterThan(-0.25);
    expect(Math.abs(focusYaw(board, 0, east))).toBeLessThanOrEqual(0.38);
  });

  it("sets the other pieces back and draws the chosen one's footing", () => {
    const id = board.blocks[2]?.id ?? "";
    const drawing = drawModel(
      board,
      poses.projects,
      lightAt(600, false),
      800,
      500,
      new Set([id]),
      { dolly: id }
    );
    expect(drawing.base).not.toBe("");
    expect(drawing.blocks.filter((b) => b.ghosted)).toHaveLength(5);
    expect(drawing.blocks.find((b) => b.id === id)?.ghosted).toBe(false);
    const whole = drawModel(board, poses.projects, lightAt(600, false));
    expect(whole.base).toBe("");
    expect(whole.blocks.some((b) => b.ghosted)).toBe(false);
  });
});
