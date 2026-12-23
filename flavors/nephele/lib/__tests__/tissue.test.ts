import {
  curlInto,
  easeLift,
  foldAt,
  makeCurl,
  placeOnRoll,
  RESTING,
  rollRadius,
} from "@/flavors/nephele/lib/tissue";
import { expect, test } from "vitest";

const points = (xs: Float64Array, n: number) =>
  Array.from({ length: n }, (_, i) => ({
    p: xs[i * 2] ?? Number.NaN,
    z: xs[i * 2 + 1] ?? Number.NaN,
  }));

test("lies whole at rest and turns past the spine at the full lift", () => {
  const rest = curlInto(RESTING, makeCurl());
  expect(rest.fold).toBe(1);
  expect(rest.frontN).toBe(0);
  expect(rest.backN).toBe(0);
  const done = curlInto(1, makeCurl());
  // The whole roll, its crest included, has left the plate.
  expect(done.crest).toBeLessThanOrEqual(1e-9);
  expect(done.flipTo).toBeLessThan(0);
});

test("moves the fold line from the free edge to the spine as it lifts", () => {
  let last = foldAt(0);
  for (let t = 0.1; t <= 1.0001; t += 0.1) {
    const f = foldAt(t);
    expect(f).toBeLessThan(last);
    last = f;
  }
  expect(foldAt(-2)).toBe(1);
  expect(foldAt(4)).toBeCloseTo(-rollRadius(1));
});

test("wraps the paper round the roll, then lays it back on itself", () => {
  const r = 0.08;
  expect(placeOnRoll(0, 0.5, r)).toEqual([0.5, 0]);
  const [pc, zc] = placeOnRoll((Math.PI * r) / 2, 0.5, r);
  expect(pc).toBeCloseTo(0.5 + r);
  expect(zc).toBeCloseTo(r);
  const [pt, zt] = placeOnRoll(Math.PI * r, 0.5, r);
  expect(pt).toBeCloseTo(0.5);
  expect(zt).toBeCloseTo(2 * r);
  // Past the roll it lies flat, back toward the spine, as far as it went.
  const [pf, zf] = placeOnRoll(Math.PI * r + 0.2, 0.5, r);
  expect(pf).toBeCloseTo(0.3);
  expect(zf).toBeCloseTo(2 * r);
});

test("draws a small lift as the roll's near face only, a larger one over the crest", () => {
  const small = curlInto(0.03, makeCurl());
  expect(small.frontN).toBeGreaterThan(1);
  expect(small.backN).toBe(0);
  for (const { p, z } of points(small.front, small.frontN)) {
    expect(p).toBeLessThanOrEqual(1 + 1e-9);
    expect(z).toBeGreaterThanOrEqual(0);
  }
  const mid = curlInto(0.4, makeCurl());
  expect(mid.frontN).toBeGreaterThan(1);
  expect(mid.backN).toBeGreaterThan(1);
  // The far face runs one way, from the crest back toward the spine, so it
  // is one surface with no fold in its outline.
  const back = points(mid.back, mid.backN);
  for (let i = 1; i < back.length; i++) {
    expect(back[i]?.p ?? 0).toBeLessThanOrEqual((back[i - 1]?.p ?? 0) + 1e-9);
  }
  // It ends where the free edge lies turned back.
  expect(back.at(-1)?.p).toBeCloseTo(mid.flipTo);
  // The near face runs out from the fold line to the crest.
  const near = points(mid.front, mid.frontN);
  expect(near[0]?.p).toBeCloseTo(mid.fold);
  expect(near.at(-1)?.p).toBeCloseTo(mid.crest);
});

test("keeps the paper's length: what lies back on the sheet is what went over the roll", () => {
  for (const t of [0.05, 0.3, 0.6, 0.9]) {
    const c = curlInto(t, makeCurl());
    const lifted = 1 - c.fold;
    const over = lifted - Math.PI * c.radius;
    if (over > 0) expect(c.fold - c.flipTo).toBeCloseTo(over);
    else expect(c.flipTo).toBe(c.fold);
  }
});

test("reuses its buffers", () => {
  const out = makeCurl();
  const front = out.front;
  curlInto(0.5, out);
  curlInto(0.2, out);
  expect(out.front).toBe(front);
});

test("eases between lifts and stays inside them", () => {
  expect(easeLift(0, 1, 0)).toBe(0);
  expect(easeLift(0, 1, 1)).toBe(1);
  expect(easeLift(0, 1, 0.5)).toBeCloseTo(0.5);
  expect(easeLift(1, 0, 2)).toBe(0);
});
