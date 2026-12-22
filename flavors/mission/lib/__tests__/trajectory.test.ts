import { flightPlan } from "@/flavors/mission/lib/flight";
import {
  NARROW,
  plotFor,
  timeAt,
  WIDE,
  xAt,
  yearAt,
  yOn,
} from "@/flavors/mission/lib/trajectory";
import { describe, expect, it } from "vitest";

import { experience } from "@/content/fallback/experience";
import { projects } from "@/content/fallback/projects";

/** The item at `i`, or a failed test. */
function at<T>(list: readonly T[], i: number): T {
  const item = list[i];
  if (item === undefined) throw new Error(`nothing at ${i}`);
  return item;
}

const flight = flightPlan(experience, projects, new Date(2026, 8, 27));
const plot = plotFor(flight, WIDE);

describe("plotFor", () => {
  it("compresses pre-launch from January of the first ground test", () => {
    expect(plot.tg).toBe(-29);
    expect(xAt(plot, plot.tg)).toBe(0);
    expect(xAt(plot, 0)).toBe(plot.x0);
  });

  it("draws one arc per phase, the current one running on dotted", () => {
    expect(plot.arcs).toHaveLength(6);
    expect(plot.arcs.filter((arc) => arc.cont)).toHaveLength(1);
    const tallest = Math.max(...plot.arcs.map((a) => a.h));
    expect(tallest).toBeCloseTo(plot.base - 44);
  });

  it("labels T-0 and every 3rd month, only every 6th when narrow", () => {
    expect(plot.ticks[0]?.label).toBe("T-0");
    expect(plot.ticks[3]?.label).toBe("SEP 24");
    const narrow = plotFor(flight, NARROW);
    expect(narrow.ticks[3]?.label).toBeNull();
    expect(narrow.ticks[6]?.label).toBe("DEC 24");
  });
});

describe("scrubbing", () => {
  it("maps plot x back to mission time, clamped to today", () => {
    expect(timeAt(plot, xAt(plot, 12), flight.now)).toBeCloseTo(12);
    expect(timeAt(plot, WIDE.width, flight.now)).toBe(flight.now);
    expect(timeAt(plot, -10, flight.now)).toBe(plot.tg);
  });

  it("puts the cursor dot on the arc, at its peak mid-phase", () => {
    const arc = at(plot.arcs, 0);
    const mid = (arc.phase.a + (arc.phase.b ?? 0)) / 2;
    expect(yOn(plot, arc, mid, flight.now)).toBeCloseTo(plot.base - arc.h);
    expect(yOn(plot, arc, arc.phase.a, flight.now)).toBeCloseTo(plot.base);
  });
});

describe("labels", () => {
  for (const [name, size] of [
    ["wide", WIDE],
    ["narrow", NARROW],
  ] satisfies [string, typeof WIDE][]) {
    it(`never overprint each other (${name})`, () => {
      const labels = plotFor(flight, size).arcs.map((arc) => arc.label);
      labels.forEach((p, i) => {
        labels.slice(i + 1).forEach((q) => {
          const box = (l: typeof p) =>
            l.anchor === "end" ? [l.x - 26, l.x] : [l.x - 13, l.x + 13];
          const [pl = 0, pr = 0] = box(p);
          const [ql = 0, qr = 0] = box(q);
          const apart = pr <= ql || qr <= pl || Math.abs(p.y - q.y) >= 12;
          expect(apart).toBe(true);
        });
      });
    });
  }

  it("reads the phase in flight left of the NOW line", () => {
    const current = plot.arcs.find((arc) => arc.cont);
    expect(current?.label.anchor).toBe("end");
    expect(current?.label.x).toBeLessThan(plot.nowX);
  });

  it("keeps T-0 clear of the axis break", () => {
    expect(plot.x0 - 4).toBeGreaterThanOrEqual(WIDE.gutter + 12);
  });
});

describe("pre-launch", () => {
  it("gives each year before T-0 a slot with its ground tests", () => {
    expect(plot.years.map((y) => y.year)).toEqual([2022, 2023, 2024]);
    expect(at(plot.years, 0).x0).toBe(0);
    expect(at(plot.years, 2).x1).toBeCloseTo(WIDE.gutter);
    const tests = plot.years.flatMap((y) => y.tests);
    expect(tests).toEqual(Object.values(flight.pre?.tests ?? {}).flat());
  });

  it("finds the year under a pre-launch time", () => {
    expect(yearAt(plot, flight, plot.tg)?.year).toBe(2022);
    expect(yearAt(plot, flight, -1)?.year).toBe(2024);
    expect(yearAt(plot, flight, 0)).toBeNull();
  });
});
