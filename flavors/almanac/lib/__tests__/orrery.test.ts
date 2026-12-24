import { describe, expect, test } from "vitest";

import { skills } from "@/content/fallback/skills";

import {
  frontPlanet,
  frontRuns,
  orbitRadii,
  orrery,
  ORRERY_R,
  planetAngle,
  planetAt,
  stepCase,
  stepRuns,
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

describe("stepping the orrery", () => {
  const planets = orrery(groups);
  const fronts = frontRuns(planets, 4);
  const runs = stepRuns(fronts);

  test("the runs cover the turns, one case at a time", () => {
    for (const list of [fronts, runs]) {
      expect(list[0]?.from).toBe(0);
      expect(list.at(-1)?.to).toBe(4);
      for (let i = 1; i < list.length; i++) {
        expect(list[i]?.index).not.toBe(list[i - 1]?.index);
      }
    }
  });

  test("every step forward brings a different case to the front", () => {
    let t = 0;
    let front = frontPlanet(planets, t);
    for (let i = 0; i < runs.length - 1; i++) {
      const next = stepCase(runs, t, 1);
      expect(next).toBeGreaterThan(t);
      const now = frontPlanet(planets, next);
      expect(now).not.toBe(front);
      t = next;
      front = now;
    }
    // At the end it stays.
    expect(stepCase(runs, t, 1)).toBe(t);
  });

  test("a step back returns the way it came", () => {
    const there = stepCase(runs, 0, 1);
    const further = stepCase(runs, there, 1);
    expect(stepCase(runs, further, -1)).toBeCloseTo(there, 2);
  });
});

describe("the orrery's steps", () => {
  const real = orrery(skills);
  const runs = stepRuns(frontRuns(real, 4));

  test("each step turns the planets visibly", () => {
    let t = 0;
    let steps = 0;
    for (;;) {
      const next = stepCase(runs, t, 1);
      if (next === t) break;
      expect(next - t).toBeGreaterThanOrEqual(0.1);
      t = next;
      steps++;
    }
    expect(steps).toBeGreaterThan(3);
  });

  test("a step stops where its own case is at the front", () => {
    for (const r of runs) expect(frontPlanet(real, r.at)).toBe(r.index);
  });

  test("a grazing run folds into its longer neighbour", () => {
    const folded = stepRuns([
      { index: 0, from: 0, to: 0.6 },
      { index: 1, from: 0.6, to: 0.64 },
      { index: 2, from: 0.64, to: 0.7 },
      { index: 0, from: 0.7, to: 1.2 },
    ]);
    expect(folded).toEqual([{ index: 0, from: 0, to: 1.2, at: 0.3 }]);
    const kept = stepRuns([
      { index: 0, from: 0, to: 0.5 },
      { index: 1, from: 0.5, to: 0.62 },
      { index: 2, from: 0.62, to: 1 },
    ]);
    expect(kept.map((r) => r.index)).toEqual([0, 1, 2]);
  });
});

describe("the orrery in perspective", () => {
  test("the near side swells and drops, the far side shrinks and rises", async () => {
    const { orreryView, TILT } = await import("../orrery");
    const v = orreryView(TILT);
    const near = v.at(90, 300);
    const far = v.at(270, 300);
    expect(near.k).toBeGreaterThan(far.k);
    expect(near.y).toBeGreaterThan(0);
    expect(far.y).toBeLessThan(0);
    expect(near.depth).toBe(1);
    expect(far.depth).toBe(-1);
    // At the default tilt the drawing fills its frame unscaled.
    expect(v.fit).toBe(1);
  });

  test("a steep tilt is fitted to the frame, a flat one is not enlarged", async () => {
    const { orreryFrame, orreryView, TILT_RANGE, ORRERY_R } =
      await import("../orrery");
    const frame = orreryFrame();
    const steep = orreryView(TILT_RANGE.max);
    expect(steep.fit).toBeLessThan(1);
    expect(steep.at(90, ORRERY_R).y).toBeLessThanOrEqual(frame.down + 1e-6);
    expect(-steep.at(270, ORRERY_R).y).toBeLessThanOrEqual(frame.up + 1e-6);
    expect(orreryView(TILT_RANGE.min).fit).toBe(1);
    // Out of range tilts are held to it.
    expect(orreryView(200).tilt).toBe(TILT_RANGE.max);
  });
});
