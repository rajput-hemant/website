import { describe, expect, it } from "vitest";

import { labExperiments } from "@/content/lab";

import { cuttingOf, seasonsOf } from "../cuttings";
import { decodeGrowth } from "../specimen/grow";

describe("the glasshouse's cuttings", () => {
  it("grows each experiment from its own data", () => {
    for (const experiment of labExperiments) {
      const cutting = cuttingOf(experiment, 2026);
      const params = decodeGrowth(cutting.board);
      expect(params).not.toBeNull();
      expect(params?.nodes).toBe(
        Math.min(11, Math.max(4, 3 + experiment.tags.length))
      );
      expect(cutting.tags).toEqual(experiment.tags);
      expect(cuttingOf(experiment, 2026).board).toBe(cutting.board);
    }
  });

  it("reads the status as the plant's condition", () => {
    const base = labExperiments[0];
    if (!base) return;
    expect(cuttingOf({ ...base, status: "live" }, 2026).condition).toBe(
      "In flower"
    );
    expect(cuttingOf({ ...base, status: "in-progress" }, 2026).condition).toBe(
      "Seedling"
    );
    expect(cuttingOf({ ...base, status: "archived" }, 2026).condition).toBe(
      "In seed"
    );
  });

  it("names the seasons the cuttings were taken", () => {
    expect(seasonsOf([])).toBe("");
    expect(seasonsOf([{ year: 2026 }])).toBe("2026");
    expect(seasonsOf([{ year: 2026 }, { year: 2024 }])).toBe("2024 to 2026");
  });
});
