import { describe, expect, it } from "vitest";

import { decodePull, encodePull } from "../marbling/board";
import { dropsEnd, groundDrops, recipeOf } from "../marbling/recipe";
import {
  onRecipe,
  recipeState,
  resetRecipe,
  setRecipe,
} from "../marbling/recipe-store";
import { sheetFor, type SheetSource } from "../marbling/sheet";

const source = (status: string, stack = 3): SheetSource => ({
  slug: `s-${status}`,
  name: "S",
  status,
  year: 2023,
  stack,
  featured: false,
});

describe("a sheet's recipe", () => {
  it("cuts every family's making at the ground, the drops and the tools", () => {
    for (const status of ["archived", "maintained", "active", "wip"]) {
      const sheet = sheetFor(source(status), 1, 2025);
      const steps = recipeOf(sheet);
      const [skim, ground, colours, comb, pull] = steps;
      expect(skim?.upTo).toBe(0);
      expect(ground?.upTo).toBe(groundDrops(sheet.ops));
      expect(colours?.upTo).toBe(dropsEnd(sheet.ops));
      expect(comb?.upTo).toBe(sheet.ops.length);
      expect(pull?.upTo).toBe(sheet.ops.length);
      // The adds sum to every operation: nothing is made twice or skipped.
      expect(steps.reduce((n, step) => n + step.adds, 0)).toBe(
        sheet.ops.length
      );
    }
  });

  it("says a plain stone takes no comb", () => {
    const sheet = sheetFor(source("archived", 0), 0, 2023);
    const comb = recipeOf(sheet).find((step) => step.kind === "comb");
    if (sheet.ops.length === dropsEnd(sheet.ops))
      expect(comb?.line).toMatch(/No comb/);
  });

  it("carries a test tile's partial making in its pull, and reads old pulls", () => {
    const base = { source: source("active"), index: 2, latest: 2025 };
    expect(decodePull(encodePull(base))?.upTo).toBeUndefined();
    expect(decodePull(encodePull({ ...base, upTo: 12 }))?.upTo).toBe(12);
    expect(decodePull('["a","active",null,1,0,2,null,-3]')?.upTo).toBe(
      undefined
    );
  });
});

describe("the recipe store", () => {
  it("tells its listeners only of real changes, and resets", () => {
    let calls = 0;
    const off = onRecipe(() => calls++);
    setRecipe({ limit: 4 });
    setRecipe({ limit: 4 });
    expect(calls).toBe(1);
    expect(recipeState().limit).toBe(4);
    resetRecipe();
    expect(recipeState()).toMatchObject({ limit: -1, taken: false });
    off();
    setRecipe({ limit: 2 });
    expect(calls).toBe(2);
    resetRecipe();
  });
});
