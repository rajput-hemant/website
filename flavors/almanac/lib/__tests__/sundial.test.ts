import { describe, expect, test } from "vitest";

import { spell } from "../almanac";
import {
  DIAL_HOURS,
  dialYears,
  entriesText,
  hourAt,
  lineAngle,
  shadowLength,
  sunAltitude,
  type DialEntry,
} from "../sundial";

const entry = (id: string, date: string): DialEntry => ({
  id,
  date,
  text: id,
  category: "work",
});

describe("the dial of the log", () => {
  test("hour lines follow the horizontal dial's formula", () => {
    expect(lineAngle(0, 40)).toBe(0);
    // tan(angle) = sin(lat) tan(h): 3h at 40 N is about 32.7 degrees.
    expect(lineAngle(3, 40)).toBeCloseTo(32.73, 1);
    expect(lineAngle(-3, 40)).toBeCloseTo(-32.73, 1);
    expect(lineAngle(6, 40)).toBeCloseTo(90, 5);
    // At the pole the lines are the hour angles themselves.
    expect(lineAngle(2, 90)).toBeCloseTo(30, 5);
  });

  test("the shadow is shortest at noon and long towards evening", () => {
    expect(sunAltitude(0, 40)).toBeCloseTo(50, 5);
    const noon = shadowLength(0, 40, 210, 40);
    expect(noon).toBeCloseTo(40 / Math.tan((50 * Math.PI) / 180), 5);
    expect(shadowLength(4, 40, 210, 40)).toBeGreaterThan(noon);
    // A sun on the horizon throws the longest shadow the dial allows.
    expect(shadowLength(6, 40, 210, 40)).toBe(210);
  });

  test("every year from the first entry to the last gets a line", () => {
    const years = dialYears([
      entry("a", "2026-09-25"),
      entry("b", "2026-01-01"),
      entry("c", "2024-06-01"),
      entry("d", "2020-08-01"),
    ]);
    expect(years.map((y) => y.year)).toEqual([
      2020, 2021, 2022, 2023, 2024, 2025, 2026,
    ]);
    expect(years[0]?.hour).toBe(-DIAL_HOURS);
    expect(years.at(-1)?.hour).toBe(DIAL_HOURS);
    // Morning lines stand west (left) of noon, evening ones east.
    expect(years[0]?.angle).toBeLessThan(0);
    expect(years.at(-1)?.angle).toBeGreaterThan(0);
    expect(years[1]?.entries).toEqual([]);
    // Each year's entries read newest first, as the log does.
    expect(years.at(-1)?.entries.map((e) => e.id)).toEqual(["a", "b"]);
  });

  test("one year stands at noon, an empty log has no lines", () => {
    expect(dialYears([entry("a", "2026-01-01")])[0]?.hour).toBe(0);
    expect(dialYears([])).toEqual([]);
    expect(dialYears([entry("x", "undated")])).toEqual([]);
  });

  test("the hour between two settings is interpolated and clamped", () => {
    const years = dialYears([
      entry("a", "2020-01-01"),
      entry("b", "2022-01-01"),
    ]);
    expect(hourAt(years, 0.5)).toBeCloseTo(-2.5, 5);
    expect(hourAt(years, 9)).toBe(DIAL_HOURS);
    expect(hourAt([], 1)).toBe(0);
  });

  test("the readout counts entries in words", () => {
    expect(entriesText(0, spell)).toBe("no entry");
    expect(entriesText(1, spell)).toBe("one entry");
    expect(entriesText(3, spell)).toBe("three entries");
  });
});
