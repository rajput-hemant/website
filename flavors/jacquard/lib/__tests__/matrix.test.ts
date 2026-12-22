import {
  crossingText,
  endTotals,
  hiddenEdges,
  sortRows,
  type MatrixRow,
} from "@/flavors/jacquard/lib/matrix";
import { describe, expect, it } from "vitest";

const rows: MatrixRow[] = [
  { slug: "c", name: "charlie", order: 2, ends: [0, 1, 2] },
  { slug: "a", name: "Alpha", order: 0, ends: [1] },
  { slug: "b", name: "bravo", order: 1, ends: [] },
  { slug: "d", name: "Delta", order: 3, ends: [2] },
];
const slugs = (list: MatrixRow[]) => list.map((row) => row.slug).join("");

describe("sortRows", () => {
  it("keeps the book's accession order by default", () => {
    expect(slugs(sortRows(rows, { by: "accession" }))).toBe("abcd");
  });

  it("puts the fullest stack first, ties in accession order", () => {
    expect(slugs(sortRows(rows, { by: "ends" }))).toBe("cadb");
  });

  it("sorts by name without regard to case", () => {
    expect(slugs(sortRows(rows, { by: "name" }))).toBe("abcd");
  });

  it("brings the projects using an end to the top", () => {
    expect(slugs(sortRows(rows, { by: "end", end: 2 }))).toBe("cdab");
  });

  it("does not reorder its input", () => {
    sortRows(rows, { by: "name" });
    expect(slugs(rows)).toBe("cabd");
  });
});

describe("endTotals", () => {
  it("counts the projects raising each end", () => {
    expect(endTotals(rows, 3)).toEqual([1, 2, 2]);
  });
});

describe("hiddenEdges", () => {
  it("names the edges that still hide columns", () => {
    expect(hiddenEdges(0, 880, 880)).toBe("none");
    expect(hiddenEdges(0, 880, 1000)).toBe("end");
    expect(hiddenEdges(120, 880, 1000)).toBe("start");
    expect(hiddenEdges(60, 880, 1000)).toBe("both");
  });
});

describe("crossingText", () => {
  it("names one interlacement", () => {
    expect(crossingText("Lipi", "Supabase", "Data and state")).toBe(
      "Lipi over Supabase: one data and state end raised in its pick."
    );
  });
});
