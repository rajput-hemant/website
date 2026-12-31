import { afterEach, describe, expect, test } from "vitest";

import {
  carriedDate,
  carriedNote,
  carryDate,
  clearDate,
  figureFor,
  instantOf,
  nearestIndex,
  yearOf,
  type AlmanacDate,
} from "../almanac-date";

describe("one almanac, one date", () => {
  afterEach(() => clearDate());

  test("a date set on one instrument is carried to the others, not back to itself", () => {
    expect(carriedDate("sextant")).toBeNull();
    carryDate(2023.5, "sundial", "2023");
    expect(carriedDate("sundial")).toBeNull();
    expect(carriedDate("sextant")).toEqual({
      year: 2023.5,
      from: "sundial",
      label: "2023",
    });
    expect(carriedNote({ year: 2023.5, from: "sundial", label: "2023" })).toBe(
      "Opened on 2023, the date set on the sundial."
    );
  });

  test("the note says what the instrument opened on against the date carried", () => {
    const date: AlmanacDate = {
      year: 2021.2,
      from: "sextant",
      label: "Mar 2021",
    };
    expect(carriedNote(date, "Mar 2021")).toBe(
      "Opened on Mar 2021, the date set on the sextant."
    );
    expect(carriedNote(date, "2021")).toBe(
      "Opened on 2021, for Mar 2021, the date set on the sextant."
    );
    expect(carriedNote(date, "2022")).toBe(
      "Opened on 2022, the nearest it reads to Mar 2021, the date set on the sextant."
    );
  });

  test("the latest setting wins and a non-number is ignored", () => {
    carryDate(2021.2, "sextant", "Mar 2021");
    carryDate(Number.NaN, "moon dial", "never");
    expect(carriedDate("sundial")?.from).toBe("sextant");
    carryDate(2026.9, "moon dial", "Thu 24 Dec 2026");
    expect(carriedDate("sundial")?.label).toBe("Thu 24 Dec 2026");
  });

  test("the nearest value, and decimal years both ways", () => {
    expect(nearestIndex([2019.5, 2021.5, 2024.5], 2021.9)).toBe(1);
    expect(nearestIndex([], 2021)).toBe(-1);
    const ms = Date.UTC(2024, 6, 2);
    expect(instantOf(yearOf(ms))).toBeCloseTo(ms, -1);
    expect(yearOf(Date.UTC(2023, 0, 1))).toBe(2023);
    expect(Math.floor(yearOf(Date.UTC(2023, 11, 31, 23)))).toBe(2023);
  });

  test("a year turns the dome to the figure dated nearest it, and none when undated", () => {
    const figures = [
      { slug: "a", year: 2021 },
      { slug: "b", year: null },
      { slug: "c", year: 2023 },
      { slug: "d", year: 2023 },
    ];
    expect(figureFor(figures, 2021.4)?.slug).toBe("a");
    expect(figureFor(figures, 2022.5)?.slug).toBe("d");
    expect(figureFor(figures, 2030)?.slug).toBe("d");
    expect(figureFor([{ slug: "b", year: null }], 2021)).toBeNull();
    // The dome follows a date and never sets one, so it carries nothing back.
    carryDate(2021.5, "sundial", "2021");
    expect(carriedDate("dome")?.from).toBe("sundial");
  });
});
