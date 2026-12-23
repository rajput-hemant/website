import { describe, expect, test } from "vitest";

import {
  altitude,
  cardinals,
  coverAltitude,
  defaultLst,
  DISC_R,
  discFigure,
  discPoint,
  discRadius,
  discTurn,
  figuresUp,
  horizonPath,
  hoursUp,
  LATITUDE,
  placeNames,
  PLANI_SIZE,
  ringDelta,
  ringReading,
  ringSlots,
  riseSet,
  slideLine,
  slotAt,
  wrap24,
} from "../planisphere";
import { figureBounds } from "../plate";
import { direction, generateSky, type SkyProject } from "../sky";

const at = (slug: string, year: unknown, status = "active"): SkyProject => ({
  slug,
  name: slug,
  stack: ["a", "b", "c"],
  status,
  year,
});

const sky = generateSky([
  at("one", 2022),
  at("two", 2023, "archived"),
  at("three", 2024, "maintained"),
  at("four", null, "wip"),
]);

describe("disc projection", () => {
  test("the pole is the centre and the edge is the disc's rim", () => {
    expect(discRadius(90)).toBe(0);
    expect(discRadius(-90)).toBe(DISC_R);
  });

  test("hour angle 0 points down (south) and east is to the left", () => {
    const meridian = discPoint(0, 0);
    expect(meridian.x).toBeCloseTo(0);
    expect(meridian.y).toBeGreaterThan(0);
    // RA 6h at sidereal time 0 has hour angle -6h: rising, in the east.
    expect(discPoint(6, 0).x).toBeLessThan(0);
  });

  test("turning by the sidereal time brings that RA to the meridian", () => {
    expect(discTurn(0)).toBeCloseTo(0);
    expect(discTurn(6)).toBe(-90);
    expect(discTurn(30)).toBe(-90);
  });

  test("the window's south point is on the meridian below the pole", () => {
    const c = PLANI_SIZE / 2;
    const { S, N } = cardinals();
    expect(S.x).toBe(c);
    expect(S.y).toBeGreaterThan(c);
    expect(N.y).toBeLessThan(c);
    expect(horizonPath()).toMatch(/^M[\d.]+ [\d.]+(L[\d.]+ [\d.]+)+Z$/);
  });

  test("enlarged figures keep their centre and their shape", () => {
    const c = sky.constellations[0];
    if (!c) throw new Error("no figure");
    const plain = discFigure(c, 1);
    const big = discFigure(c, 2);
    expect(big.centre).toEqual(plain.centre);
    expect(big.lines).toHaveLength(c.edges.length);
    const a = plain.stars[1];
    const b = big.stars[1];
    if (!a || !b) throw new Error("no star");
    expect(b.x - big.centre.x).toBeCloseTo(2 * (a.x - plain.centre.x));
  });
});

describe("horizon", () => {
  test("an object on the meridian at the equator stands at 90 - latitude", () => {
    expect(altitude(5, 0, 5)).toBeCloseTo(90 - LATITUDE);
    expect(altitude(5, 0, 17)).toBeCloseTo(-(90 - LATITUDE));
  });

  test("rise, transit and set", () => {
    const rs = riseSet(10, 0);
    expect(rs.kind).toBe("rises");
    if (rs.kind !== "rises") return;
    expect(rs.transit).toBe(10);
    expect(rs.rise).toBeCloseTo(4);
    expect(rs.set).toBeCloseTo(16);
    expect(hoursUp(rs)).toBeCloseTo(12);
    expect(riseSet(3, 70).kind).toBe("circumpolar");
    expect(riseSet(3, -70).kind).toBe("never");
    expect(hoursUp(riseSet(3, 70))).toBe(24);
    expect(hoursUp(riseSet(3, -70))).toBe(0);
  });

  test("figures up agree with their altitude", () => {
    for (let lst = 0; lst < 24; lst += 3) {
      const up = figuresUp(sky, lst);
      for (const c of sky.constellations) {
        expect(up.includes(c.index)).toBe(altitude(c.ra, c.dec, lst) > 0);
      }
    }
  });
});

describe("date ring", () => {
  const slots = ringSlots(sky);

  test("one slot per year of the span and one for the undated", () => {
    expect(slots.map((s) => s.year)).toEqual([2022, 2023, 2024, null]);
    expect(slots[0]?.from).toBe(0);
    expect(slots.at(-1)?.to).toBe(24);
  });

  test("each figure stands inside its own year's slot", () => {
    for (const c of sky.constellations) {
      const slot = slotAt(slots, c.ra);
      expect(slot?.year).toBe(c.year);
    }
  });

  test("readings", () => {
    expect(ringReading(slots, 0.1)).toBe("early 2022");
    expect(ringReading(slots, 3)).toBe("2022");
    expect(ringReading(slots, 5.9)).toBe("late 2022");
    expect(ringReading(slots, 23)).toBe("the undated");
    expect(ringReading(slots, 24 + 3)).toBe("2022");
    expect(ringReading([], 3)).toBe("");
  });

  test("the index opens on the latest of equally full years", () => {
    expect(slotAt(slots, defaultLst(sky))?.year).toBe(2024);
  });

  test("the index opens on the year with the most figures", () => {
    const busy = generateSky([
      at("a", 2021),
      at("b", 2021, "archived"),
      at("c", 2021, "wip"),
      at("d", 2024),
    ]);
    const lst = defaultLst(busy);
    expect(slotAt(ringSlots(busy), lst)?.year).toBe(2021);
    // Their middle, not the slot's, crosses the meridian.
    const ras = busy.constellations.slice(0, 3).map((c) => c.ra);
    const mean = ras.reduce((a, b) => a + b, 0) / ras.length;
    expect(lst).toBeCloseTo(mean, 0);
  });

  test("the ring has no ends", () => {
    expect(wrap24(-0.5)).toBeCloseTo(23.5);
    expect(wrap24(24)).toBe(0);
    expect(ringDelta(23.9, 0.1)).toBeCloseTo(0.2);
    expect(ringDelta(0.1, 23.9)).toBeCloseTo(-0.2);
    expect(ringDelta(3, 9)).toBeCloseTo(6);
  });
});

