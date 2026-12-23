import { describe, expect, test } from "vitest";

import {
  frontPlanet,
  orbitRadii,
  orrery,
  ORRERY_R,
  planetAngle,
  planetAt,
} from "../orrery";

const groups = [
  { id: "a", title: "A", items: ["1", "2"] },
  { id: "b", title: "B", items: ["1", "2", "3", "4", "5", "6"] },
  { id: "c", title: "C", items: ["1"] },
];

describe("the orrery", () => {
  test("orbits widen outward and stay inside the drawing", () => {
    const planets = orrery(groups);
    const radii = planets.map((p) => p.radius);
    expect(radii).toEqual([...radii].sort((x, y) => x - y));
    for (const r of radii) expect(r).toBeLessThan(ORRERY_R);
  });

  test("inner planets turn faster, as Kepler has it", () => {
    const planets = orrery(groups);
    expect(planets[0]?.rate).toBe(1);
    const rates = planets.map((p) => p.rate);
    expect(rates).toEqual([...rates].sort((x, y) => y - x));
    const outer = planets[2];
    if (!outer) throw new Error("no outer planet");
    expect(outer.rate ** 2).toBeCloseTo(
      (planets[0]?.radius ?? 0) ** 3 / outer.radius ** 3
    );
  });

  test("a planet carries one moon per instrument, and is stable for its group", () => {
    const a = orrery(groups);
    const b = orrery(groups);
    expect(a.map((p) => p.moons)).toEqual([2, 6, 1]);
    expect(a.map((p) => p.phase)).toEqual(b.map((p) => p.phase));
  });

  test("a full turn of time brings the innermost planet back", () => {
    const [p] = orrery(groups);
    if (!p) throw new Error("no planet");
    expect(planetAngle(p, 1)).toBeCloseTo(planetAngle(p, 0));
    const at = planetAt(p, 0.3);
    const { rx, ry } = orbitRadii(p);
    expect((at.x / rx) ** 2 + (at.y / ry) ** 2).toBeCloseTo(1);
    expect(Math.abs(at.depth)).toBeLessThanOrEqual(1);
  });

  test("an empty set of skills makes an empty orrery", () => {
    expect(orrery([])).toEqual([]);
  });

  test("turning brings a case to the front, and that is the one read", () => {
    const planets = orrery(groups);
    for (const t of [0, 0.25, 0.5, 1.7, 3.9]) {
      const front = frontPlanet(planets, t);
      const depths = planets.map((p) => planetAt(p, t).depth);
      expect(front).toBe(depths.indexOf(Math.max(...depths)));
    }
    const seen = new Set(
      Array.from({ length: 80 }, (_, i) => frontPlanet(planets, i / 20))
    );
    expect(seen.size).toBe(planets.length);
    expect(frontPlanet([], 1)).toBe(-1);
  });
});
