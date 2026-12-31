import {
  caseBays,
  dragTurn,
  faceAt,
  faceDepth,
  faceStep,
  markerAt,
  markerPlan,
  monthName,
  monthOf,
  openAt,
  riffle,
  settleFilled,
  settleTurn,
  travelAt,
  turnTo,
  yearCard,
  yearStep,
} from "@/flavors/enfilade/lib/objects";
import { describe, expect, test } from "vitest";

describe("the revolving case", () => {
  test("faces share the turn evenly and stand at the polygon's apothem", () => {
    expect(faceStep(5)).toBe(72);
    expect(faceStep(0)).toBe(360);
    expect(faceDepth(1)).toBe(0);
    expect(faceDepth(2)).toBeGreaterThan(0);
    expect(faceDepth(2)).toBeLessThan(0.1);
    expect(faceDepth(4)).toBeCloseTo(0.5);
    expect(faceDepth(6)).toBeCloseTo(Math.sqrt(3) / 2);
  });

  test("the face in front follows the turn, either way round", () => {
    expect(faceAt(0, 5)).toBe(0);
    expect(faceAt(-72, 5)).toBe(1);
    expect(faceAt(72, 5)).toBe(4);
    expect(faceAt(-72 * 6, 5)).toBe(1);
    expect(faceAt(-100, 5)).toBe(1);
    expect(faceAt(-123, 1)).toBe(0);
  });

  test("turning to a face takes the short way round from where the case stands", () => {
    expect(turnTo(0, 1, 5)).toBe(-72);
    expect(turnTo(0, 4, 5)).toBe(72);
    expect(faceAt(turnTo(-72 * 7, 0, 5), 5)).toBe(0);
    expect(Math.abs(turnTo(-72 * 7, 0, 5) - -72 * 7)).toBeLessThanOrEqual(144);
    expect(turnTo(-72, 1, 5)).toBe(-72);
    expect(turnTo(50, 0, 1)).toBe(0);
  });

  test("a drag of one face width turns one face, and a release settles on the nearest", () => {
    expect(dragTurn(0, 300, 300, 5)).toBe(72);
    expect(dragTurn(0, -150, 300, 4)).toBe(-45);
    expect(dragTurn(10, 50, 0, 5)).toBe(10);
    expect(settleTurn(-40, 5)).toBe(-72);
    expect(settleTurn(-30, 5)).toBeCloseTo(0);
    expect(settleTurn(99, 1)).toBe(0);
  });
});

describe("the docent's marker", () => {
  const roles = [
    {
      id: "a",
      company: "A",
      title: "One",
      from: monthOf("2024-06-01"),
      to: monthOf("2025-09-01"),
    },
    {
      id: "b",
      company: "B",
      title: "Two",
      from: monthOf("2024-09-01"),
      to: monthOf("2025-07-01"),
    },
    {
      id: "c",
      company: "C",
      title: "Three",
      from: monthOf("2026-01-01"),
      to: monthOf("2026-12-01"),
    },
  ];

  test("the plan runs from the first start to today, an open role to today", () => {
    const plan = markerPlan(
      [
        {
          id: "x",
          company: "X",
          title: "T",
          startDate: "2024-06-01",
          endDate: "2025-01-01",
        },
        { id: "y", company: "Y", title: "U", startDate: "2025-03-01" },
      ],
      new Date(2026, 4, 10)
    );
    expect(plan.start).toBe(monthOf("2024-06-01"));
    expect(plan.end).toBe(monthOf("2026-05-01"));
    expect(plan.roles[1]?.to).toBe(plan.end);
    expect(markerPlan([], new Date(2026, 0, 1)).start).toBe(
      monthOf("2026-01-01")
    );
  });

  test("months read as numbers and names", () => {
    expect(monthOf("2025-06-01")).toBe(2025 * 12 + 5);
    expect(monthName(monthOf("2025-06-01"))).toBe("June 2025");
    expect(monthName(monthOf("2026-01-15"))).toBe("January 2026");
  });

  test("the marker stands mid-month on the same axis as the bars", () => {
    const span = { start: 100, end: 109 };
    expect(markerAt(span, 100)).toBeCloseTo(0.05);
    expect(markerAt(span, 109)).toBeCloseTo(0.95);
    expect(markerAt(span, 200)).toBe(1);
    expect(markerAt({ start: 5, end: 5 }, 5)).toBeCloseTo(0.5);
  });

  test("it finds the roles open that month, newest first, with the month each had reached", () => {
    const m = monthOf("2025-03-01");
    const open = openAt(roles, m);
    expect(open.map((o) => o.role.id)).toEqual(["b", "a"]);
    expect(open[0]?.month).toBe(7);
    expect(open[0]?.of).toBe(11);
    expect(openAt(roles, monthOf("2025-12-01"))).toEqual([]);
    expect(openAt(roles, monthOf("2025-09-01")).map((o) => o.role.id)).toEqual([
      "a",
    ]);
  });

  test("a press reads along the range's travel, the thumb's half in from each end", () => {
    expect(travelAt(110, 100, 220, 10)).toBe(0);
    expect(travelAt(210, 100, 220, 10)).toBeCloseTo(0.5);
    expect(travelAt(400, 100, 220, 10)).toBe(1);
    expect(travelAt(50, 100, 220, 10)).toBe(0);
    expect(travelAt(120, 100, 10, 10)).toBe(0);
  });

  test("Page Up and Page Down step a year and stay on the wall", () => {
    const span = { start: 100, end: 130 };
    expect(yearStep(span, 110, 1)).toBe(122);
    expect(yearStep(span, 125, 1)).toBe(130);
    expect(yearStep(span, 105, -1)).toBe(100);
  });
});

