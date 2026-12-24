import { describe, expect, it } from "vitest";

import { education, experience, projects, skills } from "@/content/fallback";
import { monthIndex } from "@/lib/format";

import {
  AHEAD,
  anchorOf,
  cardPose,
  indexCards,
  PAST,
  sectionStarts,
} from "../card-index";
import { keyStep, sideIntent } from "../side-drag";
import {
  lastMonth,
  PITH,
  ringPath,
  turnTo,
  wedgeAt,
  working,
  xylem,
  type XylemStation,
} from "../xylem";

const m = (y: number, month: number) => y * 12 + month - 1;
const station = (
  id: string,
  start: number,
  end: number | null
): XylemStation => ({ id, company: id, title: `${id} title`, start, end });

describe("the xylarium disc", () => {
  it("grows one ring a month from the first station to now, pith to bark", () => {
    const now = m(2026, 12);
    const disc = xylem(
      [station("a", m(2024, 6), m(2025, 9)), station("b", m(2025, 1), null)],
      now
    );
    expect(disc.rings).toHaveLength(now - m(2024, 6) + 1);
    expect(disc.rings[0]?.inner).toBeCloseTo(PITH);
    expect(disc.rings.at(-1)?.outer).toBeCloseTo(1);
    for (let i = 1; i < disc.rings.length; i++) {
      expect(disc.rings[i]?.inner).toBeCloseTo(disc.rings[i - 1]?.outer ?? 0);
    }
    // January rings are the year lines.
    expect(disc.rings.filter((r) => r.annual).map((r) => r.month)).toEqual([
      m(2025, 1),
      m(2026, 1),
    ]);
  });

  it("makes a ring wider the more stations worked that month", () => {
    const now = m(2025, 6);
    const disc = xylem(
      [station("a", m(2025, 1), null), station("b", m(2025, 4), m(2025, 6))],
      now
    );
    const width = (month: number) => {
      const ring = disc.rings.find((r) => r.month === month);
      return ring ? ring.outer - ring.inner : 0;
    };
    expect(disc.rings.find((r) => r.month === m(2025, 4))?.count).toBe(2);
    expect(width(m(2025, 4))).toBeCloseTo(width(m(2025, 1)) * 1.5);
    // A station ends the month before its end date: the next one is alone.
    expect(disc.rings.find((r) => r.month === m(2025, 6))?.count).toBe(1);
  });

  it("gives every station a wedge, oldest first, holding the wood it grew", () => {
    const now = m(2026, 12);
    const roles = experience.map((role) => ({
      id: role.id,
      company: role.company,
      title: role.title,
      start: monthIndex(role.startDate),
      end: role.endDate ? monthIndex(role.endDate) : null,
    }));
    const disc = xylem(roles, now);
    expect(disc.wedges).toHaveLength(experience.length);
    const starts = disc.wedges.map((w) => w.first);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
    disc.wedges.forEach((w, i) => {
      expect(w.n).toBe(i + 1);
      expect(w.angle).toBeCloseTo((360 / experience.length) * i);
      expect(w.outer).toBeGreaterThan(w.inner);
      expect(w.rings).toBe(w.last - w.first + 1);
      const role = roles.find((r) => r.id === w.id);
      expect(role).toBeDefined();
      if (role) expect(w.open).toBe(role.end === null);
    });
    // The running station grows out to the bark.
    for (const w of disc.wedges.filter((x) => x.open)) {
      expect(w.outer).toBeCloseTo(1);
    }
  });

  it("counts what grew beside a station from the months it shared", () => {
    const now = m(2025, 12);
    const disc = xylem(
      [
        station("a", m(2025, 1), null),
        station("b", m(2025, 3), m(2025, 5)),
        station("c", m(2025, 4), m(2025, 5)),
        station("d", m(2025, 8), m(2025, 9)),
      ],
      now
    );
    const by = (id: string) => disc.wedges.find((w) => w.id === id)?.beside;
    expect(by("a")).toBe(2);
    expect(by("b")).toBe(2);
    expect(by("d")).toBe(1);
  });

  it("holds up on odd data: none, one, an end before its start, a start after now", () => {
    expect(xylem([], m(2026, 1))).toMatchObject({ rings: [], wedges: [] });
    const one = xylem([station("a", m(2026, 1), null)], m(2026, 1));
    expect(one.rings).toHaveLength(1);
    expect(one.wedges[0]?.half).toBe(180);
    const odd = station("x", m(2025, 5), m(2025, 2));
    expect(lastMonth(odd, m(2026, 1))).toBe(m(2025, 5));
    expect(working(odd, m(2025, 5), m(2026, 1))).toBe(true);
    const later = xylem([station("y", m(2027, 1), null)], m(2026, 1));
    expect(later.wedges).toHaveLength(1);
    expect(Number.isFinite(later.wedges[0]?.inner)).toBe(true);
    expect(xylem([station("z", Number.NaN, null)], m(2026, 1)).wedges).toEqual(
      []
    );
  });

  it("turns the shortest way to a wedge and reads the one under the needle", () => {
    expect(turnTo(90, 0)).toBe(-90);
    expect(turnTo(300, 0)).toBe(60);
    expect(turnTo(0, 710)).toBe(720);
    for (let i = 0; i < 6; i++) {
      expect(wedgeAt(turnTo(i * 60, 1000), 6)).toBe(i);
    }
    expect(wedgeAt(-29, 6)).toBe(0);
    expect(wedgeAt(-31, 6)).toBe(1);
    expect(wedgeAt(0, 0)).toBe(0);
  });

  it("draws rings as closed paths that never cross", () => {
    const d = ringPath(0.5, 100);
    expect(d.startsWith("M")).toBe(true);
    expect(d.endsWith("Z")).toBe(true);
    expect(d).not.toContain("NaN");
  });
});

