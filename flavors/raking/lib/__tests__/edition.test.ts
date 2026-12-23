import { sealLetters } from "@/flavors/raking/components/kakejiku/seal";
import { drawBand } from "@/flavors/raking/lib/garden/band";
import {
  BAY_ASPECT,
  bayDrawing,
  bayPattern,
  bayRings,
  emptyBayDrawing,
} from "@/flavors/raking/lib/garden/bay";
import {
  castAt,
  currentHour,
  formatHour,
  heldHour,
  holdHour,
  subscribeHour,
} from "@/flavors/raking/lib/garden/hour";
import { steppingStone } from "@/flavors/raking/lib/garden/stepping";
import {
  gardenStones,
  type StoneSource,
} from "@/flavors/raking/lib/garden/stones";
import {
  alongPanel,
  GAP_REM,
  LEAD_REM,
  PANEL_REM,
  roman,
  scrollLayout,
  TAIL_REM,
} from "@/flavors/raking/lib/handscroll";
import { afterEach, describe, expect, it, vi } from "vitest";

const source = (slug: string, status = "maintained"): StoneSource => ({
  slug,
  name: slug,
  status,
  year: 2023,
  stack: 3,
  featured: false,
});

const [alpha, beta] = gardenStones([
  source("alpha"),
  source("beta", "archived"),
]);
if (!alpha || !beta) throw new Error("two stones expected");

