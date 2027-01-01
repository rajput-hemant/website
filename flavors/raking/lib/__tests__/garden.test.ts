import {
  drawGarden,
  hull,
  simplify,
} from "@/flavors/raking/lib/garden/drawing";
import {
  BAND,
  ellipseDistance,
  fieldDistance,
  PITCH,
  rakedHeight,
  ringPhase,
} from "@/flavors/raking/lib/garden/field";
import {
  frameFor,
  FRAMES,
  groundAt,
  project,
  type Shape,
} from "@/flavors/raking/lib/garden/frame";
import {
  groupsInWords,
  groupSizes,
  placeStones,
} from "@/flavors/raking/lib/garden/layout";
import { dayFraction, lightAt } from "@/flavors/raking/lib/garden/light";
import {
  decodeBoard,
  encodeBoard,
  figureOf,
  gardenModel,
  itemStone,
  stoneItem,
} from "@/flavors/raking/lib/garden/model";
import {
  PLAN_SIZE,
  planEye,
  planFrame,
  planLight,
  planReach,
  planRowStrength,
  planSources,
  planStones,
} from "@/flavors/raking/lib/garden/plan";
import { planDrawing } from "@/flavors/raking/lib/garden/plan-drawing";
import {
  createRakeField,
  KEEP,
  REST,
  SETTLE_SECONDS,
} from "@/flavors/raking/lib/garden/rake";
import {
  formOf,
  gardenStones,
  type StoneSource,
} from "@/flavors/raking/lib/garden/stones";
import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback/projects";

const source = (
  slug: string,
  status: string,
  stack = 3,
  featured = false
): StoneSource => ({
  slug,
  name: slug,
  status,
  year: 2023,
  stack,
  featured,
});

const sample = projects.map((p) => ({
  slug: p.slug,
  name: p.name,
  status: p.status,
  year: p.year,
  stack: p.stack.length,
  featured: p.featured,
}));

describe("garden stones", () => {
  it("reads the form from status, and stands a featured project up", () => {
    expect(formOf("active")).toBe("standing");
    expect(formOf("wip")).toBe("arching");
    expect(formOf("maintained")).toBe("flat");
    expect(formOf("archived")).toBe("reclining");
    expect(formOf("maintained", true)).toBe("standing");
    expect(formOf("archived", true)).toBe("arching");
    expect(formOf("unknown")).toBe("flat");
  });

  it("is deterministic and grows with the stack and with featuring", () => {
    const a = gardenStones([source("alpha", "maintained", 1)]);
    const b = gardenStones([source("alpha", "maintained", 1)]);
    expect(a).toEqual(b);
    const [small] = gardenStones([source("x", "maintained", 0)]);
    const [large] = gardenStones([source("x", "maintained", 6)]);
    const [featured] = gardenStones([source("x", "maintained", 6, true)]);
    expect(small && large && small.rx < large.rx).toBe(true);
    expect(large && featured && large.rx < featured.rx).toBe(true);
  });

  it("sets standing stones taller than their footprint, reclining ones long and low", () => {
    const [standing, reclining] = gardenStones([
      source("s", "active"),
      source("r", "archived"),
    ]);
    if (!standing || !reclining) throw new Error("no stones");
    expect(standing.height).toBeGreaterThan((standing.rx + standing.rz) / 2);
    expect(reclining.height).toBeLessThan(reclining.rz);
    expect(reclining.rx / reclining.rz).toBeGreaterThan(1.4);
  });
});

