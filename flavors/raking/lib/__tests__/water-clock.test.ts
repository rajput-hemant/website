import {
  clockAt,
  facing,
  monthName,
  planStone,
  runningAt,
  SEATS,
  tiltFor,
  tips,
} from "@/flavors/raking/lib/water-clock";
import { describe, expect, test } from "vitest";

describe("the water clock", () => {
  test("fills a twelfth a month and counts whole years", () => {
    expect(clockAt(0)).toEqual({ years: 0, fill: 0 });
    expect(clockAt(6)).toEqual({ years: 0, fill: 0.5 });
    expect(clockAt(12)).toEqual({ years: 1, fill: 0 });
    expect(clockAt(30)).toEqual({ years: 2, fill: 0.5 });
    expect(clockAt(-3)).toEqual({ years: 0, fill: 0 });
  });

  test("leans from open end up toward level as it fills", () => {
    expect(tiltFor(0)).toBe(22);
    expect(tiltFor(1)).toBe(4);
    expect(tiltFor(2)).toBe(4);
    expect(tiltFor(0.5)).toBe(13);
  });

  test("tips only when a move crosses a year", () => {
    expect(tips(11, 12)).toBe(true);
    expect(tips(12, 11)).toBe(true);
    expect(tips(1, 11)).toBe(false);
    expect(tips(0, 30)).toBe(true);
  });

  test("names the month and the roles running in it", () => {
    expect(monthName(2025 * 12 + 4)).toBe("May 2025");
    expect(monthName(2024 * 12 + 11)).toBe("December 2024");
    const roles = [
      { company: "A", start: 10, end: 20 },
      { company: "B", start: 15, end: 30 },
    ];
    expect(runningAt(roles, 12)).toEqual(["A"]);
    expect(runningAt(roles, 20)).toEqual(["A", "B"]);
    expect(runningAt(roles, 31)).toEqual([]);
  });
});

describe("the stone plan", () => {
  test("a stone sits in its seat, larger for a larger group, the same every visit", () => {
    const small = planStone("backend", 3, 0);
    const big = planStone("frontend", 20, 1);
    expect([small.x, small.y]).toEqual(SEATS[0]);
    expect(big.r).toBeGreaterThan(small.r);
    expect(planStone("backend", 3, 0)).toEqual(small);
    expect(small.d.startsWith("M")).toBe(true);
    expect(small.d.endsWith("Z")).toBe(true);
    expect(small.d.split("L")).toHaveLength(7);
    // Seats wrap round when there are more groups than seats.
    expect(planStone("x", 1, SEATS.length).x).toBe(SEATS[0]?.[0]);
  });

  test("names the side a turn looks from", () => {
    expect(facing(0)).toBe("from the veranda");
    expect(facing(90)).toBe("from the east side");
    expect(facing(-90)).toBe("from the west side");
    expect(facing(180)).toBe("from the far wall");
    expect(facing(405)).toBe("from the east side");
  });
});
