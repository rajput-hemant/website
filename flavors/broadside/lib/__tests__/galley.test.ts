import { firstLine, tallyYears } from "@/flavors/broadside/lib/galley";
import { describe, expect, it } from "vitest";

import type { Update } from "@/lib/data/types";

const e = (id: string, date: string, category: Update["category"]): Update => ({
  id,
  date,
  text: id,
  category,
});

describe("the galley's tally", () => {
  const log = [
    e("a", "2026-05-02", "site"),
    e("b", "2026-03-01", "project"),
    e("c", "2026-01-09", "project"),
    e("d", "2025-11-20", "work"),
    e("f", "2024-02-11", "learning"),
  ];

  it("counts each year's lines by kind, most first, newest year first", () => {
    const t = tallyYears(log);
    expect(t.map((y) => y.year)).toEqual(["2026", "2025", "2024"]);
    expect(t[0]?.count).toBe(3);
    expect(t[0]?.kinds).toEqual([
      { category: "project", n: 2 },
      { category: "site", n: 1 },
    ]);
    expect(t[0]?.first.id).toBe("c");
  });

  it("ends on the first line ever set, and is empty for an empty log", () => {
    expect(firstLine(log)?.id).toBe("f");
    expect(firstLine([])).toBeUndefined();
    expect(tallyYears([])).toEqual([]);
  });
});