describe("the card index", () => {
  const dates = { start: "Jan 2025", end: "now" };
  const cards = indexCards({
    experience: experience.map((r) => ({ ...r, dates })),
    projects,
    skills,
    education,
  });

  it("files every line of the vitae once, in the vitae's order", () => {
    expect(cards).toHaveLength(
      experience.length + projects.length + skills.length + education.length
    );
    expect(new Set(cards.map((c) => c.anchor)).size).toBe(cards.length);
    expect(sectionStarts(cards).map((s) => s.kind)).toEqual([
      "station",
      "specimen",
      "kit",
      "schooling",
    ]);
    expect(cards[0]).toMatchObject({
      anchor: anchorOf("station", experience[0]?.id ?? ""),
      title: experience[0]?.company,
      line: experience[0]?.title,
      meta: "Jan 2025 to now",
    });
    const kit = cards.find((c) => c.kind === "kit");
    expect(kit?.meta).toMatch(/^\d+ items?$/);
  });

  it("says nothing it was not given: an empty vitae has no cards", () => {
    expect(
      indexCards({ experience: [], projects: [], skills: [], education: [] })
    ).toEqual([]);
    const [p] = indexCards({
      experience: [],
      projects: [{ id: "p", name: "P", tagline: "t", year: null, stack: [] }],
      skills: [],
      education: [],
    });
    expect(p?.meta).toBe("");
  });

  it("stands each card by where it is from the one pulled up", () => {
    expect(cardPose(4, 4)).toBe("front");
    expect(cardPose(5, 4)).toBe("ahead");
    expect(cardPose(4 + AHEAD, 4)).toBe("ahead");
    expect(cardPose(5 + AHEAD, 4)).toBe("hidden");
    expect(cardPose(4 - PAST, 4)).toBe("past");
    expect(cardPose(3 - PAST, 4)).toBe("hidden");
  });
});

describe("the sideways objects' gestures and keys", () => {
  it("drags only past the slop and mostly sideways; upright is a scroll", () => {
    expect(sideIntent(4, 3)).toBe("wait");
    expect(sideIntent(12, 3)).toBe("drag");
    expect(sideIntent(5, 12)).toBe("scroll");
    expect(sideIntent(10, 10)).toBe("scroll");
  });

  it("steps one tab stop's group with arrows, pages, Home and End", () => {
    expect(keyStep("ArrowRight", 0, 5)).toBe(1);
    expect(keyStep("ArrowDown", 4, 5)).toBe(4);
    expect(keyStep("ArrowLeft", 0, 5)).toBe(0);
    expect(keyStep("PageDown", 1, 5)).toBe(4);
    expect(keyStep("Home", 3, 5)).toBe(0);
    expect(keyStep("End", 0, 5)).toBe(4);
    expect(keyStep("a", 0, 5)).toBeNull();
    expect(keyStep("End", 0, 0)).toBeNull();
  });
});
