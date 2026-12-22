import { describe, expect, it } from "vitest";

import { spans } from "../span";

describe("spans", () => {
  const now = 2026 * 12 + 5; // June 2026

  it("lays roles on one axis from the first month to now", () => {
    const { rows, years } = spans(
      [
        { start: 2024 * 12, end: null },
        { start: 2022 * 12 + 5, end: 2024 * 12 },
      ],
      now
    );
    expect(rows[1]?.from).toBe(0);
    expect(rows[0]?.to).toBe(1);
    expect(rows[0]?.months).toBe(30);
    expect(rows[1]?.to).toBeCloseTo(rows[0]?.from ?? -1);
    expect(years.map((y) => y.year)).toEqual([2023, 2024, 2025, 2026]);
  });

  it("clamps an end past now, an end before its start, and an empty list", () => {
    const { rows } = spans([{ start: now - 3, end: now + 40 }], now);
    expect(rows[0]?.to).toBe(1);
    const back = spans([{ start: now - 3, end: now - 9 }], now);
    expect(back.rows[0]?.months).toBe(1);
    const none = spans([], now);
    expect(none.rows).toEqual([]);
    expect(none.first).toBe(now);
  });
});
