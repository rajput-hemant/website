import { signFor } from "@/flavors/benchlight/lib/neon/sign";
import {
  benchDrawingOf,
  compactPath,
  drawingOf,
  liftOf,
} from "@/flavors/benchlight/lib/neon/svg";
import { WALL_MARGIN } from "@/flavors/benchlight/lib/wall";
import { describe, expect, it } from "vitest";

/** Compact path data back to absolute points, one list per subpath. */
function decode(d: string): [number, number][][] {
  const out: [number, number][][] = [];
  const re = /([Ml])|(-?\d+)/g;
  let mode = "";
  const nums: number[] = [];
  let x = 0;
  let y = 0;
  const flush = () => {
    while (nums.length >= 2) {
      const a = nums.shift() ?? 0;
      const b = nums.shift() ?? 0;
      if (mode === "M") {
        x = a;
        y = b;
        out.push([[x, y]]);
        mode = "l";
      } else {
        x += a;
        y += b;
        out[out.length - 1]?.push([x, y]);
      }
    }
  };
  for (const m of d.matchAll(re)) {
    if (m[1]) {
      flush();
      mode = m[1];
    } else nums.push(Number(m[2]));
  }
  flush();
  return out;
}

/** The distance from a point to a polyline. */
function distance(px: number, py: number, line: [number, number][]) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1] ?? [0, 0];
    const [bx, by] = line[i] ?? [0, 0];
    const dx = bx - ax;
    const dy = by - ay;
    const len = dx * dx + dy * dy;
    const t =
      len > 0
        ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len))
        : 0;
    best = Math.min(best, Math.hypot(px - (ax + t * dx), py - (ay + t * dy)));
  }
  return best;
}

const sign = (name: string, featured = false) =>
  signFor({ slug: "s", name, status: "maintained", stack: 5, featured }, 0);

describe("compact path data", () => {
  it("keeps every point within the tolerance and a rounding of the line", () => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i <= 200; i++) {
      const a = (i / 200) * Math.PI * 1.5;
      xs.push(Math.cos(a) * 140.37 - 20.2);
      ys.push(Math.sin(a) * -90.81 + 5.55);
    }
    const d = compactPath(xs, ys, 0.5);
    expect(d).toMatch(/^M-?\d+[ -]\d+l/);
    const [line] = decode(d);
    if (!line) throw new Error("no line");
    expect(line.length).toBeLessThan(xs.length / 2);
    xs.forEach((x, i) => {
      expect(distance(x, ys[i] ?? 0, line)).toBeLessThan(0.5 + Math.SQRT1_2);
    });
    expect(line[0]).toEqual([Math.round(xs[0] ?? 0), Math.round(ys[0] ?? 0)]);
  });

  it("draws nothing for a single point", () => {
    expect(compactPath([1.2, 1.3], [4, 4.1], 0.5)).toBe("");
  });

  it("is whole numbers only, a moveto per run", () => {
    const d = drawingOf(sign("Infinitunes", true), WALL_MARGIN);
    for (const u of d.units) {
      expect(u.lit).not.toMatch(/\./);
      expect(u.lit.match(/M/g)?.length).toBe(decode(u.lit).length);
    }
  });
});

describe("the lift onto the bench", () => {
  it("lands inside the poster's frame, with the frame's own aspect", () => {
    for (const name of ["Infinitunes", "Lipi", "JioSaavn API (Rust)"]) {
      const s = sign(name, true);
      const lift = liftOf(s, WALL_MARGIN);
      const [, , vw = 1, vh = 1] = benchDrawingOf(s)
        .viewBox.split(" ")
        .map(Number);
      expect(lift.aspect).toBeCloseTo(vw / vh, 2);
      expect(lift.left).toBeGreaterThanOrEqual(0);
      expect(lift.top).toBeGreaterThanOrEqual(0);
      expect(lift.left + lift.width).toBeLessThanOrEqual(100);
      expect(lift.top + lift.height).toBeLessThanOrEqual(100);
      // The box keeps the wall drawing's shape, give or take the bench's lean.
      const [, , w = 1, h = 1] = drawingOf(s, WALL_MARGIN)
        .viewBox.split(" ")
        .map(Number);
      const shape = (lift.width * lift.aspect) / lift.height;
      expect(shape / (w / h)).toBeGreaterThan(0.9);
      expect(shape / (w / h)).toBeLessThan(1.15);
    }
  });
});