describe("the registrar's card index", () => {
  test("a leftward riffle goes on through the cards, a card a pitch, kept in the drawer", () => {
    expect(riffle(0, -80, 40, 9)).toBe(2);
    expect(riffle(4, 50, 40, 9)).toBe(3);
    expect(riffle(1, 900, 40, 9)).toBe(0);
    expect(riffle(7, -900, 40, 9)).toBe(8);
    expect(riffle(3, -10, 40, 9)).toBe(3);
    expect(riffle(0, -80, 40, 0)).toBe(0);
  });

  test("Page Down and Page Up go by the year's guide cards", () => {
    const years = [2026, 2026, 2026, 2025, 2024, 2024, 2023, 2022, 2020];
    expect(yearCard(years, 0, 1)).toBe(3);
    expect(yearCard(years, 3, 1)).toBe(4);
    expect(yearCard(years, 8, 1)).toBe(8);
    expect(yearCard(years, 5, -1)).toBe(4);
    expect(yearCard(years, 4, -1)).toBe(3);
    expect(yearCard(years, 3, -1)).toBe(0);
    expect(yearCard(years, 2, -1)).toBe(0);
    expect(yearCard(years, 0, -1)).toBe(0);
    expect(yearCard([], 0, 1)).toBe(0);
  });
});

describe("the case's bays", () => {
  test("never fewer than eight, so the faces beside the front stand at 45 degrees", () => {
    expect(caseBays(0)).toBe(0);
    expect(caseBays(1)).toBe(1);
    expect(caseBays(5)).toBe(8);
    expect(caseBays(11)).toBe(11);
    expect(faceStep(caseBays(5))).toBe(45);
  });

  test("a turn let go over an empty bay goes on to the nearest face", () => {
    // Five faces in eight bays: bays 5, 6 and 7 stand empty at the back.
    expect(settleFilled(-45 * 2, 5, 8)).toBe(-90);
    expect(faceAt(settleFilled(-45 * 5, 5, 8), 8)).toBe(4);
    expect(faceAt(settleFilled(45, 5, 8), 8)).toBe(0);
    expect(faceAt(settleFilled(-45 * 6.4, 5, 8), 8)).toBe(0);
  });

  test("a pull past the first or last face carries on round the back", () => {
    // From case 1 a pull the positive way (to the right) brings case 5 round.
    expect(faceAt(settleFilled(30, 5, 8, 0), 8)).toBe(4);
    expect(settleFilled(30, 5, 8, 0)).toBe(180);
    expect(faceAt(settleFilled(50, 5, 8, 0), 8)).toBe(4);
    // From case 5 a pull the other way brings case 1 round, past the back.
    expect(settleFilled(-180 - 30, 5, 8, -180)).toBe(-360);
    expect(faceAt(settleFilled(-180 - 30, 5, 8, -180), 8)).toBe(0);
  });

  test("a pull past a third of a face goes on a bay; a lighter one stays", () => {
    expect(settleFilled(-16, 5, 8, 0)).toBe(-45);
    expect(settleFilled(-10, 5, 8, 0)).toBe(0);
    expect(settleFilled(-90 + 10, 5, 8, -90)).toBe(-90);
    expect(settleFilled(-90 - 60, 5, 8, -90)).toBe(-135);
  });

  test("the case never rests on an empty bay", () => {
    for (let from = 0; from < 5; from++) {
      for (let d = -400; d <= 400; d += 7) {
        const base = -45 * from;
        expect(faceAt(settleFilled(base + d, 5, 8, base), 8)).toBeLessThan(5);
      }
    }
  });
});
