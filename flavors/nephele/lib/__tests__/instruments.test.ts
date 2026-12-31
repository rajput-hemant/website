import {
  CH_C,
  CH_R,
  condensed,
  EXP_REST,
  EXP_THRESHOLD,
  fogOf,
  kindOf,
  ratioOf,
  stateOf,
  tracksOf,
} from "@/flavors/nephele/lib/chamber";
import { hourOf } from "@/flavors/nephele/lib/hour";
import {
  ascentsOf,
  balloonR,
  bearingGap,
  bearingOf,
  liftOf,
  MAX_READINGS,
  nearest,
  pathOf,
  PB_C,
  PB_R,
  PB_STEP,
  polar,
  readyAt,
  ringBearing,
  sightOf,
  stepFor,
  trackOf,
} from "@/flavors/nephele/lib/pibal";
import {
  burningAt,
  cardOf,
  fullestBurns,
  monthAtX,
  NARROW,
  readingOf,
  rowNames,
  WIDE,
  xAt,
} from "@/flavors/nephele/lib/sunshine";
import { describe, expect, test } from "vitest";

import { education, experience, projects } from "@/content/fallback";
import { labExperiments } from "@/content/lab";

const onFloor = (p: { x: number; y: number }) =>
  Math.hypot(p.x - CH_C, p.y - CH_C) <= CH_R;

describe("the cloud chamber", () => {
  test("a study's state gives its kind of track", () => {
    expect(kindOf("live")).toBe("alpha");
    expect(kindOf("in-progress")).toBe("beta");
    expect(kindOf("archived")).toBe("faint");
  });

  test("every track and its branches stay on the floor, one branch to a tag", () => {
    const studies = [
      ...labExperiments,
      { slug: "a-beta", status: "in-progress", tags: ["One", "Two"] },
      { slug: "an-old-one", status: "archived", tags: [] },
    ];
    const tracks = tracksOf(studies);
    expect(tracks.map((t) => t.kind)).toEqual(["alpha", "beta", "faint"]);
    tracks.forEach((track, i) => {
      expect(track.drops.length).toBeGreaterThan(20);
      expect(track.drops.every(onFloor)).toBe(true);
      expect(track.rays.map((r) => r.tag)).toEqual([
        ...(studies[i]?.tags ?? []),
      ]);
      expect(onFloor(track.label)).toBe(true);
      for (const ray of track.rays) {
        expect(ray.drops.every(onFloor)).toBe(true);
        expect(ray.drops.length).toBeGreaterThan(3);
      }
    });
  });

  test("a track is always drawn the same, and differs from slug to slug", () => {
    const one = tracksOf(labExperiments);
    expect(tracksOf(labExperiments)).toEqual(one);
    const other = tracksOf([{ ...labExperiments[0], slug: "elsewhere" }]);
    expect(other[0]?.drops).not.toEqual(one[0]?.drops);
  });

  test("a live track is denser than one in progress", () => {
    const [alpha, beta] = tracksOf([
      { slug: "x", status: "live", tags: [] },
      { slug: "x", status: "in-progress", tags: [] },
    ]);
    expect(alpha?.drops.length ?? 0).toBeGreaterThan(beta?.drops.length ?? 0);
  });

  test("nothing condenses below the threshold, everything at rest", () => {
    expect(condensed(100)).toBe(0);
    expect(condensed(EXP_THRESHOLD - 1)).toBe(0);
    expect(condensed(EXP_THRESHOLD)).toBeGreaterThan(0);
    expect(condensed(EXP_REST)).toBe(1);
    expect(ratioOf(127)).toBe("1.27");
    expect(stateOf(110)).toMatch(/holds/);
    expect(stateOf(EXP_REST)).toMatch(/condense/);
  });

  test("the fog is fixed and on the floor", () => {
    expect(fogOf()).toEqual(fogOf());
    expect(fogOf().every(onFloor)).toBe(true);
  });
});

