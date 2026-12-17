import { trace } from "@/flavors/calibre/lib/trace";
import { describe, expect, it } from "vitest";

describe("timegrapher trace", () => {
  const entries = [
    { id: "a", date: "2024-01-01", category: "work" },
    { id: "b", date: "2025-01-01", category: "site" },
    { id: "c", date: "2026-01-01", category: "work" },
  ];

  it("keeps only the lines that carry a mark, in the given order", () => {
    expect(trace(entries, ["project", "work", "site"]).lines).toEqual([
      "work",
      "site",
    ]);
  });

  it("lays marks oldest left to newest right on their category's line", () => {
    const { marks } = trace(entries, ["work", "site"]);
    expect(marks.map((m) => [m.id, m.line])).toEqual([
      ["a", 0],
      ["b", 1],
      ["c", 0],
    ]);
    expect(marks[0]?.x).toBe(0);
    expect(marks[2]?.x).toBe(1);
    expect(marks[1]?.x).toBeCloseTo(366 / 731, 5);
  });

  it("marks each new year after the first", () => {
    expect(trace(entries, ["work", "site"]).years.map((y) => y.year)).toEqual([
      "2025",
      "2026",
    ]);
  });

  it("centres a single entry and draws nothing for none", () => {
    const one = [{ id: "a", date: "2024-01-01", category: "work" }];
    expect(trace(one, ["work"]).marks[0]?.x).toBe(0.5);
    expect(trace([], ["work"]).marks).toEqual([]);
  });
});
