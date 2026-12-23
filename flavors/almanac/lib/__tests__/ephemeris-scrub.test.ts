import { describe, expect, test } from "vitest";

import { experience } from "@/content/fallback";

import { ephemeris, monthLabel, upAt } from "../almanac";

const base = experience[0];

describe("the transit needle", () => {
  test("months read as a short month and year", () => {
    expect(monthLabel(2024 * 12)).toBe("Jan 2024");
    expect(monthLabel(2025 * 12 + 11)).toBe("Dec 2025");
  });

  test("a role is up from its rising through its setting, and to today while it runs", () => {
    if (!base) throw new Error("fallback experience is empty");
    const today = new Date(2026, 5, 15);
    const rows = ephemeris(
      [
        { ...base, id: "old", startDate: "2023-03", endDate: "2024-02" },
        { ...base, id: "now", startDate: "2025-06", endDate: undefined },
        { ...base, id: "undated", startDate: "someday" },
      ],
      today
    );
    const ids = (m: number) => upAt(rows, m, today).map((r) => r.role.id);
    expect(ids(2023 * 12 + 1)).toEqual([]);
    expect(ids(2023 * 12 + 2)).toEqual(["old"]);
    expect(ids(2024 * 12 + 1)).toEqual(["old"]);
    expect(ids(2024 * 12 + 2)).toEqual([]);
    expect(ids(2026 * 12 + 5)).toEqual(["now"]);
    expect(ids(2026 * 12 + 6)).toEqual([]);
  });
});