describe("figure bounds", () => {
  test("a box of four edges round every star", () => {
    for (const c of sky.constellations) {
      const [south, north, west, east] = figureBounds(c);
      expect(south).toHaveLength(13);
      expect(north).toHaveLength(13);
      expect(west).toHaveLength(9);
      expect(east).toHaveLength(9);
      const lo = Math.min(...c.stars.map((s) => s.dec));
      const hi = Math.max(...c.stars.map((s) => s.dec));
      const s0 = south?.[0];
      const n0 = north?.[0];
      if (!s0 || !n0) throw new Error("no edge");
      expect(Math.asin(s0.y) * (180 / Math.PI)).toBeLessThan(lo);
      expect(Math.asin(n0.y) * (180 / Math.PI)).toBeGreaterThan(hi);
    }
  });

  test("a figure across 0h keeps a narrow box", () => {
    const [c] = generateSky([at("wrap", 2020)]).constellations;
    if (!c) throw new Error("no figure");
    const [south] = figureBounds({
      ...c,
      ra: 0.05,
      stars: [
        {
          ...c.stars[0],
          ...direction(23.9, 10),
          ra: 23.9,
          dec: 10,
          name: "a",
          bayer: "α",
          mag: 1,
        },
        {
          ...c.stars[0],
          ...direction(0.2, 12),
          ra: 0.2,
          dec: 12,
          name: "b",
          bayer: "β",
          mag: 2,
        },
      ],
    });
    const first = south?.[0];
    const last = south?.at(-1);
    if (!first || !last) throw new Error("no edge");
    // Both ends within a couple of hours of 0h, not across the whole sky.
    const angle = Math.acos(
      first.x * last.x + first.y * last.y + first.z * last.z
    );
    expect(angle).toBeLessThan(0.3);
  });
});

describe("names on the cover", () => {
  const busy = generateSky(
    Array.from({ length: 9 }, (_, i) =>
      at(`figure-number-${i}`, 2020 + (i % 3), i % 2 ? "archived" : "active")
    )
  );

  test("the window is open above the horizon and shut beyond the disc", () => {
    const { S, N } = cardinals();
    const c = PLANI_SIZE / 2;
    expect(coverAltitude(0, 0)).toBeCloseTo(LATITUDE);
    expect(coverAltitude(0, S.y - c - 10)).toBeGreaterThan(0);
    expect(coverAltitude(0, S.y - c + 10)).toBeLessThan(0);
    expect(coverAltitude(0, N.y - c - 10)).toBeLessThan(0);
    expect(coverAltitude(0, DISC_R + 1)).toBe(-90);
  });

  test("every name is inside the window, clear of the others, and only for figures up", () => {
    const c = PLANI_SIZE / 2;
    for (let lst = 0; lst < 24; lst += 1.5) {
      for (const size of [22, 32]) {
        const spots = placeNames(busy, lst, size);
        const up = new Set(figuresUp(busy, lst));
        const boxes = spots.map((s) => {
          expect(up.has(s.con)).toBe(true);
          const w = s.name.length * size * 0.8;
          const box = {
            x0: s.x - w / 2,
            x1: s.x + w / 2,
            y0: s.y - size * 0.86,
            y1: s.y + size * 0.19,
          };
          for (const [x, y] of [
            [box.x0, box.y0],
            [box.x1, box.y0],
            [box.x0, box.y1],
            [box.x1, box.y1],
          ]) {
            expect(coverAltitude((x ?? 0) - c, (y ?? 0) - c)).toBeGreaterThan(
              0
            );
          }
          return box;
        });
        boxes.forEach((a, i) =>
          boxes.slice(i + 1).forEach((b) => {
            const apart =
              a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0;
            expect(apart).toBe(true);
          })
        );
      }
    }
  });
});

describe("the catalogue's reading line", () => {
  test("stays at the middle while the last row can reach it", () => {
    expect(slideLine(450, 1400, 2000)).toBe(450);
    expect(slideLine(450, 600, 150)).toBe(450);
  });

  test("meets a last row that cannot reach the middle as the page stops", () => {
    // The last row will stand at 640 when the page ends.
    expect(slideLine(450, 640, 0)).toBe(640);
    expect(slideLine(450, 640 + 225, 225)).toBeCloseTo(450 + 190 * 0.5, 5);
    expect(slideLine(450, 640 + 450, 450)).toBe(450);
  });

  test("closes on the last row steadily, so no row is passed over", () => {
    let gap = Infinity;
    for (let left = 600; left >= 0; left -= 25) {
      const next = 640 + left - slideLine(450, 640 + left, left);
      expect(next).toBeLessThan(gap);
      gap = next;
    }
    expect(gap).toBe(0);
  });
});