describe("the pilot balloon", () => {
  test("a letter's track has a reading for it and one for each answer", () => {
    const {
      step,
      ascents: [a, b],
    } = ascentsOf([
      { slug: "first", replies: [] },
      { slug: "second", replies: [1, 2, 3] },
    ]);
    expect(a?.readings).toBe(1);
    expect(b?.readings).toBe(4);
    expect(b?.points).toHaveLength(4);
    expect(trackOf("long", 40).readings).toBe(MAX_READINGS);
    // The board is scaled to its longest track, never to fewer than three readings.
    expect(step).toBe(stepFor(4));
    expect(stepFor(1)).toBe(stepFor(3));
    expect(stepFor(99)).toBe(PB_STEP);
    const last = b?.points[3];
    expect(
      Math.hypot((last?.x ?? 0) - PB_C, (last?.y ?? 0) - PB_C)
    ).toBeLessThan(PB_R);
  });

  test("no track leaves the board, and each is drawn the same every time", () => {
    for (let i = 0; i < 60; i++) {
      const t = trackOf(`letter-${i}`, 3, stepFor(3));
      for (const p of t.points)
        expect(Math.hypot(p.x - PB_C, p.y - PB_C)).toBeLessThan(PB_R);
    }
    for (let i = 0; i < 60; i++) {
      const t = trackOf(`letter-${i}`, MAX_READINGS);
      for (const p of t.points)
        expect(Math.hypot(p.x - PB_C, p.y - PB_C)).toBeLessThan(PB_R);
      expect(trackOf(`letter-${i}`, MAX_READINGS)).toEqual(t);
    }
    expect(pathOf([{ x: 1, y: 2 }])).toBe(`M${PB_C} ${PB_C}L1 2`);
  });

  test("bearings read clockwise from north, the short way round", () => {
    expect(bearingOf(PB_C, PB_C - 10)).toBeCloseTo(0);
    expect(bearingOf(PB_C + 10, PB_C)).toBeCloseTo(90);
    expect(bearingOf(PB_C, PB_C + 10)).toBeCloseTo(180);
    expect(bearingOf(PB_C - 10, PB_C)).toBeCloseTo(270);
    expect(bearingGap(350, 10)).toBe(20);
    expect(nearest([10, 120, 250], 355)).toBe(0);
    expect(nearest([10, 120, 250], 200)).toBe(2);
    expect(nearest([], 10)).toBe(-1);
    const t = trackOf("sighted", 3);
    const last = t.points[2];
    expect(sightOf(t)).toBeCloseTo(bearingOf(last?.x ?? 0, last?.y ?? 0));
  });

  test("the balloon fills with the letter and may go once it can be sent", () => {
    expect(liftOf(0, 2000)).toBe(0);
    expect(liftOf(1000, 2000)).toBe(0.5);
    expect(liftOf(5000, 2000)).toBe(1);
    expect(balloonR(0)).toBeLessThan(balloonR(0.25));
    expect(balloonR(1)).toBe(26);
    expect(readyAt(9, 10)).toBe(false);
    expect(readyAt(10, 10)).toBe(true);
  });
});

