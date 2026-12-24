import { describe, expect, it } from "vitest";

import type { Update } from "@/lib/data/types";

import {
  bandAt,
  monthLabel,
  nearestLine,
  spectroscope,
  stepLine,
} from "../spectroscope";

const entry = (id: string, date: string): Update => ({
  id,
  date,
  text: `Entry ${id}`,
  category: "work",
});

const m = (year: number, month: number) => year * 12 + month - 1;

// Newest first, as the changelog comes.
const log = [
  entry("c", "2024-09-01"),
  entry("b", "2024-09-20"),
  entry("a", "2022-01-01"),
];
const now = {
  items: [{ text: "One" }, { text: "Two" }, { text: "Three" }],
  updatedAt: "2026-01-15",
};

describe("spectroscope", () => {
  const scope = spectroscope(log, now);

  it("spans the first entry to the update, oldest line first, the present last", () => {
    expect(scope.from).toBe(m(2022, 1));
    expect(scope.to).toBe(m(2026, 1));
    expect(scope.lines.map((l) => l.id)).toEqual(["a", "c", "b", "now"]);
  });

  it("sets a line by its date alone, violet first and red today", () => {
    const [first, , , present] = scope.lines;
    expect(first?.at).toBeCloseTo(0.04);
    expect(present?.at).toBeCloseTo(0.96);
    expect(first?.nm).toBeLessThan(present?.nm ?? 0);
    expect(scope.lines[1]?.at).toBe(scope.lines[2]?.at);
  });

  it("leaves the present out when nothing is in focus", () => {
    const quiet = spectroscope(log, { items: [], updatedAt: "2026-01-15" });
    expect(quiet.lines.some((l) => l.kind === "now")).toBe(false);
  });

  it("puts a lone month at the red end", () => {
    expect(bandAt(5, 5, 5)).toBeCloseTo(0.96);
  });
});

describe("reading the band", () => {
  const scope = spectroscope(log, now);

  it("finds the nearest line, the later one on a tie", () => {
    expect(scope.lines[nearestLine(scope, m(2022, 3))]?.id).toBe("a");
    expect(scope.lines[nearestLine(scope, m(2025, 12))]?.id).toBe("now");
    expect(scope.lines[nearestLine(scope, m(2024, 9))]?.id).toBe("b");
  });

  it("steps from line to line and stays put at the ends", () => {
    expect(stepLine(scope, m(2022, 1), 1)).toBe(m(2024, 9));
    expect(stepLine(scope, m(2024, 9), 1)).toBe(m(2026, 1));
    expect(stepLine(scope, m(2026, 1), 1)).toBe(m(2026, 1));
    expect(stepLine(scope, m(2023, 6), -1)).toBe(m(2022, 1));
    expect(stepLine(scope, m(2022, 1), -1)).toBe(m(2022, 1));
  });

  it("names a month", () => {
    expect(monthLabel(m(2024, 9))).toBe("Sep 2024");
  });
});
