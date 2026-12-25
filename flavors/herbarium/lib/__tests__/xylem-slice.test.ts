import { describe, expect, it } from "vitest";

import { xylem } from "../xylem";
import {
  decodeSlice,
  isSliceBoard,
  PROFILE,
  ringProfile,
  sliceBoard,
  turnEase,
} from "../xylem-slice";

const m = (y: number, month: number) => y * 12 + month - 1;

describe("the xylarium slice", () => {
  const stations = [
    { start: m(2024, 6), end: m(2025, 9) },
    { start: m(2025, 1), end: null },
  ];
  const now = m(2026, 12);

  it("hands the scene only the months, and grows the same disc back from them", () => {
    const board = sliceBoard(stations, now);
    expect(isSliceBoard(board)).toBe(true);
    // Months only: no name or title travels to the scene.
    expect(board).toMatch(/^xylem(\|[\d~-]+)+$/);
    const disc = decodeSlice(board);
    const drawn = xylem(
      stations.map((s, i) => ({ ...s, id: `r${i}`, company: "", title: "" })),
      now
    );
    expect(disc?.rings.map((r) => r.outer)).toEqual(
      drawn.rings.map((r) => r.outer)
    );
    expect(disc?.wedges.map((w) => [w.inner, w.outer, w.open])).toEqual(
      drawn.wedges.map((w) => [w.inner, w.outer, w.open])
    );
  });

  it("decodes nothing it was not made for", () => {
    expect(decodeSlice("bed|a~b")).toBeNull();
    expect(decodeSlice("xylem|soon|1~2")).toBeNull();
    expect(decodeSlice("xylem|24300|x~2")).toBeNull();
    expect(decodeSlice(`xylem|${now}`)).toBeNull();
    expect(isSliceBoard(null)).toBe(false);
  });

  it("lays the grain along the radius: pith, then latewood at each ring's edge", () => {
    const disc = decodeSlice(sliceBoard(stations, now));
    expect(disc).not.toBeNull();
    if (!disc) return;
    const grain = ringProfile(disc);
    expect(grain).toHaveLength(PROFILE * 4);
    // The pith's texels are marked, the wood's are not.
    expect(grain[3]).toBe(255);
    expect(grain[(PROFILE - 1) * 4 + 3]).toBe(0);
    // Every ring darkens toward its outer edge.
    const ring = disc.rings[10];
    expect(ring).toBeDefined();
    if (!ring) return;
    const at = (r: number) => Math.floor(r * PROFILE) * 4;
    const early = grain[at(ring.inner + (ring.outer - ring.inner) * 0.2)] ?? 0;
    const late = grain[at(ring.outer - (ring.outer - ring.inner) * 0.05)] ?? 0;
    expect(late).toBeGreaterThan(early);
    // A January's edge is a year line.
    const year = disc.rings.find((r) => r.annual);
    expect(year).toBeDefined();
    if (!year) return;
    const edge = at(year.outer - (year.outer - year.inner) * 0.04);
    expect(grain[edge + 1]).toBe(255);
  });

  it("eases a turn on the drawing's own curve, ending where it should", () => {
    expect(turnEase(0)).toBe(0);
    expect(turnEase(1)).toBe(1);
    expect(turnEase(-1)).toBe(0);
    let last = 0;
    for (let i = 1; i <= 20; i++) {
      const v = turnEase(i / 20);
      expect(v).toBeGreaterThanOrEqual(last);
      last = v;
    }
    // cubic-bezier(0.22, 1, 0.36, 1) is well past halfway a fifth of the way in.
    expect(turnEase(0.2)).toBeGreaterThan(0.6);
  });
});