describe("the sunshine card", () => {
  const today = new Date(Date.UTC(2026, 11, 24));
  const card = cardOf(
    {
      roles: experience,
      study: education,
      plates: projects.filter((p) => p.featured),
    },
    today
  );

  test("the card runs from a January to this month, a year ruled for each", () => {
    expect(card.start % 12).toBe(0);
    expect(card.now).toBe(2026 * 12 + 11);
    expect(card.years[0]).toBe(card.start / 12);
    expect(card.years[card.years.length - 1]).toBe(2026);
  });

  test("every resume entry with a date burns once, in its own groove", () => {
    const work = card.burns.filter((b) => b.groove === "work");
    expect(work.map((b) => b.id).sort()).toEqual(
      experience.map((r) => r.id).sort()
    );
    const study = card.burns.filter((b) => b.groove === "study");
    expect(study).toHaveLength(education.length);
    // A course known by one year only is a pin burn; a course of years is not.
    for (const entry of education) {
      const burn = study.find((b) => b.id === entry.id);
      expect(burn?.pin).toBe(entry.startYear === undefined);
    }
    const plates = card.burns.filter((b) => b.groove === "plates");
    expect(plates.every((b) => b.pin)).toBe(true);
  });

  test("burns at once never share a row", () => {
    for (const a of card.burns)
      for (const b of card.burns) {
        if (a === b || a.groove !== b.groove || a.row !== b.row) continue;
        expect(a.to < b.from || b.to < a.from).toBe(true);
      }
    const rows = cardOf(
      {
        roles: [
          { id: "a", startDate: "2024-01-01" },
          { id: "b", startDate: "2024-06-01", endDate: "2025-01-01" },
          { id: "c", startDate: "2025-06-01" },
        ],
        study: [],
        plates: [],
      },
      today
    );
    expect(rows.rows.work).toBe(2);
    expect(rows.burns.find((b) => b.id === "c")?.row).toBe(1);
  });

  test("the glass reads the card month by month, and back", () => {
    expect(xAt(card.start, card)).toBe(WIDE.x0);
    expect(xAt(card.now, card)).toBe(WIDE.x1);
    expect(xAt(card.now + 40, card)).toBe(WIDE.x1);
    expect(xAt(card.now, card, NARROW)).toBe(NARROW.x1);
    for (const geo of [WIDE, NARROW])
      for (const m of [card.start, card.start + 17, card.now])
        expect(monthAtX(xAt(m, card, geo), card, geo)).toBe(m);
    const current = experience.filter((r) => !r.endDate).map((r) => r.id);
    const on = burningAt(card.burns, card.now)
      .filter((b) => b.groove === "work")
      .map((b) => b.id);
    expect(on.sort()).toEqual(current.sort());
    expect(readingOf(card.burns, card.now)).toMatch(/^December 2026: /);
    expect(readingOf([], card.now)).toMatch(/no sun/);
  });

  test("the fullest sets cover every month's burns", () => {
    const sets = fullestBurns(card);
    for (let m = card.start; m <= card.now; m++) {
      const on = burningAt(card.burns, m);
      expect(sets.some((set) => on.every((b) => set.includes(b)))).toBe(true);
    }
    for (const a of sets)
      for (const b of sets)
        if (a !== b) expect(a.every((x) => b.includes(x))).toBe(false);
  });

  test("the narrow card names a work row only where there is room", () => {
    const entries = card.burns.map((burn) => ({ burn, mark: "Zunta" }));
    const rows = rowNames(entries, card, NARROW);
    expect(rows.length).toBeGreaterThan(0);
    for (const { end, names } of rows) {
      expect(end).toBeGreaterThan(NARROW.x0);
      expect(names.every((n) => n.burn.groove === "work")).toBe(true);
    }
    const long = card.burns.map((burn) => ({ burn, mark: "x".repeat(99) }));
    expect(rowNames(long, card, NARROW)).toEqual([]);
  });

  test("an empty resume is still one ruled year", () => {
    const empty = cardOf({ roles: [], study: [], plates: [] }, today);
    expect(empty.years).toEqual([2026]);
    expect(empty.burns).toEqual([]);
  });
});

