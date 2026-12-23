import {
  barOf,
  clockLine,
  monthName,
  onTheClock,
  tapeSpan,
  type Shift,
} from "@/flavors/benchlight/lib/clock";
import { describe, expect, it } from "vitest";

const m = (year: number, month: number) => year * 12 + month - 1;
const today = m(2026, 6);
const zunta: Shift = {
  id: "a",
  company: "Zunta",
  start: m(2026, 1),
  end: null,
};
const blai: Shift = {
  id: "b",
  company: "Blai",
  start: m(2025, 9),
  end: m(2026, 5),
};
const proghit: Shift = {
  id: "c",
  company: "Proghit",
  start: m(2024, 9),
  end: m(2026, 1),
};
const shifts = [zunta, blai, proghit];

describe("the time clock", () => {
  it("names a month", () => {
    expect(monthName(m(2024, 9))).toBe("Sep 2024");
    expect(monthName(m(2026, 1))).toBe("Jan 2026");
  });

  it("finds the cards on the clock, last month and open shifts included", () => {
    expect(onTheClock(shifts, m(2026, 1), today).map((s) => s.id)).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(onTheClock(shifts, today, today).map((s) => s.id)).toEqual(["a"]);
    expect(onTheClock(shifts, m(2024, 1), today)).toEqual([]);
  });

  it("lays every shift on a tape from the first punch to today", () => {
    const span = tapeSpan(shifts, today);
    expect(span).toEqual({ first: m(2024, 9), last: today });
    const bar = barOf(proghit, span, today);
    expect(bar.left).toBe(0);
    expect(bar.width).toBeCloseTo(17 / 22);
    const open = barOf(zunta, span, today);
    expect(open.left + open.width).toBeCloseTo(1);
  });

  it("says who was on the clock", () => {
    expect(clockLine(shifts, m(2025, 10), today)).toBe(
      "Oct 2025: on the clock at Blai and Proghit"
    );
    expect(clockLine(shifts, today, today)).toBe(
      "Jun 2026: on the clock at Zunta"
    );
    expect(clockLine(shifts, m(2024, 1), today)).toBe(
      "Jan 2024: off the clock"
    );
  });
});
