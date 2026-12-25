import {
  carry,
  combAt,
  combed,
  combOf,
  drawFor,
  REACH,
  STRIP_H,
  STRIP_W,
  stripeEdges,
  stripeInk,
  stripePaths,
} from "@/flavors/ebru/lib/comb-rack";
import { describe, expect, it } from "vitest";

describe("the comb rack", () => {
  it("gives a comb a tine for each skill, spread evenly down the strip", () => {
    const comb = combOf(4);
    expect(comb.tines).toEqual([16.5, 49.5, 82.5, 115.5]);
    expect(combOf(0).tines).toHaveLength(1);
    expect(combOf(20).lambda).toBeLessThan(comb.lambda);
  });

  it("carries ink most on a tine's line and little between tines", () => {
    const comb = combOf(5);
    for (const y of comb.tines) expect(carry(comb, y)).toBeCloseTo(1);
    const mid = ((comb.tines[0] ?? 0) + (comb.tines[1] ?? 0)) / 2;
    expect(carry(comb, mid)).toBeLessThan(0.25);
  });

  it("moves nothing the comb has not reached, and nothing past its reach", () => {
    expect(combed(300, 200, REACH)).toBe(300);
    expect(combed(100, 130, REACH)).toBe(130);
    expect(combed(100, 600, REACH)).toBe(100 + REACH);
  });

  it("never lets two stripes cross: the pull keeps their order", () => {
    const comb = combOf(7);
    for (const draw of [0.2, 0.5, 0.9, 1]) {
      const x = combAt(draw);
      for (let y = 0; y <= STRIP_H; y += 3) {
        const pull = REACH * carry(comb, y);
        let last = -Infinity;
        for (const x0 of stripeEdges()) {
          const at = combed(x0, x, pull);
          expect(at).toBeGreaterThanOrEqual(last);
          last = at;
        }
      }
    }
  });

  it("maps a draw to the comb's place and back", () => {
    for (const draw of [0, 0.25, 0.5, 1])
      expect(drawFor(combAt(draw))).toBeCloseTo(draw);
    expect(combAt(0)).toBeLessThan(0);
    // Edge to edge, so the comb travels with the range's thumb.
    expect(combAt(1)).toBe(STRIP_W + 8);
    expect(combAt(0.5)).toBeCloseTo(STRIP_W / 2);
  });

  it("covers the strip with stripes of pots and paper in turn", () => {
    const edges = stripeEdges();
    expect(edges[0]).toBeLessThan(0);
    expect(edges.at(-1)).toBeLessThan(STRIP_W);
    const inks = edges.map((_, k) => stripeInk(k, 5));
    expect(inks.filter((i) => i === -1).length).toBeGreaterThan(10);
    expect(new Set(inks.filter((i) => i >= 0))).toEqual(
      new Set([0, 1, 2, 3, 4])
    );
  });

  it("draws straight stripes before the comb comes, combed ones after", () => {
    const comb = combOf(4);
    const before = stripePaths(comb, 0);
    const edges = stripeEdges();
    const onStrip = before.filter((_, k) => (edges[k] ?? -1) >= 0);
    expect(onStrip.every((d) => !d.includes("L"))).toBe(true);
    const after = stripePaths(comb, 1);
    expect(after).toHaveLength(before.length);
    expect(after.every((d) => d.includes("L"))).toBe(true);
  });
});
