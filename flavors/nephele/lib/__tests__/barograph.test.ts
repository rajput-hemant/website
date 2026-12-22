import {
  CHART_W,
  heldAt,
  monthName,
  monthOf,
  recordOf,
  tracePath,
  turnFor,
  xOf,
} from "@/flavors/nephele/lib/barograph";
import { expect, test } from "vitest";

const roles = [
  { id: "old", startDate: "2023-01-01", endDate: "2023-12-01" },
  { id: "side", startDate: "2023-06-01", endDate: "2024-01-01" },
  { id: "now", startDate: "2024-03-01" },
];

test("counts months from ISO dates and names them", () => {
  expect(monthOf("2024-03-01") - monthOf("2023-01-15")).toBe(14);
  expect(monthName(monthOf("2024-03-01"))).toBe("March 2024");
  expect(monthOf("nonsense")).toBe(0);
});

test("records how many roles were held each month, to today", () => {
  const r = recordOf(roles, new Date(Date.UTC(2024, 5, 10)));
  expect(r.months).toBe(17);
  expect(r.held[0]).toBe(1);
  expect(r.held[6]).toBe(2);
  expect(r.held[13]).toBe(0);
  expect(r.held[17]).toBe(1);
  expect(heldAt(r.spans, 6).map((s) => s.id)).toEqual(["old", "side"]);
});

test("keeps an empty record to a single month", () => {
  const r = recordOf([], new Date(Date.UTC(2024, 0, 1)));
  expect(r.months).toBe(1);
  expect(r.spans).toEqual([]);
});

test("draws a stepped trace and turns the drum toward later months", () => {
  const r = recordOf(roles, new Date(Date.UTC(2024, 5, 10)));
  const d = tracePath(r);
  expect(d.startsWith("M")).toBe(true);
  expect(d.match(/V/g)?.length).toBe(r.held.length - 1);
  expect(xOf(0, 10)).toBeCloseTo(CHART_W * 0.03);
  expect(turnFor(10, 10)).toBeLessThan(turnFor(0, 10));
});
