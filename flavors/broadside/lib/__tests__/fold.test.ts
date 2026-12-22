import {
  layoutSheet,
  panelNumeral,
  sheetRows,
  type PanelSpec,
} from "@/flavors/broadside/lib/fold";
import { describe, expect, it } from "vitest";

const spec = (id: string, extra: Partial<PanelSpec> = {}): PanelSpec => ({
  id,
  kind: "section",
  ...extra,
});

/** A case study with `sections` parts, as the project page builds it. */
const study = (sections: number): PanelSpec[] => [
  spec("title", { kind: "title" }),
  spec("particulars", { kind: "particulars" }),
  ...Array.from({ length: sections }, (_, i) => spec(`s${i + 1}`)),
  spec("plate", { kind: "plate", size: "tall", fixed: true }),
  spec("stack", { kind: "stack" }),
  spec("more", { kind: "more" }),
];

/** Every cell each panel covers, to check nothing overlaps and nothing is left empty. */
function cells(panels: ReturnType<typeof layoutSheet>) {
  const seen: string[] = [];
  for (const p of panels) {
    for (let c = p.col; c < p.col + p.cols; c++) {
      for (let r = p.row; r < p.row + p.rows; r++) seen.push(`${c}:${r}`);
    }
  }
  return seen;
}

describe("layoutSheet", () => {
  it("places two sections around the tall plate with no hole and no overlap", () => {
    const panels = layoutSheet(study(2));
    const at = Object.fromEntries(panels.map((p) => [p.id, [p.col, p.row]]));
    expect(at).toEqual({
      title: [1, 1],
      particulars: [2, 1],
      s1: [1, 2],
      s2: [2, 2],
      plate: [1, 3],
      stack: [2, 3],
      more: [2, 4],
    });
    const covered = cells(panels);
    expect(new Set(covered).size).toBe(covered.length);
    expect(covered).toHaveLength(sheetRows(panels) * 2);
  });

  it("widens the last panel to close the sheet when it would leave a hole", () => {
    const panels = layoutSheet(study(1));
    const more = panels.at(-1);
    expect(more?.size).toBe("wide");
    expect(more?.cols).toBe(2);
    expect(more?.col).toBe(1);
    const covered = cells(panels);
    expect(new Set(covered).size).toBe(covered.length);
    expect(covered).toHaveLength(sheetRows(panels) * 2);
  });

  it("hinges each panel on the panel it was folded against", () => {
    const panels = layoutSheet(study(2));
    const hinge = Object.fromEntries(panels.map((p) => [p.id, p.hinge]));
    expect(hinge).toEqual({
      title: "none",
      particulars: "left",
      s1: "top",
      s2: "left",
      plate: "none",
      stack: "left",
      // Beside the plate's second row: the plate never folds, but it is still on its left.
      more: "left",
    });
  });

  it("numbers panels in reading order", () => {
    expect(layoutSheet(study(3)).map((p) => p.n)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ]);
  });

  it("lays out an empty sheet as nothing", () => {
    expect(layoutSheet([])).toEqual([]);
    expect(sheetRows([])).toBe(0);
  });
});

describe("panelNumeral", () => {
  it("prints roman numerals, then plain figures past ten", () => {
    expect(panelNumeral(1)).toBe("I");
    expect(panelNumeral(8)).toBe("VIII");
    expect(panelNumeral(11)).toBe("11");
  });
});