describe("the hour of the light", () => {
  afterEach(() => holdHour(null));

  it("writes hours to the quarter", () => {
    expect(formatHour(7.5)).toBe("07:30");
    expect(formatHour(18)).toBe("18:00");
    expect(formatHour(6.13)).toBe("06:15");
    expect(formatHour(23.99)).toBe("00:00");
    expect(formatHour(-1)).toBe("23:00");
  });

  it("holds an hour for the visit and lets it go", () => {
    const listener = vi.fn();
    const off = subscribeHour(listener);
    holdHour(9);
    expect(heldHour()).toBe(9);
    expect(currentHour()).toBe(9);
    holdHour(9);
    expect(listener).toHaveBeenCalledTimes(1);
    holdHour(40);
    expect(heldHour()).toBe(24);
    holdHour(Number.NaN);
    expect(heldHour()).toBeNull();
    off();
    holdHour(10);
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it("casts long shadows at the ends of the day, short ones at noon", () => {
    const morning = castAt(7, false);
    const noon = castAt(12.5, false);
    const evening = castAt(17.5, false);
    const length = (c: { x: number; y: number }) => Math.hypot(c.x, c.y);
    expect(length(morning)).toBeGreaterThan(length(noon));
    expect(length(evening)).toBeGreaterThan(length(noon));
    expect(length(morning)).toBeLessThanOrEqual(3.0001);
    // Morning and evening shadows fall to opposite sides.
    expect(Math.sign(morning.x)).not.toBe(Math.sign(evening.x));
    for (const cast of [morning, noon, evening, castAt(12, true)]) {
      expect(cast.strength).toBeGreaterThan(0);
      expect(cast.strength).toBeLessThanOrEqual(1);
    }
  });
});

describe("the handscroll's measure", () => {
  it("lays panels end to end with gaps and margins", () => {
    const layout = scrollLayout(["opening", "plate", "end"]);
    expect(layout.widths).toEqual([
      PANEL_REM.opening,
      PANEL_REM.plate,
      PANEL_REM.end,
    ]);
    expect(layout.starts[0]).toBe(LEAD_REM);
    expect(layout.starts[1]).toBe(LEAD_REM + PANEL_REM.opening + GAP_REM);
    expect(layout.total).toBe(
      LEAD_REM +
        PANEL_REM.opening +
        PANEL_REM.plate +
        PANEL_REM.end +
        2 * GAP_REM +
        TAIL_REM
    );
  });

  it("finds a point along a panel as a share of the track", () => {
    const layout = scrollLayout(["opening", "end"]);
    expect(alongPanel(layout, 0, 0)).toBeCloseTo(LEAD_REM / layout.total);
    expect(alongPanel(layout, 1, 1)).toBeCloseTo(
      (layout.total - TAIL_REM) / layout.total
    );
    expect(alongPanel(layout, 5)).toBe(0);
  });

  it("counts parts in roman numerals", () => {
    expect([1, 2, 4, 9, 14, 39].map(roman)).toEqual([
      "I",
      "II",
      "IV",
      "IX",
      "XIV",
      "XXXIX",
    ]);
    expect(roman(0)).toBe("0");
    expect(roman(40)).toBe("40");
  });
});

describe("the band of garden", () => {
  it("draws the stones it is given where it is told, inside the band", () => {
    const band = drawBand(800, 144, [
      { stone: alpha, along: 0.25, across: 0.5 },
      { stone: beta, along: 0.75 },
    ]);
    expect(band.width).toBe(800);
    expect(band.stones.map((s) => s.index)).toEqual([0, 1]);
    expect(band.stones[0]?.x).toBeCloseTo(200, 0);
    expect(band.stones[1]?.x).toBeCloseTo(600, 0);
    for (const stone of band.stones) {
      expect(stone.outline.startsWith("M")).toBe(true);
      expect(stone.rise).toBeGreaterThan(0);
      expect(stone.y).toBeGreaterThan(0);
      expect(stone.y).toBeLessThan(144);
    }
    expect(band.rows.length).toBeGreaterThan(3);
    expect(band.rings.length).toBeGreaterThan(0);
  });

  it("is the same drawing every time", () => {
    const a = drawBand(600, 144, [{ stone: alpha, along: 0.5 }]);
    const b = drawBand(600, 144, [{ stone: alpha, along: 0.5 }]);
    expect(a).toEqual(b);
  });

  it("gives each stretch its own feature, and parts the rows round islands", () => {
    const plain = drawBand(1600, 144, []);
    const band = drawBand(
      1600,
      144,
      [],
      [
        { kind: "waves", from: 0, to: 0.2, mark: "I" },
        { kind: "checker", from: 0.2, to: 0.4, mark: "II" },
        { kind: "slant", from: 0.4, to: 0.55 },
        { kind: "moss", from: 0.55, to: 0.75 },
        { kind: "pool", from: 0.75, to: 0.88 },
        { kind: "rake", from: 0.88, to: 1 },
      ]
    );
    expect(band.islands.map((i) => i.kind)).toEqual(["moss", "pool"]);
    expect(band.islands[0]?.clumps.length).toBeGreaterThan(0);
    for (const island of band.islands) {
      expect(island.x).toBeGreaterThan(0.55 * 1600);
      expect(island.outline.endsWith("Z")).toBe(true);
    }
    // Moss and the pool take their rings, as stones do.
    expect(band.rings.length).toBeGreaterThan(0);
    expect(band.tools).toHaveLength(1);
    expect(band.tools[0]?.handle.startsWith("M")).toBe(true);
    expect(band.marks.map((m) => m.text)).toEqual(["I", "II"]);
    expect(band.marks[0]?.x).toBeLessThan(0.2 * 1600);
    // The patterns add their own strokes beyond the plain rows.
    expect(band.rows.length).toBeGreaterThan(plain.rows.length);
    expect(band.rows.some((d) => d.includes("V"))).toBe(true);
  });

  it("skips a stretch too short to hold a feature", () => {
    const band = drawBand(
      400,
      144,
      [],
      [{ kind: "moss", from: 0.5, to: 0.51 }]
    );
    expect(band.islands).toEqual([]);
  });

  it("rakes an empty band in plain rows", () => {
    const band = drawBand(400, 144, []);
    expect(band.stones).toEqual([]);
    expect(band.rings).toEqual([]);
    expect(band.islands).toEqual([]);
    expect(band.tools).toEqual([]);
    expect(band.rows.length).toBeGreaterThan(3);
  });
});

describe("a veranda bay", () => {
  it("frames one stone in a tall bay", () => {
    const drawing = bayDrawing(alpha, 3);
    expect(drawing.width / drawing.height).toBeCloseTo(BAY_ASPECT, 2);
    expect(drawing.stones).toHaveLength(1);
    expect(drawing.rings.length).toBeGreaterThan(0);
    // Lit on its crown and casting a shadow, as the live stones are.
    expect(drawing.stones[0]?.lit.length).toBeGreaterThan(0);
    expect(drawing.stones[0]?.cast).toMatch(/^M/);
  });

  it("is its own bay: raked as the project's state asks, ringed by its tools", () => {
    expect(bayPattern("active")).toBe("waves");
    expect(bayPattern("wip")).toBe("diagonal");
    expect(bayPattern("maintained")).toBe("rows");
    expect(bayPattern("archived")).toBe("chequer");
    expect(bayPattern("unknown")).toBe("rows");
    expect(bayRings(0)).toBe(2);
    expect(bayRings(4)).toBe(4);
    expect(bayRings(12)).toBe(6);
    const kept = bayDrawing(alpha, 3);
    const archived = bayDrawing(beta, 3);
    // A different form is seen from elsewhere, and the beds differ.
    expect(archived.stones[0]?.outline).not.toBe(kept.stones[0]?.outline);
    expect(archived.rows.map((r) => r.d).join()).not.toBe(
      kept.rows.map((r) => r.d).join()
    );
    expect(bayDrawing(alpha, 6).rings.length).toBeGreaterThan(
      bayDrawing(alpha, 2).rings.length
    );
  });

  it("keeps only the rings for the empty bay", () => {
    const drawing = emptyBayDrawing();
    expect(drawing.stones).toHaveLength(0);
    expect(drawing.rings.length).toBeGreaterThan(0);
  });
});

describe("stepping stones", () => {
  it("cuts each page its own stone, the same every time", () => {
    const a = steppingStone("/work", 2);
    expect(steppingStone("/work", 2)).toEqual(a);
    expect(steppingStone("/now", 2).d).not.toBe(a.d);
    expect(a.d).toMatch(/^M[\d.]+ [\d.]+(L[\d.]+ [\d.]+)+Z$/);
  });

  it("sets stones to alternate sides of the path", () => {
    const left = steppingStone("/a", 0).shift;
    const right = steppingStone("/a", 1).shift;
    expect(Math.sign(left)).not.toBe(Math.sign(right));
  });
});

describe("seal letters", () => {
  it("cuts the first letters of the first two words", () => {
    expect(sealLetters("Ada Lovelace")).toBe("AL");
    expect(sealLetters("  ada   byron lovelace ")).toBe("AB");
    expect(sealLetters("Plato")).toBe("P");
    expect(sealLetters("")).toBe("·");
  });
});
