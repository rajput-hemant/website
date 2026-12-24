import { describe, expect, it } from "vitest";

import type { Update } from "@/lib/data/types";

import {
  coneBend,
  heatShare,
  monthLabel,
  OPEN_LEAN,
  spyHole,
  writtenBy,
  yearStep,
} from "../spy-hole";

const entry = (id: string, date: string): Update => ({
  id,
  date,
  text: `Entry ${id}`,
  category: "site",
});

// Newest first, as the changelog comes.
const diary = [
  entry("e", "2026-05-01"),
  entry("d", "2026-01-10"),
  entry("c", "2024-09-01"),
  entry("b", "2024-06-01"),
  entry("a", "2022-11-01"),
];

const m = (year: number, month: number) => year * 12 + month - 1;

describe("spyHole", () => {
  it("is null for an empty diary", () => {
    expect(spyHole([])).toBeNull();
  });

  it("spans the oldest entry to the later of the newest and the update", () => {
    const spy = spyHole(diary, "2026-09-25");
    expect(spy?.from).toBe(m(2022, 11));
    expect(spy?.to).toBe(m(2026, 9));
    expect(spyHole(diary, "2020-01-01")?.to).toBe(m(2026, 5));
  });

  it("stands a cone for every year with entries, oldest first", () => {
    const spy = spyHole(diary);
    expect(spy?.cones.map((c) => c.year)).toEqual([2022, 2024, 2026]);
    expect(spy?.cones[1]?.months).toEqual([m(2024, 6), m(2024, 9)]);
    expect(spy?.entries.map((e) => e.id)).toEqual(["a", "b", "c", "d", "e"]);
  });
});

describe("coneBend", () => {
  const spy = spyHole(diary, "2026-09-25");
  const cone = spy?.cones[1];
  if (!spy || !cone) throw new Error("no spy hole");

  it("stands before its year and leans as its entries are written", () => {
    expect(coneBend(cone, m(2023, 12))).toBe(0);
    expect(coneBend(cone, m(2024, 7))).toBeCloseTo(OPEN_LEAN / 2);
    expect(coneBend(cone, m(2024, 10))).toBeCloseTo(OPEN_LEAN);
  });

  it("goes down only once its year is out", () => {
    expect(coneBend(cone, m(2024, 11))).toBeLessThan(1);
    expect(coneBend(cone, m(2024, 12))).toBe(1);
  });

  it("leaves the year still in the kiln leaning, never down", () => {
    const open = spy.cones[2];
    if (!open) throw new Error("no open cone");
    expect(coneBend(open, spy.to)).toBeCloseTo(OPEN_LEAN);
  });
});

describe("the heat", () => {
  const spy = spyHole(diary, "2026-09-25");
  if (!spy) throw new Error("no spy hole");

  it("counts the entries written by a month", () => {
    expect(writtenBy(spy, m(2024, 6)).map((e) => e.id)).toEqual(["a", "b"]);
    expect(writtenBy(spy, spy.to)).toHaveLength(5);
  });

  it("reads 0 to 1 across the span, and full for a span of one month", () => {
    expect(heatShare(spy, spy.from)).toBe(0);
    expect(heatShare(spy, spy.to)).toBe(1);
    const one = spyHole([entry("x", "2025-03-01")]);
    if (!one) throw new Error("no spy hole");
    expect(heatShare(one, one.from)).toBe(1);
  });

  it("steps a year at a time to a year's end, inside the span", () => {
    expect(yearStep(spy, m(2024, 3), 1)).toBe(m(2024, 12));
    expect(yearStep(spy, m(2024, 12), 1)).toBe(m(2025, 12));
    expect(yearStep(spy, m(2024, 3), -1)).toBe(m(2023, 12));
    expect(yearStep(spy, m(2026, 2), 1)).toBe(spy.to);
    expect(yearStep(spy, m(2023, 1), -1)).toBe(m(2022, 12));
    expect(yearStep(spy, m(2022, 12), -1)).toBe(spy.from);
  });

  it("names a month", () => {
    expect(monthLabel(m(2024, 3))).toBe("Mar 2024");
    expect(monthLabel(m(2026, 12))).toBe("Dec 2026");
  });
});
