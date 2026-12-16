import {
  catalogueNumber,
  collections,
  exhibits,
  FORMS,
  hangPlan,
  medium,
  practiceSince,
  roman,
  sideOf,
  spanLabel,
  yearSpan,
} from "@/flavors/enfilade/lib/gallery";
import { describe, expect, it } from "vitest";

import { experience } from "@/content/fallback/experience";
import { projects } from "@/content/fallback/projects";

describe("enfilade gallery model", () => {
  it("hangs every project once, numbered in catalogue order", () => {
    const all = exhibits(projects);
    expect(all).toHaveLength(projects.length);
    expect(all.map((e) => e.n)).toEqual(projects.map((_, i) => i + 1));
    for (const e of all) {
      expect(FORMS).toContain(e.form);
      expect(e.material).toBe(collections[e.project.status].material);
      expect(e.side).toBe(sideOf(e.n));
      expect(e.height).toBeGreaterThanOrEqual(4);
      expect(e.height).toBeLessThanOrEqual(9);
    }
  });

  it("alternates the walls, odd works on the left", () => {
    expect(sideOf(1)).toBe(-1);
    expect(sideOf(2)).toBe(1);
    expect(sideOf(3)).toBe(-1);
  });

  it("sets catalogue numbers and gallery numerals", () => {
    expect(catalogueNumber(3)).toBe("No. 03");
    expect(catalogueNumber(12)).toBe("No. 12");
    expect([1, 2, 4, 9, 14, 39].map(roman)).toEqual([
      "I",
      "II",
      "IV",
      "IX",
      "XIV",
      "XXXIX",
    ]);
    expect(roman(0)).toBe("");
  });

  it("writes a medium line as wall text does", () => {
    expect(medium([])).toBe("Mixed media");
    expect(medium(["Rust"])).toBe("Rust");
    expect(medium(["Go", "Rust", "Bun"])).toBe("Go, Rust and Bun");
  });

  it("labels the span of the show", () => {
    expect(spanLabel(null)).toBe("Undated");
    expect(spanLabel({ first: 2023, last: 2023 })).toBe("2023");
    expect(spanLabel({ first: 2022, last: 2025 })).toBe("2022 to 2025");
    const span = yearSpan(projects);
    if (span) expect(span.first).toBeLessThanOrEqual(span.last);
  });

  it("finds the first year of practice", () => {
    expect(practiceSince([])).toBeNull();
    const since = practiceSince(experience);
    expect(since).not.toBeNull();
  });

  it("lays the chronology on one axis, newest first", () => {
    const today = new Date(2026, 5, 15);
    const plan = hangPlan(experience, today);
    expect(plan.rows).toHaveLength(experience.length);
    for (const row of plan.rows) {
      expect(row.from).toBeGreaterThanOrEqual(0);
      expect(row.to).toBeLessThanOrEqual(1);
      expect(row.to).toBeGreaterThan(row.from);
      expect(row.current).toBe(row.role.endDate === undefined);
    }
    for (let i = 1; i < plan.rows.length; i++) {
      const prev = plan.rows[i - 1];
      const row = plan.rows[i];
      if (prev && row) {
        expect(prev.role.startDate >= row.role.startDate).toBe(true);
      }
    }
    for (const tick of plan.years) {
      expect(tick.at).toBeGreaterThanOrEqual(0);
      expect(tick.at).toBeLessThanOrEqual(1);
    }
  });
});
