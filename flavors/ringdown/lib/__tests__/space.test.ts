import { rulerIndex } from "@/flavors/ringdown/components/site/plate-ruler";
import { pages } from "@/flavors/ringdown/content";
import {
  envelope,
  oscillogram,
  penTime,
  sectionAt,
  sectionSwings,
  shares,
  starts,
} from "@/flavors/ringdown/lib/harmonograph/envelope";
import {
  figuresFor,
  type FigureSource,
} from "@/flavors/ringdown/lib/harmonograph/figure";
import {
  bobAt,
  LENGTH_MAX,
  LENGTH_MIN,
  notchLength,
  onTuning,
  period,
  periodText,
  setTuning,
  SWING_PEAKS,
  SWING_PERIODS,
  swingAngle,
  tuningNow,
} from "@/flavors/ringdown/lib/harmonograph/pendulum";
import {
  dampToV,
  dialFigure,
  FIND,
  found,
  labelSide,
  nearest,
  nearestRatio,
  pointsOf,
  ratioToU,
  ratioValue,
  uToRatio,
  vToDamp,
} from "@/flavors/ringdown/lib/harmonograph/space";
import { describe, expect, it } from "vitest";

const sources: FigureSource[] = [
  {
    slug: "a",
    name: "A",
    status: "active",
    year: 2024,
    stack: 4,
    featured: true,
  },
  {
    slug: "b",
    name: "B",
    status: "archived",
    year: 2019,
    stack: 2,
    featured: false,
  },
  {
    slug: "c",
    name: "C",
    status: "wip",
    year: null,
    stack: 0,
    featured: false,
  },
  {
    slug: "d",
    name: "D",
    status: "active",
    year: 2024,
    stack: 4,
    featured: false,
  },
];

describe("parameter space", () => {
  const figures = figuresFor(sources);
  const points = pointsOf(figures);

  it("maps both axes there and back", () => {
    for (const r of [1, 1.25, 1.5, 2]) {
      expect(uToRatio(ratioToU(r))).toBeCloseTo(r, 9);
    }
    for (const d of [0.01, 0.03, 0.09]) {
      expect(vToDamp(dampToV(d))).toBeCloseTo(d, 9);
    }
    expect(ratioToU(0)).toBe(0);
    expect(ratioToU(9)).toBe(1);
  });

  it("reads a figure's ratio as the faster over the slower", () => {
    expect(
      ratioValue({
        x: { amp: 1, freq: 1, phase: 0, damp: 0.01 },
        y: { amp: 1, freq: 0.5, phase: 0, damp: 0.01 },
      })
    ).toBeCloseTo(2, 9);
  });

  it("puts every plate on the plot, none on top of another", () => {
    expect(points).toHaveLength(figures.length);
    for (const p of points) {
      expect(p.u).toBeGreaterThanOrEqual(0);
      expect(p.u).toBeLessThanOrEqual(1);
      for (const q of points) {
        if (q !== p) {
          expect(Math.hypot(p.u - q.u, p.v - q.v)).toBeGreaterThan(FIND);
        }
      }
    }
  });

  it("finds a plate only at its own setting", () => {
    for (const p of points) {
      expect(found(points, p.u, p.v)).toBe(p.index);
      expect(nearest(points, p.u, p.v)).toEqual({
        index: p.index,
        distance: 0,
      });
    }
    expect(found([], 0.5, 0.5)).toBe(-1);
    expect(nearest([], 0.5, 0.5).index).toBe(-1);
  });

  it("draws a found plate's own figure, and a new one off the points", () => {
    const near = figures[0] ?? null;
    expect(dialFigure(0.4, 0.4, near, true)).toBe(near);
    const off = dialFigure(ratioToU(1.5), dampToV(0.02), near, false);
    expect(off.index).toBe(-1);
    expect(off.x.freq / off.y.freq).toBeCloseTo(1.5, 6);
    expect((off.x.damp + off.y.damp) / 2).toBeCloseTo(0.02, 6);
    expect(off.ratio).toEqual(nearestRatio(1.5));
    expect(nearestRatio(1.49)).toEqual([3, 2]);
  });

  it("moves a crowded point's numeral below", () => {
    const low = { index: 0, u: 0.5, v: 0.5 };
    const high = { index: 1, u: 0.52, v: 0.55 };
    expect(labelSide([low, high], low)).toBe("below");
    expect(labelSide([low, high], high)).toBe("above");
    const edge = { index: 2, u: 0.95, v: 0.2 };
    expect(labelSide([edge], edge)).toBe("left");
  });
});

