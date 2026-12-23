import { describe, expect, it } from "vitest";

import {
  BISQUE,
  coneFor,
  firingCurve,
  heatFor,
  holdAt,
  loadAt,
  monthAt,
  ROOM,
} from "../firing-curve";

const m = (year: number, month: number) => year * 12 + month - 1;

const roles = [
  { id: "a", company: "A", title: "One", start: m(2024, 6), end: m(2024, 12) },
  { id: "b", company: "B", title: "Two", start: m(2024, 9), end: m(2025, 3) },
  { id: "c", company: "C", title: "Three", start: m(2025, 6), end: m(2025, 8) },
];
const schools = [
  { id: "s1", label: "School", year: 2018 },
  { id: "s2", label: "Degree", year: 2024 },
];

describe("heatFor", () => {
  it("is the room with nothing in the kiln and climbs per role", () => {
    expect(heatFor(0)).toBe(ROOM);
    expect(heatFor(2) - heatFor(1)).toBe(heatFor(3) - heatFor(2));
    expect(heatFor(1)).toBeGreaterThan(BISQUE);
  });
});

describe("firingCurve", () => {
  const curve = firingCurve(roles, schools);

  it("spans the first start to the month after the last end", () => {
    expect(curve.from).toBe(m(2024, 6));
    expect(curve.to).toBe(m(2025, 9));
  });

  it("merges months with the same roles into holds that tile the span", () => {
    expect(curve.holds[0]?.from).toBe(curve.from);
    expect(curve.holds.at(-1)?.to).toBe(curve.to);
    for (let i = 1; i < curve.holds.length; i++) {
      expect(curve.holds[i]?.from).toBe(curve.holds[i - 1]?.to);
    }
    expect(curve.holds.map((h) => h.roles)).toEqual([
      ["a"],
      ["a", "b"],
      ["b"],
      [],
      ["c"],
    ]);
  });

  it("reads the heat as the load at every month", () => {
    for (let month = curve.from; month < curve.to; month++) {
      expect(holdAt(curve, month)?.temp).toBe(heatFor(loadAt(roles, month)));
    }
    expect(holdAt(curve, curve.to)).toBeNull();
    expect(curve.peak).toBe(heatFor(2));
  });

  it("puts the bisque before the glaze firing, never overlapping it", () => {
    expect(curve.bisque?.from).toBe(m(2018, 1));
    expect(curve.bisque?.to).toBeLessThanOrEqual(curve.from);
    expect(curve.bisque?.schools.map((s) => s.year)).toEqual([2018, 2024]);
  });

  it("copes with no roles and no schooling", () => {
    const empty = firingCurve([], []);
    expect(empty.holds).toEqual([]);
    expect(empty.bisque).toBeNull();
    expect(empty.peak).toBe(BISQUE);
  });

  it("does not depend on the order roles are given in", () => {
    expect(firingCurve([...roles].reverse(), schools)).toEqual(curve);
  });
});

describe("coneFor", () => {
  it("names cones in order of heat", () => {
    expect(coneFor(ROOM)).toBeNull();
    expect(coneFor(heatFor(1))).toBe("Cone 04");
    expect(coneFor(1300)).toBe("Cone 10");
  });
});

describe("monthAt", () => {
  it("reads the column under the pointer, clamped to the firing", () => {
    // 10 months across 100 units from x = 300.
    expect(monthAt(300, 300, 400, 120, 130)).toBe(120);
    expect(monthAt(355, 300, 400, 120, 130)).toBe(125);
    expect(monthAt(399.9, 300, 400, 120, 130)).toBe(129);
    expect(monthAt(400, 300, 400, 120, 130)).toBe(129);
    expect(monthAt(80, 300, 400, 120, 130)).toBe(120);
    expect(monthAt(900, 300, 400, 120, 130)).toBe(129);
  });

  it("is the same column the cursor is drawn in", () => {
    const gx = (m: number) => 300 + ((m - 120) / 10) * 100;
    for (let m = 120; m < 130; m++)
      expect(monthAt(gx(m + 0.5), 300, 400, 120, 130)).toBe(m);
  });
});
