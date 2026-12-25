import { describe, expect, it } from "vitest";

import { experience, skills } from "@/content/fallback";
import { monthIndex } from "@/lib/format";

import {
  crossing,
  monthAt,
  monthWords,
  plumbWords,
  shareOf,
  throughWords,
  type PlumbRole,
} from "../plumb";
import { spans } from "../span";
import {
  faceTurn,
  facingFin,
  finKey,
  finPath,
  pickFin,
  stabile,
} from "../stabile";

describe("the stabile", () => {
  it("gives a fin seen edge on a fingertip of room where no fin is hit", () => {
    const wide = { left: 100, right: 220, top: 0, bottom: 100 };
    const sliver = { left: 200, right: 208, top: 10, bottom: 90 };
    // A tap 14 px off the sliver, on nothing: the sliver takes it.
    expect(pickFin([wide, sliver], 190, 50, 44, null)).toBe(1);
    // The same tap squarely on the wide fin: the fin under the finger.
    expect(pickFin([wide, sliver], 190, 50, 44, 0)).toBe(0);
    // Well inside the wide fin, clear of the sliver's band: the fin hit.
    expect(pickFin([wide, sliver], 130, 50, 44, 0)).toBe(0);
    // A mouse is precise: a 16 px band only.
    expect(pickFin([wide, sliver], 190, 50, 16, 0)).toBe(0);
    // Beside both, nothing hit: the nearest fin whose band holds it.
    expect(pickFin([sliver], 221, 50, 44, null)).toBe(0);
    expect(pickFin([sliver], 240, 50, 44, null)).toBeNull();
    // Above or below a fin by more than a few px is not a press on it.
    expect(pickFin([sliver], 204, 0, 44, null)).toBeNull();
  });

  it("stands one fin for each group, set evenly round the spine, top to foot", () => {
    const fins = stabile(skills);
    expect(fins.map((f) => f.id)).toEqual(skills.map((g) => g.id));
    fins.forEach((fin, i) => {
      expect(fin.angle).toBeCloseTo((360 / skills.length) * i);
      expect(fin.drop).toBeCloseTo(i / (skills.length - 1));
      expect(fin.area).toBeCloseTo(1 + 0.25 * (skills[i]?.items.length ?? 0));
      expect(fin.outline.length).toBeGreaterThan(6);
    });
  });

  it("cuts the same fin for the same group, and a bigger one for more skills", () => {
    const [a] = stabile([{ id: "x", title: "X", items: ["a"] }]);
    const [b] = stabile([{ id: "x", title: "X", items: ["a"] }]);
    expect(a?.outline).toEqual(b?.outline);
    const [few, many] = stabile([
      { id: "few", title: "Few", items: ["a"] },
      { id: "many", title: "Many", items: ["a", "b", "c", "d", "e", "f"] },
    ]);
    expect(many?.area ?? 0).toBeGreaterThan(few?.area ?? 0);
  });

  it("holds up with no groups, one, and an empty one", () => {
    expect(stabile([])).toEqual([]);
    const [one] = stabile([{ id: "", title: "Empty", items: [] }]);
    expect(one).toMatchObject({ angle: 0, drop: 0.5, area: 1 });
    expect(finPath(one?.outline ?? [], 30)).toMatch(/^M.*Z$/);
    expect(finPath([], 30)).toBe("");
  });

  it("turns the shortest way to a fin and knows which one faces you", () => {
    expect(faceTurn(72, 0)).toBe(-72);
    expect(faceTurn(288, 0)).toBe(72);
    expect(faceTurn(0, 350)).toBe(360);
    for (let i = 0; i < 5; i++) {
      expect(facingFin(faceTurn(i * 72, -900), 5)).toBe(i);
    }
    expect(facingFin(-35, 5)).toBe(0);
    expect(facingFin(-37, 5)).toBe(1);
    expect(facingFin(10, 0)).toBe(0);
  });

  it("answers arrows, Home and End, and nothing else", () => {
    expect(finKey("ArrowRight", 0, 5)).toBe(1);
    expect(finKey("ArrowRight", 4, 5)).toBe(4);
    expect(finKey("ArrowLeft", 0, 5)).toBe(0);
    expect(finKey("Home", 3, 5)).toBe(0);
    expect(finKey("End", 0, 5)).toBe(4);
    expect(finKey("PageUp", 0, 5)).toBe(1);
    expect(finKey("PageDown", 1, 5)).toBe(0);
    expect(finKey("Enter", 0, 5)).toBeNull();
    expect(finKey("End", 0, 0)).toBeNull();
  });
});

describe("the plumb line", () => {
  const m = (y: number, month: number) => y * 12 + month - 1;
  const roles: PlumbRole[] = [
    { company: "A", start: m(2024, 6), end: m(2025, 9) },
    { company: "B", start: m(2025, 1), end: null },
    { company: "C", start: m(2025, 3), end: m(2025, 3) },
  ];
  const now = m(2026, 12);

  it("falls through the roles running that month, the end month included", () => {
    expect(crossing(roles, m(2024, 6), now)).toEqual([0]);
    expect(crossing(roles, m(2025, 3), now)).toEqual([0, 1, 2]);
    expect(crossing(roles, m(2025, 9), now)).toEqual([0, 1]);
    expect(crossing(roles, m(2025, 10), now)).toEqual([1]);
    expect(crossing(roles, m(2024, 1), now)).toEqual([]);
  });

  it("says where it hangs and what it crosses", () => {
    expect(monthWords(m(2025, 3))).toBe("Mar 2025");
    expect(plumbWords(roles, m(2025, 3), now)).toBe(
      "Mar 2025, 3 at once: A, B, C"
    );
    expect(throughWords(roles, now, now)).toBe("one role: B");
    expect(throughWords(roles, m(2024, 1), now)).toBe("between roles");
  });

  it("maps months and shares of the chronology's own axis both ways", () => {
    const first = m(2024, 6);
    expect(shareOf(first, first, now)).toBe(0);
    expect(shareOf(now, first, now)).toBe(1);
    expect(shareOf(now + 5, first, now)).toBe(1);
    expect(monthAt(0, first, now)).toBe(first);
    expect(monthAt(1, first, now)).toBe(now);
    expect(monthAt(-3, first, now)).toBe(first);
    expect(monthAt(Number.NaN, first, now)).toBe(now);
    for (let k = first; k <= now; k++) {
      expect(monthAt(shareOf(k, first, now), first, now)).toBe(k);
    }
    // One month on record: everything is that month.
    expect(monthAt(0.7, now, now)).toBe(now);
  });

  it("lines up with the pencilled bars on the real record", () => {
    const today = m(2026, 12);
    const months = experience.map((r) => ({
      start: monthIndex(r.startDate),
      end: r.endDate ? monthIndex(r.endDate) : null,
    }));
    const { rows, first } = spans(months, today);
    const plumbRoles = experience.map((r, i) => ({
      company: r.company,
      start: months[i]?.start ?? today,
      end: months[i]?.end ?? null,
    }));
    rows.forEach((row, i) => {
      // Hung at a bar's start or end, the line crosses that bar.
      const start = monthAt(row.from, first, today);
      const end = monthAt(row.to, first, today);
      expect(crossing(plumbRoles, start, today)).toContain(i);
      expect(crossing(plumbRoles, end, today)).toContain(i);
    });
  });
});
