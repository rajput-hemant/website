import { describe, expect, it } from "vitest";

import { comb, createDish, drop, grow, pathOf, thrown, walkAt } from "../dish";

/** The area inside an outline (shoelace). */
function area(points: readonly number[]) {
  let a = 0;
  const n = points.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    a +=
      (points[i * 2] ?? 0) * (points[j * 2 + 1] ?? 0) -
      (points[j * 2] ?? 0) * (points[i * 2 + 1] ?? 0);
  }
  return Math.abs(a) / 2;
}

describe("the test dish", () => {
  it("lays a drop as a ring of ink", () => {
    const dish = createDish(600, 400);
    drop(dish, 300, 200, 40, "#9c2f37");
    expect(dish.inks).toHaveLength(1);
    expect(area(dish.inks[0]?.points ?? [])).toBeCloseTo(Math.PI * 1600, -2);
  });

  it("pushes an older ink into a ring round a new drop, keeping its area outside", () => {
    const dish = createDish(600, 400);
    drop(dish, 300, 200, 40, "#9c2f37");
    drop(dish, 300, 200, 30, "#26385c");
    // The first ink's outline now encloses both drops: r^2 = 40^2 + 30^2.
    expect(area(dish.inks[0]?.points ?? [])).toBeCloseTo(Math.PI * 2500, -2);
  });

  it("grows a drop as one drop of the final size", () => {
    const a = createDish(600, 400);
    drop(a, 300, 200, 40, "#9c2f37");
    drop(a, 320, 210, 5, "#26385c");
    grow(a, 320, 210, 5, 30);
    const b = createDish(600, 400);
    drop(b, 300, 200, 40, "#9c2f37");
    drop(b, 320, 210, 30, "#26385c");
    expect(area(a.inks[0]?.points ?? [])).toBeCloseTo(
      area(b.inks[0]?.points ?? []),
      -1
    );
  });

  it("carries ink along a comb and leaves far ink alone", () => {
    const dish = thrown(600, 400, [
      { x: 150, y: 200, r: 40, hex: "#9c2f37" },
      { x: 500, y: 60, r: 20, hex: "#26385c" },
    ]);
    const far = [...(dish.inks[1]?.points ?? [])];
    const before = Math.max(
      ...(dish.inks[0]?.points ?? []).filter((_, i) => i % 2 === 0)
    );
    comb(dish, 100, 200, 220, 200, 3, 20, 12);
    const after = Math.max(
      ...(dish.inks[0]?.points ?? []).filter((_, i) => i % 2 === 0)
    );
    expect(after).toBeGreaterThan(before + 20);
    expect(dish.inks[1]?.points).toEqual(far);
  });

  it("writes a closed path and walks inside the dish", () => {
    const dish = thrown(600, 400, [{ x: 300, y: 200, r: 30, hex: "#000" }]);
    const d = pathOf(dish.inks[0]?.points ?? []);
    expect(d.startsWith("M")).toBe(true);
    expect(d.endsWith("z")).toBe(true);
    for (let k = 0; k < 20; k++) {
      const [x, y] = walkAt(dish, k);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(600);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(400);
    }
  });

  it("writes the same outline in fewer bytes: steps to a tenth, straight runs left out", () => {
    const dish = thrown(1200, 400, [
      { x: 300, y: 200, r: 18, hex: "#000" },
      { x: 300, y: 200, r: 13, hex: "#fff" },
      { x: 310, y: 190, r: 18, hex: "#000" },
    ]);
    comb(dish, 250, 200, 360, 200, 3, 12, 8);
    for (const ink of dish.inks) {
      const d = pathOf(ink.points);
      // Back to absolute points: M x y, then relative steps.
      const nums = (d.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
      const drawn: [number, number][] = [];
      let x = 0;
      let y = 0;
      for (let i = 0; i + 1 < nums.length; i += 2) {
        x = i === 0 ? (nums[0] ?? 0) : x + (nums[i] ?? 0);
        y = i === 0 ? (nums[1] ?? 0) : y + (nums[i + 1] ?? 0);
        drawn.push([x, y]);
      }
      // Every point drawn is one of the outline's, to a tenth.
      const rounded = new Set<string>();
      for (let i = 0; i < ink.points.length; i += 2)
        rounded.add(
          `${Math.round((ink.points[i] ?? 0) * 10)},${Math.round((ink.points[i + 1] ?? 0) * 10)}`
        );
      for (const [px, py] of drawn)
        expect(
          rounded.has(`${Math.round(px * 10)},${Math.round(py * 10)}`)
        ).toBe(true);
      // Every point left out lies within half a tenth (and the rounding) of the edge drawn.
      const near = (qx: number, qy: number) =>
        Math.min(
          ...drawn.map(([ax, ay], k) => {
            const [bx, by] = drawn[(k + 1) % drawn.length] ?? [ax, ay];
            const l2 = (bx - ax) ** 2 + (by - ay) ** 2;
            const t =
              l2 > 0
                ? Math.max(
                    0,
                    Math.min(
                      1,
                      ((qx - ax) * (bx - ax) + (qy - ay) * (by - ay)) / l2
                    )
                  )
                : 0;
            return Math.hypot(
              qx - (ax + t * (bx - ax)),
              qy - (ay + t * (by - ay))
            );
          })
        );
      for (let i = 0; i < ink.points.length; i += 2)
        expect(near(ink.points[i] ?? 0, ink.points[i + 1] ?? 0)).toBeLessThan(
          0.2
        );
      // And it is far shorter than writing every point absolutely.
      expect(d.length).toBeLessThan((ink.points.length / 2) * 8);
    }
  });
});
