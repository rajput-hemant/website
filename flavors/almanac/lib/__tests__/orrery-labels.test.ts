import { describe, expect, test } from "vitest";

import { skills } from "@/content/fallback/skills";

import {
  orrery,
  ORRERY_R,
  orreryFrame,
  orreryView,
  planetAngle,
  TILT_RANGE,
} from "../orrery";
import { labelWidth, placeLabels, type Box } from "../orrery-labels";

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** The orrery's names at a turn and a tilt, as the component places them. */
function names(t: number, tilt: number, size: number, chosen: number) {
  const planets = orrery(skills);
  const outer = planets.reduce((m, p) => Math.max(m, p.radius), 1);
  const view = orreryView(tilt, outer);
  const frame = orreryFrame(outer);
  const top = -Math.round(frame.up + 46);
  const bottom = Math.round(frame.down + 66);
  const sun = 30 * view.fit * 1.27;
  const bodies = planets.map((p) => {
    const at = view.at(planetAngle(p, t), p.radius);
    return {
      index: p.index,
      x: at.x,
      y: at.y,
      reach: p.moons > 0 ? (p.size + 12 + 3.4) * at.k : p.size * at.k,
      title: p.title,
      depth: at.depth,
    };
  });
  const bounds = {
    x: -ORRERY_R - 20,
    y: top,
    w: ORRERY_R * 2 + 40,
    h: bottom - top,
  };
  return {
    bodies,
    placed: placeLabels(bodies, { size, sun, bounds, chosen }),
  };
}

describe("the orrery's names", () => {
  test("never overprint one another, turned and tilted, at either size", () => {
    let shown = 0;
    let total = 0;
    for (const size of [22, 34])
      for (let tilt = TILT_RANGE.min; tilt <= TILT_RANGE.max; tilt += 8)
        for (let t = 0; t <= 4; t += 0.05) {
          const { bodies, placed } = names(t, tilt, size, 0);
          for (const [i, a] of placed.entries())
            for (const b of placed.slice(i + 1))
              expect(overlaps(a.box, b.box)).toBe(false);
          shown += placed.length;
          total += bodies.length;
        }
    // Most names find a place; only a crowded turn leaves one off.
    expect(shown / total).toBeGreaterThan(0.85);
  });

  test("the chosen planet's name is always set, before any other", () => {
    for (let chosen = 0; chosen < skills.length; chosen++)
      for (let t = 0; t <= 4; t += 0.1) {
        const { placed } = names(t, 32, 22, chosen);
        expect(placed[0]?.index).toBe(chosen);
      }
  });

  test("a name's width grows with its letters", () => {
    expect(labelWidth("Databases", 22)).toBeGreaterThan(labelWidth("Go", 22));
  });
});
