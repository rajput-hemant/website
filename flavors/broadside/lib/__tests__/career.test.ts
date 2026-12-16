import {
  careerLine,
  careerRange,
  roleYears,
} from "@/flavors/broadside/lib/career";
import { describe, expect, it } from "vitest";

import type { Experience } from "@/lib/data/types";

const role = (id: string, startDate: string, endDate?: string): Experience => ({
  id,
  company: id.toUpperCase(),
  title: "Engineer",
  location: "Remote",
  remote: true,
  employmentType: "full-time",
  startDate,
  ...(endDate !== undefined && { endDate }),
  body: [],
  highlights: [],
});

const now = new Date("2026-06-15T00:00:00Z");

describe("careerLine", () => {
  it("is empty without roles", () => {
    expect(careerLine([], now)).toMatchObject({ bars: [], lanes: 0, years: 0 });
  });

  it("lays roles on one axis from the first start to the end of the last", () => {
    const line = careerLine(
      [
        role("b", "2022-01-01", "2023-12-01"),
        role("a", "2020-01-01", "2021-12-01"),
      ],
      now
    );
    const [a, b] = line.bars;
    expect(a?.id).toBe("a");
    expect(a?.left).toBe(0);
    expect(b?.id).toBe("b");
    expect((a?.left ?? 0) + (a?.width ?? 0)).toBeCloseTo(0.5, 5);
    expect((b?.left ?? 0) + (b?.width ?? 0)).toBeCloseTo(1, 5);
    expect(line.lanes).toBe(1);
    expect(line.years).toBe(4);
  });

  it("puts overlapping roles in separate lanes and reuses a freed lane", () => {
    const line = careerLine(
      [
        role("a", "2020-01-01", "2021-06-01"),
        role("b", "2021-01-01", "2022-06-01"),
        role("c", "2022-01-01", "2023-06-01"),
      ],
      now
    );
    expect(line.bars.map((bar) => [bar.id, bar.lane])).toEqual([
      ["a", 0],
      ["b", 1],
      ["c", 0],
    ]);
  });

  it("runs an ongoing role to the visitor's today and marks it current", () => {
    const line = careerLine([role("a", "2025-06-01")], now);
    expect(line.bars[0]).toMatchObject({ current: true, left: 0, width: 1 });
  });

  it("ticks every January on the axis", () => {
    const line = careerLine([role("a", "2020-07-01", "2023-03-01")], now);
    expect(line.ticks.map((tick) => tick.year)).toEqual([2021, 2022, 2023]);
    for (const tick of line.ticks) {
      expect(tick.at).toBeGreaterThan(0);
      expect(tick.at).toBeLessThan(1);
    }
  });
});

describe("careerRange", () => {
  it("names the span, or one year", () => {
    expect(careerRange(careerLine([role("a", "2019-02-01")], now), now)).toBe(
      "2019 to 2026"
    );
    expect(careerRange(careerLine([role("a", "2026-02-01")], now), now)).toBe(
      "2026"
    );
    expect(careerRange(careerLine([], now), now)).toBe("");
  });
});

describe("roleYears", () => {
  it("names the years a role spans", () => {
    expect(roleYears(role("a", "2021-03-01"))).toBe("2021 to now");
    expect(roleYears(role("a", "2021-03-01", "2023-01-01"))).toBe(
      "2021 to 2023"
    );
    expect(roleYears(role("a", "2022-03-01", "2022-09-01"))).toBe("2022");
  });
});