describe("composition", () => {
  it("groups stones in odd numbers, largest first", () => {
    expect(groupSizes(0)).toEqual([]);
    expect(groupSizes(1)).toEqual([1]);
    expect(groupSizes(3)).toEqual([3]);
    expect(groupSizes(9)).toEqual([5, 3, 1]);
    expect(groupSizes(15)).toEqual([5, 3, 3, 3, 1]);
    for (let n = 1; n <= 24; n++) {
      const sizes = groupSizes(n);
      expect(sizes.reduce((a, b) => a + b, 0)).toBe(n);
      for (let i = 1; i < sizes.length; i++) {
        expect(sizes[i] ?? 0).toBeLessThanOrEqual(sizes[i - 1] ?? 0);
      }
      // Every group but a remainder of two is odd.
      expect(sizes.filter((s) => s % 2 === 0).length).toBeLessThanOrEqual(1);
    }
    expect(groupsInWords(9)).toBe("five, three and one");
  });

  it("places every stone on the plate, none touching, the same every time", () => {
    for (const frame of Object.values(FRAMES)) {
      const placed = placeStones(gardenStones(sample), frame);
      expect(placed).toEqual(placeStones(gardenStones(sample), frame));
      expect(placed.map((s) => s.index)).toEqual(sample.map((_, i) => i));
      for (const s of placed) {
        const at = project(frame, [s.x, 0, s.z]);
        expect(at.x).toBeGreaterThan(0.05);
        expect(at.x).toBeLessThan(0.95);
        expect(at.y).toBeGreaterThan(0.15);
        expect(at.y).toBeLessThan(0.95);
      }
      for (const a of placed) {
        for (const b of placed) {
          if (a.index >= b.index) continue;
          const gap = Math.hypot(a.x - b.x, a.z - b.z);
          expect(gap).toBeGreaterThan(
            Math.min(a.rx, a.rz) + Math.min(b.rx, b.rz)
          );
        }
      }
    }
  });

  it("is asymmetric: the main group sits off centre", () => {
    const { stones, frame } = gardenModel(sample, "wide");
    const main = stones.filter((s) => s.group === 0);
    const cx = main.reduce((sum, s) => sum + s.x, 0) / main.length;
    expect(Math.abs(project(frame, [cx, 0, 0]).x - 0.5)).toBeGreaterThan(0.05);
  });
});

describe("the view from the veranda", () => {
  it("projects and casts back to the gravel consistently", () => {
    for (const frame of Object.values(FRAMES)) {
      const hit = groundAt(frame, 0.3, 0.7);
      if (!hit) throw new Error("no ground");
      const back = project(frame, [hit[0], 0, hit[1]]);
      expect(back.x).toBeCloseTo(0.3, 6);
      expect(back.y).toBeCloseTo(0.7, 6);
    }
    expect(groundAt(FRAMES.wide, 0.5, -1)).toBeNull();
    expect(frameFor(2).shape).toBe("wide");
    expect(frameFor(0.8).shape).toBe("tall");
  });
});

describe("the raked field", () => {
  const stone = { x: 0, z: 0, rx: 0.4, rz: 0.2, angle: 0.3 };

  it("measures distance to an ellipse's edge", () => {
    expect(ellipseDistance({ ...stone, angle: 0 }, 0.6, 0)).toBeCloseTo(0.2, 3);
    expect(ellipseDistance({ ...stone, angle: 0 }, 0, 0.5)).toBeCloseTo(0.3, 2);
    expect(ellipseDistance(stone, 0, 0)).toBeLessThan(0);
  });

  it("rings a stone and runs straight rows beyond the band", () => {
    const stones = [stone];
    expect(fieldDistance(stones, 3, 3)).toBeGreaterThan(BAND);
    // Far out, crests fall on z = k * PITCH.
    expect(rakedHeight(stones, 3, 5 * PITCH)).toBeCloseTo(1, 5);
    expect(rakedHeight(stones, 3, 5.5 * PITCH)).toBeCloseTo(0, 5);
    // Inside the band, crests sit half a pitch past each trough.
    const crestD = 0.045 + 1.5 * PITCH;
    expect(ringPhase(crestD)).toBeCloseTo(1.5, 6);
  });
});

describe("light", () => {
  it("rakes low in the morning and evening and stands high at noon", () => {
    const morning = lightAt(7, false);
    const noon = lightAt(12, false);
    const evening = lightAt(18.5, false);
    expect(morning.elevation).toBeLessThan(20);
    expect(evening.elevation).toBeLessThan(20);
    expect(noon.elevation).toBeGreaterThan(55);
    // The sun crosses from left to right behind the garden.
    expect(morning.dir[0]).toBeLessThan(0);
    expect(evening.dir[0]).toBeGreaterThan(0);
    expect(morning.dir[2]).toBeLessThan(0);
    expect(Math.hypot(...noon.dir)).toBeCloseTo(1, 6);
    expect(dayFraction(3)).toBeGreaterThan(0);
  });

  it("is moonlight in the dark theme, cool and dim", () => {
    const moon = lightAt(12, true);
    expect(moon.phase).toBe("moon");
    expect(moon.color[2]).toBeGreaterThan(moon.color[0]);
    expect(moon.ambient).toBeLessThan(lightAt(12, false).ambient);
  });
});

