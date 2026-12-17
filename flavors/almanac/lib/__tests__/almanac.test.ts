import { describe, expect, test } from "vitest";

import { experience } from "@/content/fallback";

import {
  ephemeris,
  roman,
  safeMonth,
  safeMonthYear,
  spell,
  stateOf,
  transit,
  visibility,
} from "../almanac";

const base = experience[0];

describe("the almanac's tables", () => {
  test("words for every status, unknown included", () => {
    expect(stateOf("active").word).toBe("Rising");
    expect(stateOf("something else").word).toBe("Uncharted");
    expect(stateOf(undefined).word).toBe("Uncharted");
  });

  test("roman numerals and counts", () => {
    expect(roman(1)).toBe("I");
    expect(roman(14)).toBe("XIV");
    expect(roman(0)).toBe("\u2013");
    expect(roman(NaN)).toBe("\u2013");
    expect(spell(3)).toBe("three");
    expect(spell(31)).toBe("31");
  });

  test("dates that cannot be read do not throw", () => {
    expect(safeMonth("not a date")).toBeNull();
    expect(safeMonth(undefined)).toBeNull();
    expect(safeMonthYear("")).toBe("");
    expect(typeof safeMonthYear("garbage")).toBe("string");
  });

  test("the ephemeris tolerates zero and unreadable durations", () => {
    if (!base) throw new Error("fallback experience is empty");
    const today = new Date(Date.UTC(2026, 5, 15));
    const rows = ephemeris(
      [
        { ...base, id: "same-month", startDate: "2024-03", endDate: "2024-03" },
        { ...base, id: "reversed", startDate: "2025-01", endDate: "2024-01" },
        { ...base, id: "bad", startDate: "someday", endDate: undefined },
        { ...base, id: "now", startDate: "2026-01", endDate: undefined },
      ],
      today
    );
    expect(rows[0]?.role.id).toBe("now");
    expect(rows.at(-1)?.role.id).toBe("bad");
    const byId = new Map(rows.map((r) => [r.role.id, r]));
    expect(byId.get("same-month")?.months).toBe(1);
    expect(byId.get("reversed")?.months).toBe(0);
    expect(byId.get("bad")?.months).toBe(0);
    expect(transit(0)).toBe("under a month");
    expect(transit(14)).toBe("1 yr 2 mo");
    const chart = visibility(rows, today);
    expect(chart?.rows.map((r) => r.id)).not.toContain("bad");
    for (const r of chart?.rows ?? []) {
      expect(r.start).toBeGreaterThanOrEqual(0);
      expect(r.end).toBeLessThanOrEqual(1);
      expect(r.end).toBeGreaterThan(r.start);
    }
    expect(visibility([], today)).toBeNull();
  });

  test("several undated roles sort last, in a stable order", () => {
    if (!base) throw new Error("fallback experience is empty");
    const today = new Date(Date.UTC(2026, 5, 15));
    const rows = ephemeris(
      [
        { ...base, id: "u1", startDate: "someday" },
        { ...base, id: "old", startDate: "2020-01", endDate: "2021-01" },
        { ...base, id: "u2", startDate: "" },
        { ...base, id: "new", startDate: "2025-01", endDate: undefined },
      ],
      today
    );
    expect(rows.map((r) => r.role.id)).toEqual(["new", "old", "u1", "u2"]);
  });
});