describe("the envelope", () => {
  const [f] = figuresFor(sources);

  it("runs the swing and its envelope across the width", () => {
    if (!f) throw new Error("no figure");
    const swing = oscillogram(f, 600, 96, 4);
    expect(swing.startsWith("M0 ")).toBe(true);
    expect(swing).toContain("L600 ");
    expect(envelope(f, 600, 96, 8).match(/M/g)).toHaveLength(2);
  });

  it("shares the swings between sections by weight, without gaps", () => {
    const even = shares([1, 1, 1]);
    const parts = [0, 1, 2].map((i) => sectionSwings(i, even, 90));
    expect(parts[0]?.from).toBe(1);
    expect(parts[2]?.to).toBe(90);
    expect(parts[1]?.from).toBe((parts[0]?.to ?? 0) + 1);
    // A long section takes the longer share; a short one is not raced.
    const [long = 0, short = 0] = shares([900, 100]);
    expect(long).toBeCloseTo(0.9, 2);
    expect(short).toBeCloseTo(0.1, 2);
    expect(sectionSwings(1, [long, short], 100)).toEqual({ from: 91, to: 100 });
    // Nothing measured yet, or nonsense: an even share.
    expect(shares([0, 0])).toEqual([0.5, 0.5]);
    expect(shares([Number.NaN, 4])[0]).toBeGreaterThan(0);
    expect(shares([])).toEqual([]);
  });

  it("turns the reader's place into pen time, from 0 at the top to 1 at the lift", () => {
    expect(penTime(360, 360, 2360)).toBe(0);
    expect(penTime(1360, 360, 2360)).toBeCloseTo(0.5, 9);
    expect(penTime(2360, 360, 2360)).toBe(1);
    expect(penTime(4000, 360, 2360)).toBe(1);
    expect(penTime(10, 360, 360)).toBe(0);
    const at = starts([0.25, 0.5, 0.25]);
    expect(at).toEqual([0, 0.25, 0.75]);
    expect(sectionAt(0, at)).toBe(0);
    expect(sectionAt(0.3, at)).toBe(1);
    expect(sectionAt(1, at)).toBe(2);
  });
});

describe("the tuning pendulum", () => {
  it("lengthens notch by notch, and a longer rod swings slower", () => {
    expect(notchLength(0, 5)).toBeCloseTo(LENGTH_MIN, 9);
    expect(notchLength(4, 5)).toBeCloseTo(LENGTH_MAX, 9);
    expect(notchLength(0, 1)).toBeCloseTo((LENGTH_MIN + LENGTH_MAX) / 2, 9);
    expect(period(1)).toBeGreaterThan(period(0.25));
    expect(period(0.25)).toBeCloseTo(1.003, 2);
    expect(bobAt(LENGTH_MAX)).toBeGreaterThan(bobAt(LENGTH_MIN));
    expect(periodText(1.5)).toBe("1.50 s");
  });

  it("swings out to its first peak in a quarter period, then dies away to rest", () => {
    const T = 1.4;
    expect(swingAngle(0, T)).toBe(0);
    expect(swingAngle(T / 4, T)).toBeCloseTo(SWING_PEAKS[0] ?? 0, 6);
    expect(swingAngle((3 * T) / 4, T)).toBeCloseTo(-(SWING_PEAKS[1] ?? 0), 6);
    expect(swingAngle(T / 4, T, -1)).toBeCloseTo(-(SWING_PEAKS[0] ?? 0), 6);
    expect(swingAngle(SWING_PERIODS * T, T)).toBe(0);
    let late = 0;
    for (let s = 3 * T; s < 4 * T; s += 0.01) {
      late = Math.max(late, Math.abs(swingAngle(s, T)));
    }
    expect(late).toBeLessThan(1);
  });

  it("tells the live pendulum of a new setting, and only a new one", () => {
    let heard = 0;
    const off = onTuning(() => heard++);
    setTuning({ bob: 0.5, period: 1, swing: 0, held: false });
    setTuning({ bob: 0.5, period: 1, swing: 0, held: false });
    expect(heard).toBe(1);
    setTuning({ bob: 0.5, period: 1, swing: 1, held: false });
    expect(tuningNow()?.swing).toBe(1);
    setTuning(null);
    expect(heard).toBe(3);
    off();
  });
});

describe("the plate ruler", () => {
  it("names the part a path belongs to", () => {
    const at = (href: string) => pages.findIndex((p) => p.href === href);
    expect(rulerIndex("/")).toBe(at("/"));
    expect(rulerIndex("/projects/calculator")).toBe(at("/projects"));
    expect(rulerIndex("/ask/page/2")).toBe(at("/ask"));
    expect(rulerIndex("/nowhere")).toBe(-1);
  });
});