describe("the board", () => {
  it("round-trips and rejects anything malformed", () => {
    const board = encodeBoard(sample, 2);
    const back = decodeBoard(board);
    expect(back.focus).toBe(2);
    expect(back.sources.map((s) => s.slug)).toEqual(sample.map((s) => s.slug));
    expect(back.sources[0]?.stack).toBe(sample[0]?.stack);
    expect(back.view).toBe("garden");
    expect(decodeBoard(encodeBoard(sample, 1, "stone")).view).toBe("stone");
    expect(decodeBoard(encodeBoard(sample, -1, "above")).view).toBe("above");
    const empty = { sources: [], focus: -1, view: "garden" };
    expect(decodeBoard("nope")).toEqual(empty);
    expect(decodeBoard(null)).toEqual(empty);
    expect(decodeBoard('{"s":[],"f":-1,"v":"roof"}')).toEqual(empty);
    expect(decodeBoard(encodeBoard(sample, 99)).focus).toBe(-1);
    expect(itemStone(stoneItem(4))).toBe(4);
    expect(itemStone("el:1")).toBe(-1);
    expect(figureOf(0)).toBe("01");
  });
});

describe("the poster", () => {
  it("draws rows, rings, every stone and the focus from the model", () => {
    const drawing = drawGarden(gardenModel(sample, "wide"), 1);
    expect(drawing.width / drawing.height).toBeCloseTo(2, 2);
    expect(drawing.rows.length).toBeGreaterThan(20);
    expect(drawing.rings.length).toBeGreaterThan(sample.length > 0 ? 3 : 0);
    expect(drawing.stones).toHaveLength(sample.length);
    expect(drawing.focus).toMatch(/^M/);
    expect(drawing.labels).toHaveLength(sample.length);
    for (const l of drawing.labels) {
      expect(l.u).toBeGreaterThan(0);
      expect(l.u).toBeLessThan(1);
    }
    expect(drawGarden(gardenModel(sample, "wide")).focus).toBeNull();
  });

  it("sets every figure clear of the other stones", () => {
    // A figure's centre, from where its leader meets the stone (drawing.ts).
    const centre = (side: string, x: number, y: number, em: number) =>
      side === "top"
        ? [x, y - 2.1 * em - 0.65 * em]
        : side === "bottom"
          ? [x, y + 2.1 * em + 0.65 * em]
          : side === "left"
            ? [x - 2.1 * em - 0.8 * em, y]
            : [x + 2.1 * em + 0.8 * em, y];
    const polygon = (d: string) =>
      [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => [
        Number(m[1]),
        Number(m[2]),
      ]);
    const inside = (poly: number[][], x: number, y: number) => {
      let hit = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [ax = 0, ay = 0] = poly[i] ?? [];
        const [bx = 0, by = 0] = poly[j] ?? [];
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
          hit = !hit;
      }
      return hit;
    };
    for (const [shape, em] of [
      ["wide", 12.5],
      ["tall", 26],
    ] satisfies [Shape, number][]) {
      for (const sources of [sample, sample.slice(0, 5), sample.slice(0, 1)]) {
        const drawing = drawGarden(gardenModel(sources, shape));
        expect(drawing.labels.map((l) => l.index)).toEqual(
          sources.map((_, i) => i)
        );
        for (const label of drawing.labels) {
          const [x = 0, y = 0] = centre(
            label.side,
            label.u * drawing.width,
            label.v * drawing.height,
            em
          );
          for (const stone of drawing.stones) {
            if (stone.index === label.index) continue;
            expect(inside(polygon(stone.outline), x, y)).toBe(false);
          }
        }
      }
    }
  });

  it("kneels by the focused stone, the stone in the middle of the plate", () => {
    for (const shape of ["wide", "tall"] satisfies Shape[]) {
      const model = gardenModel(sample, shape, "stone", 2);
      const stone = model.stones[2];
      if (!stone) throw new Error("no stone");
      expect(model.frame).not.toBe(FRAMES[shape]);
      const at = project(model.frame, [stone.x, stone.height * 0.38, stone.z]);
      expect(at.x).toBeCloseTo(0.5, 2);
      expect(at.y).toBeCloseTo(0.5, 2);
      // Closer than the veranda: the stone is much larger on the plate.
      const near = drawGarden(model, 2);
      const far = drawGarden(gardenModel(sample, shape), 2);
      const span = (d: string) => {
        const xs = [...d.matchAll(/[ML](-?[\d.]+) /g)].map((m) => Number(m[1]));
        return Math.max(...xs) - Math.min(...xs);
      };
      const own = (drawing: typeof near) =>
        drawing.stones.find((s) => s.index === 2)?.outline ?? "";
      expect(span(own(near))).toBeGreaterThan(span(own(far)) * 2);
      expect(near.focus).toMatch(/^M/);
    }
    // No focus: the whole garden, as the veranda sees it.
    expect(gardenModel(sample, "wide", "stone").frame).toBe(FRAMES.wide);
  });

  it("sends nothing far off the plate, however low the eye", () => {
    for (const shape of ["wide", "tall"] satisfies Shape[]) {
      for (let focus = 0; focus < sample.length; focus++) {
        const drawing = drawGarden(
          gardenModel(sample, shape, "stone", focus),
          focus
        );
        const paths = [
          ...drawing.rows.map((r) => r.d),
          ...drawing.rings.map((r) => r.d),
          ...drawing.stones.flatMap((s) => [
            s.outline,
            s.foot,
            s.cast,
            ...s.lit,
          ]),
        ].join("");
        const pts = [...paths.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)];
        expect(pts.length).toBeGreaterThan(0);
        for (const [, x, y] of pts) {
          expect(Math.abs(Number(x) - 500)).toBeLessThanOrEqual(549);
          expect(Number(y)).toBeGreaterThanOrEqual(-49);
          expect(Number(y)).toBeLessThanOrEqual(drawing.height + 49);
        }
      }
    }
  });

  it("looks down from above on a bed raked in waves", () => {
    const model = gardenModel(sample.slice(0, 3), "tall", "above");
    expect(model.pattern).toBe("waves");
    expect(model.frame.overhead).toBe(true);
    expect(model.frame.forward[1]).toBeLessThan(-0.9);
    const drawing = drawGarden(model);
    expect(drawing.horizon).toBe(0);
    expect(drawing.rows.length).toBeGreaterThan(10);
    // Waves: a row's points do not keep one height across the plate.
    const ys = [
      ...(drawing.rows[0]?.d ?? "").matchAll(/[ML]-?[\d.]+ (-?[\d.]+)/g),
    ].map((m) => Number(m[1]));
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(5);
    for (const stone of model.stones) {
      const at = project(model.frame, [stone.x, 0, stone.z]);
      expect(at.x).toBeGreaterThan(0);
      expect(at.x).toBeLessThan(1);
      expect(at.y).toBeGreaterThan(0);
      expect(at.y).toBeLessThan(1);
    }
  });

  it("lights every stone and casts its shadow", () => {
    const drawing = drawGarden(gardenModel(sample, "wide"));
    for (const stone of drawing.stones) {
      expect(stone.cast).toMatch(/^M/);
      expect(stone.lit.length).toBeGreaterThan(0);
    }
  });

  it("draws an empty garden as rows alone", () => {
    const drawing = drawGarden(gardenModel([], "tall"));
    expect(drawing.stones).toHaveLength(0);
    expect(drawing.rings).toHaveLength(0);
    expect(drawing.rows.length).toBeGreaterThan(10);
  });

  it("simplifies a line and hulls a point cloud", () => {
    const line: [number, number][] = [
      [0, 0],
      [1, 0.01],
      [2, 0],
      [3, 2],
    ];
    expect(simplify(line, 0.1)).toEqual([
      [0, 0],
      [2, 0],
      [3, 2],
    ]);
    expect(
      hull([
        [0, 0],
        [2, 0],
        [1, 1],
        [2, 2],
        [0, 2],
      ])
    ).toHaveLength(4);
  });
});