describe("the chamber's works and the letter's readings", () => {
  test("works cross three to an expansion, on the floor, the same each time", async () => {
    const { crossingsOf, roundsOf, workKind } =
      await import("@/flavors/nephele/lib/chamber");
    const works = Array.from({ length: 7 }, (_, i) => ({
      slug: `w-${i}`,
      status: ["active", "wip", "archived", "maintained"][i % 4] ?? "active",
      name: `Work ${i}`,
    }));
    const rays = crossingsOf(works);
    expect(rays.map((r) => r.round)).toEqual([0, 0, 0, 1, 1, 1, 2]);
    expect(roundsOf(7)).toBe(3);
    expect(roundsOf(0)).toBe(1);
    expect(workKind("wip")).toBe("beta");
    expect(workKind("archived")).toBe("faint");
    expect(workKind("maintained")).toBe("alpha");
    for (const r of rays) {
      expect(r.drops.length).toBeGreaterThan(20);
      for (const d of r.drops)
        expect(Math.hypot(d.x - CH_C, d.y - CH_C)).toBeLessThanOrEqual(CH_R);
    }
    expect(crossingsOf(works)).toEqual(rays);
  });

  test("a work's name stands clear of its own ray", async () => {
    const { crossingsOf } = await import("@/flavors/nephele/lib/chamber");
    const works = Array.from({ length: 12 }, (_, i) => ({
      slug: `work-${i}`,
      status: ["active", "wip", "archived"][i % 3] ?? "active",
      name: "Infinitunes",
    }));
    for (const { drops, label } of crossingsOf(works)) {
      const width = "Infinitunes".length * 8.4 + 44;
      const from = label.end === "start" ? label.x : label.x - width;
      const across = drops.filter(
        (d) =>
          d.x > from &&
          d.x < from + width &&
          d.y > label.y - 12 &&
          d.y < label.y
      );
      expect(across).toEqual([]);
    }
  });

  test("a reading a sentence, and a long sentence again every 140 characters", async () => {
    const { draftReadings, readingsAt, stepFor } =
      await import("@/flavors/nephele/lib/pibal");
    expect(draftReadings("")).toBe(0);
    expect(draftReadings("  .  ")).toBe(0);
    expect(draftReadings("Hi")).toBe(1);
    expect(draftReadings("One. Two? Three!")).toBe(3);
    expect(draftReadings("One line\nanother line")).toBe(2);
    expect(draftReadings("v1.2 is out")).toBe(1);
    expect(draftReadings("a".repeat(300))).toBe(3);
    expect(readingsAt(stepFor(8))).toBe(8);
    expect(readingsAt(stepFor(3))).toBe(3);
  });

  test("the station's hour warms as the sun goes down, and not at night", async () => {
    const { hourOf } = await import("@/flavors/nephele/lib/hour");
    const noon = hourOf("12:00", false);
    const evening = hourOf("16:50", false);
    expect(noon.warm).toBe(0);
    expect(evening.warm).toBeGreaterThan(0.5);
    expect(hourOf("16:50", true).warm).toBe(0);
    expect(evening.line).toMatch(/^Read at 16:50 local time, the sun \d+° up$/);
  });

  test("the hour note never states a height the clock cannot have", async () => {
    const { hourOf } = await import("@/flavors/nephele/lib/hour");
    for (const clock of ["02:31", "06:59", "17:01", "23:10"])
      expect(hourOf(clock, false).line).toBe(
        `Read at ${clock} local time, by the day lamp`
      );
    for (const clock of ["13:10", "23:10"])
      expect(hourOf(clock, true).line).toBe(
        `Read at ${clock} local time, under the night sky`
      );
    for (const clock of ["07:00", "17:00"])
      expect(hourOf(clock, false).line).toMatch(/the sun \d+° up$/);
  });

  test("the light's bearing runs east to south to west through the day", async () => {
    const { hourOf } = await import("@/flavors/nephele/lib/hour");
    expect(hourOf("07:00", false).bearing).toBe(105);
    expect(hourOf("12:00", false).bearing).toBe(180);
    expect(hourOf("17:00", false).bearing).toBe(255);
    expect(hourOf("02:31", false).bearing).toBe(105);
    expect(hourOf("12:00", false).day).toBe(0.5);
    // The moon keeps the sun's path half a day apart.
    expect(hourOf("00:00", true).bearing).toBe(180);
  });

  test("the station's soundings: a year of the log an ascent, an entry a reading", async () => {
    const { soundingsOf, soundingAscents, MAX_SOUNDINGS } =
      await import("@/flavors/nephele/lib/pibal");
    expect(soundingsOf([])).toEqual([]);
    const log = [
      { date: "2026-09-25" },
      { date: "2026-05-01" },
      { date: "2024-06-01" },
      { date: "bad" },
    ];
    expect(soundingsOf(log)).toEqual([
      { year: "2026", entries: 2 },
      { year: "2024", entries: 1 },
    ]);
    const many = Array.from({ length: 10 }, (_, i) => ({
      date: `${2010 + i}-01-01`,
    }));
    const kept = soundingsOf(many);
    expect(kept).toHaveLength(MAX_SOUNDINGS);
    expect(kept[0]?.year).toBe("2019");
    const { ascents } = soundingAscents(soundingsOf(log));
    expect(ascents.map((a) => a.readings)).toEqual([2, 1]);
  });
});

describe("the hour's sky", () => {
  test("the day theme has a sun only when the clock can have one", () => {
    expect(hourOf("12:15", false).sky).toBe("day");
    for (const clock of ["06:17", "18:17", "22:46"])
      expect(hourOf(clock, false).sky).toBe("lamp");
    expect(hourOf("22:46", true).sky).toBe("night");
  });
});

describe("the board's ring numerals", () => {
  test("they stand off the compass points and clear of every track", () => {
    expect(ringBearing([])).toBe(135);
    const ascents = [0, 45, 90, 135].map((bearing) => ({
      slug: String(bearing),
      bearing,
      readings: 1,
      points: [polar(bearing, 80)],
    }));
    const at = ringBearing(ascents);
    for (const a of ascents)
      expect(bearingGap(at, a.bearing)).toBeGreaterThanOrEqual(45);
  });
});