describe("the rake", () => {
  const rect = { x0: -2, z0: -2, x1: 2, z1: 2 };

  it("marks a stroke with its direction and offsets across it", () => {
    const field = createRakeField(rect, 64, 64);
    expect(field.stroke(-1, 0, 1, 0, 1)).toBe(true);
    expect(field.peak()).toBeGreaterThan(0.5);
    // A texel just left of the stroke (z above) has a signed offset.
    const i = 32;
    const j = 33;
    const k = (j * 64 + i) * 4;
    expect(field.data[k + 1]).toBeCloseTo(1, 5);
    expect(Math.abs(field.data[k + 3] ?? 0)).toBeGreaterThan(0);
  });

  it("refuses to rake through a stone", () => {
    const field = createRakeField(rect, 32, 32, () => true);
    expect(field.stroke(-1, 0, 1, 0, 1)).toBe(false);
    expect(field.peak()).toBe(0);
  });

  it("settles back to clear, and then stops asking for frames", () => {
    const field = createRakeField(rect, 32, 32);
    field.stroke(-1, 0, 1, 0, 1);
    let frames = 0;
    while (field.settle(1 / 60)) frames++;
    const seconds = frames / 60;
    expect(seconds).toBeGreaterThan(SETTLE_SECONDS);
    expect(seconds).toBeLessThan(SETTLE_SECONDS * 6);
    expect(field.peak()).toBeLessThan(REST);
    expect(field.data.every((v) => v === 0)).toBe(true);
    expect(field.settle(1 / 60)).toBe(false);
  });

  it("keeps a pressed stroke for the visit, settled to its floor", () => {
    const field = createRakeField(rect, 32, 32);
    field.stroke(-1, 0, 1, 0, 1, true);
    expect(field.kept()).toBe(true);
    let frames = 0;
    while (field.settle(1 / 60) && frames < 60 * 60) frames++;
    expect(frames).toBeLessThan(60 * 60);
    // At rest: no frames asked for, yet the tines are still in the gravel.
    expect(field.settle(1 / 60)).toBe(false);
    const k = (16 * 32 + 16) * 4;
    expect(field.data[k]).toBeGreaterThan(KEEP * 0.5);
    expect(field.data[k]).toBeLessThanOrEqual(KEEP + 1e-6);
    expect(field.data[k + 1]).toBeCloseTo(1, 5);
  });

  it("carries the kept raking to another plate of the same garden", () => {
    const from = createRakeField(rect, 64, 64);
    from.stroke(-1, 0, 1, 0, 1, true);
    while (from.settle(1 / 30));
    // A smaller, offset map over the same ground.
    const to = createRakeField({ x0: -1, z0: -1, x1: 3, z1: 1 }, 48, 24);
    to.carry(from);
    expect(to.kept()).toBe(true);
    // (0, 0) lies at texel (12, 12) of the new map.
    const k = (12 * 48 + 12) * 4;
    expect(to.data[k]).toBeGreaterThan(0.2);
    expect(to.floor[12 * 48 + 12]).toBeGreaterThan(0.2);
    // Beyond the old map nothing is carried.
    expect(to.data[(12 * 48 + 47) * 4]).toBe(0);
  });
});

describe("the stone plan in the garden", () => {
  const groups: StoneSource[] = [
    {
      slug: "languages",
      name: "",
      status: "",
      year: null,
      stack: 4,
      featured: false,
    },
    {
      slug: "frontend",
      name: "",
      status: "",
      year: null,
      stack: 20,
      featured: false,
    },
    {
      slug: "backend",
      name: "",
      status: "",
      year: null,
      stack: 3,
      featured: false,
    },
  ];

  it("sets each group in its drawn seat, the largest standing", () => {
    const stones = planStones(groups);
    expect(stones).toHaveLength(3);
    const [a, b] = stones;
    // Seat (20, 30) on the sheet, its centre at the origin.
    expect(a?.x).toBeCloseTo(-0.3 * PLAN_SIZE, 5);
    expect(a?.z).toBeCloseTo(-0.2 * PLAN_SIZE, 5);
    expect(b?.form).toBe("standing");
    expect(b?.featured).toBe(true);
    expect((b?.rx ?? 0) > (a?.rx ?? 0)).toBe(true);
  });

  it("reads back from its board and fits the whole sheet in view", () => {
    const board = decodeBoard(encodeBoard(groups, -1, "plan"));
    expect(board.view).toBe("plan");
    const model = gardenModel(board.sources, "wide", board.view);
    expect(model.stones.map((s) => s.slug)).toEqual(groups.map((g) => g.slug));
    for (const turn of [0, 45, 135, 270]) {
      const frame = planFrame(turn);
      expect(frame.aspect).toBe(1);
      for (const stone of model.stones) {
        const at = project(frame, [stone.x, stone.height, stone.z]);
        expect(at.x).toBeGreaterThan(0.05);
        expect(at.x).toBeLessThan(0.95);
        expect(at.y).toBeGreaterThan(0.05);
        expect(at.y).toBeLessThan(0.95);
      }
    }
  });

  it("walks the eye east as the plan turns clockwise", () => {
    const eye = planEye(90, planReach(), [0, 0, 0]);
    expect(eye[0]).toBeGreaterThan(0);
    expect(Math.abs(eye[2])).toBeLessThan(1e-9);
    const front = planEye(0, planReach(), [0, 0, 0]);
    expect(front[2]).toBeGreaterThan(0);
    expect(front[1]).toBeGreaterThan(0);
  });

  it("turns the light with the eye, so every side keeps its lit faces", () => {
    const sun = lightAt(15.5, false).dir;
    const moon = lightAt(22, true).dir;
    for (const dir of [sun, moon]) {
      const same = planLight(dir, 0, [0, 0, 0]);
      same.forEach((v, i) => expect(v).toBeCloseTo(dir[i] ?? 0, 9));
      for (const turn of [90, 165, 210]) {
        const lit = planLight(dir, turn, [0, 0, 0]);
        const eye = planEye(turn, planReach(), [0, 0, 0]);
        const front = planEye(0, planReach(), [0, 0, 0]);
        // The light stands at the same angle to the eye as it does at 0.
        const at = (l: readonly number[], e: readonly number[]) =>
          (l[0] ?? 0) * (e[0] ?? 0) + (l[2] ?? 0) * (e[2] ?? 0);
        expect(at(lit, eye)).toBeCloseTo(at(dir, front), 6);
        expect(lit[1]).toBeCloseTo(dir[1], 9);
      }
    }
  });

  it("draws the live plan's own picture, from any turn", () => {
    const sources = planSources([
      { id: "languages", items: ["a", "b", "c", "d"] },
      { id: "frontend", items: Array.from({ length: 20 }, (_, i) => `f${i}`) },
    ]);
    expect(sources.map((s) => s.stack)).toEqual([4, 20]);
    for (const turn of [0, 180]) {
      const drawn = planDrawing(sources, turn);
      expect(drawn.turn).toBe(turn);
      expect(drawn.drawing.width).toBe(drawn.drawing.height);
      expect(drawn.drawing.stones).toHaveLength(2);
      expect(drawn.drawing.horizon).toBe(0);
      expect(drawn.rings).toHaveLength(2);
      expect(drawn.drawing.focus).toBeNull();
    }
    // The far side is a different picture, not the near side turned over.
    expect(planDrawing(sources, 180).drawing.stones[0]?.outline).not.toBe(
      planDrawing(sources, 0).drawing.stones[0]?.outline
    );
  });

  it("draws the plan under the hour's light, as the live plan is lit", () => {
    const sources = planSources([
      { id: "tooling", items: ["a", "b", "c", "d", "e", "f", "g"] },
    ]);
    const cast = (hour: number, dark = false) =>
      planDrawing(sources, 0, { hour, dark }).drawing.stones[0]?.cast ?? "";
    const reach = (d: string) => {
      const xs = [...d.matchAll(/[ML](-?[\d.]+) /g)].map((m) => Number(m[1]));
      return Math.max(...xs) - Math.min(...xs);
    };
    // Long at five, short at noon; the poster's afternoon by default.
    expect(reach(cast(17))).toBeGreaterThan(reach(cast(12)) * 1.3);
    expect(cast(15.5)).toBe(planDrawing(sources, 0).drawing.stones[0]?.cast);
    expect(cast(21, true)).not.toBe(cast(21));
    expect(planDrawing(sources, 0, { hour: 7, dark: false }).lit).toBe("sun@7");
    expect(planDrawing(sources, 0).lit).toBe("sun@15.5");
  });

  it("reads the drawn rows as strongly as the live ones at each hour", () => {
    const noon = planRowStrength(12, false);
    expect(noon).toBeLessThan(planRowStrength(9.5, false));
    expect(planRowStrength(9.5, false)).toBeLessThan(
      planRowStrength(17, false)
    );
    expect(noon).toBeGreaterThan(0.4);
    expect(planRowStrength(17, false)).toBeLessThanOrEqual(0.8);
    // By moonlight the drawing's own strokes are paler: raised above 1.
    expect(planRowStrength(21, true)).toBeGreaterThan(1.2);
  });
});
