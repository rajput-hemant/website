import {
  drawChamber,
  FIGURE_EM,
  overlaps,
  pencilRing,
  placeLabels,
  simplify,
  type Box,
  type Label,
} from "@/flavors/fiducial/lib/chamber/drawing";
import {
  chamberEvents,
  plausibleYear,
  prongsOf,
  regimeOf,
  topology,
  topologyInWords,
  type EventSource,
} from "@/flavors/fiducial/lib/chamber/events";
import {
  frameFor,
  FRAMES,
  plateToChamber,
  project,
  windowDistance,
  type Shape,
} from "@/flavors/fiducial/lib/chamber/frame";
import {
  chamberModel,
  decodeBoard,
  encodeBoard,
  eventItem,
  figureOf,
  itemEvent,
} from "@/flavors/fiducial/lib/chamber/model";
import {
  fieldAt,
  integrate,
  POINTS,
  restField,
  ROW_FLOATS,
  type TrackSpec,
} from "@/flavors/fiducial/lib/chamber/tracks";
import { collection } from "@/flavors/fiducial/lib/collection";
import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback/projects";

const SHAPES: Shape[] = ["wide", "tall"];

const source = (
  slug: string,
  status = "maintained",
  stack = 4,
  featured = false,
  year: number | null = 2023
): EventSource => ({ slug, name: slug, status, year, stack, featured });

const STATUSES = ["active", "wip", "maintained", "archived", "lost"];

/** Many events of every kind, for the crowded cases. */
const many = (n: number) =>
  Array.from({ length: n }, (_, i) =>
    source(
      `p-${i}`,
      STATUSES[i % STATUSES.length],
      i % 9,
      i % 3 === 0,
      2015 + (i % 11)
    )
  );

const boxOf = (l: Label, em: number): Box => {
  const half = (FIGURE_EM * em) / 2;
  return { x0: l.x - half, y0: l.y - half, x1: l.x + half, y1: l.y + half };
};

describe("events from projects", () => {
  it("reads status as a regime and the stack as an even number of prongs", () => {
    expect(regimeOf("active")).toBe("fast");
    expect(regimeOf("wip")).toBe("stopping");
    expect(regimeOf("archived")).toBe("spent");
    expect(regimeOf("anything else")).toBe("steady");
    for (const stack of [-3, 0, 1, 2, 3, 4, 7, 12, 40, Number.NaN]) {
      const n = prongsOf(stack);
      expect(n % 2).toBe(0);
      expect(n).toBeGreaterThanOrEqual(2);
      expect(n).toBeLessThanOrEqual(6);
    }
    expect(prongsOf(3)).toBe(2);
    expect(prongsOf(4)).toBe(4);
  });

  it("names the topology as a scanner would", () => {
    expect(topology({ prongs: 4, vee: true })).toBe("4-prong + V");
    expect(topologyInWords({ prongs: 6, vee: false })).toBe("Six prongs");
    expect(topologyInWords({ prongs: 2, vee: true })).toBe(
      "Two prongs and a V"
    );
  });

  it("drops implausible years and keeps seeds stable", () => {
    expect(plausibleYear(1066)).toBeNull();
    expect(plausibleYear(Number.NaN)).toBeNull();
    expect(plausibleYear(2024.4)).toBe(2024);
    const a = chamberEvents([source("é-ü"), source("")]);
    const b = chamberEvents([source("é-ü"), source("")]);
    expect(a).toEqual(b);
    expect(a[0]?.seed).not.toBe(a[1]?.seed);
  });
});

describe("the frame", () => {
  it("projects the middle of the liquid onto the plate exactly", () => {
    for (const shape of SHAPES) {
      const f = FRAMES[shape];
      expect(project(f, -f.halfW, f.halfH, 0)).toEqual([0, 0]);
      expect(project(f, f.halfW, -f.halfH, 0)).toEqual([f.width, f.height]);
      const back = plateToChamber(f, 0.25, 0.75);
      const p = project(f, back[0], back[1], 0);
      expect(p[0] / f.width).toBeCloseTo(0.25, 6);
      expect(p[1] / f.height).toBeCloseTo(0.75, 6);
      // A slid camera still pins z = 0, and moves the depths against it.
      expect(project(f, 0.3, 0.2, 0, [0, 0], 0.2, 0.1)).toEqual(
        project(f, 0.3, 0.2, 0)
      );
      expect(project(f, 0.3, 0.2, 0.5, [0, 0], 0.2, 0)[0]).not.toBeCloseTo(
        project(f, 0.3, 0.2, 0.5)[0],
        3
      );
    }
    expect(frameFor(2)).toBe(FRAMES.wide);
    expect(frameFor(0.8)).toBe(FRAMES.tall);
  });

  it("knows inside the window from outside", () => {
    const w = FRAMES.wide.window;
    expect(windowDistance(w, w.cx, w.cy)).toBeLessThan(0);
    expect(windowDistance(w, w.cx + w.hx + 0.1, w.cy)).toBeGreaterThan(0);
    // The rounded corner is outside.
    expect(
      windowDistance(w, w.cx + w.hx - 0.01, w.cy + w.hy - 0.01)
    ).toBeGreaterThan(0);
  });
});

describe("stepping tracks", () => {
  const bounds = { hx: 3, hy: 3, hz: 1 };
  const spiral: TrackSpec = {
    kind: "prong",
    event: 0,
    x: 0,
    y: 0,
    z: 0,
    angle: 0,
    dip: 0.05,
    p: 0.12,
    q: -1,
    loss: 0.1,
    length: 4,
    parent: -1,
    at: 0,
  };

  it("winds a slow electron into a spiral and ends it", () => {
    const out = new Float32Array(ROW_FLOATS);
    const n = integrate(spiral, restField(), bounds, out, 0);
    expect(n).toBeGreaterThan(20);
    expect(n).toBeLessThan(POINTS);
    for (const v of out) expect(Number.isFinite(v)).toBe(true);
    // It never strays further than its first radius.
    for (let i = 0; i < n; i++) {
      expect(Math.hypot(out[i * 4] ?? 0, out[i * 4 + 1] ?? 0)).toBeLessThan(
        0.3
      );
    }
    // Points past its end are not alive and do not move.
    const aux = POINTS * 4;
    expect(out[aux + (POINTS - 1) * 4 + 1]).toBe(0);
    expect(out[(POINTS - 1) * 4]).toBe(out[(n - 1) * 4]);
  });

  it("tightens where the pointer strengthens the field", () => {
    const rest = new Float32Array(ROW_FLOATS);
    const bent = new Float32Array(ROW_FLOATS);
    const long = { ...spiral, p: 0.4, loss: 0, length: 1 };
    integrate(long, restField(), bounds, rest, 0);
    integrate(long, { gain: 1.5, px: 0, py: 0, sigma: 0.6 }, bounds, bent, 0);
    const reach = (d: Float32Array) => {
      let m = 0;
      for (let i = 0; i < POINTS; i++)
        m = Math.max(m, Math.hypot(d[i * 4] ?? 0, d[i * 4 + 1] ?? 0));
      return m;
    };
    expect(reach(bent)).toBeLessThan(reach(rest));
    expect(fieldAt(restField(), 1, 1)).toBe(1);
  });

  it("leaves a straight mark straight", () => {
    const out = new Float32Array(ROW_FLOATS);
    const mark: TrackSpec = { ...spiral, q: 0, length: 0.1, kind: "fiducial" };
    integrate(mark, { gain: 2, px: 0, py: 0, sigma: 0.5 }, bounds, out, 0);
    for (let i = 0; i < POINTS; i++) expect(out[i * 4 + 1]).toBe(0);
  });
});

describe("the model", () => {
  it("is deterministic and keeps vertices apart, in the safe band", () => {
    for (const shape of SHAPES) {
      for (const n of [1, 2, 9, 24]) {
        const sources = many(n);
        const a = chamberModel(sources, shape);
        expect(chamberModel(sources, shape)).toEqual(a);
        const { safe } = a.frame;
        for (const v of a.vertices) {
          expect(v.x).toBeGreaterThanOrEqual(safe.x0);
          expect(v.x).toBeLessThanOrEqual(safe.x1);
          expect(v.y).toBeGreaterThanOrEqual(safe.y0);
          expect(v.y).toBeLessThanOrEqual(safe.y1);
        }
        if (n <= 9) {
          a.vertices.forEach((v, i) =>
            a.vertices.slice(i + 1).forEach((w) => {
              expect(Math.hypot(v.x - w.x, v.y - w.y)).toBeGreaterThan(0.2);
            })
          );
        }
      }
    }
  });

  it("puts each event's beam into its own vertex, and its prongs out of it", () => {
    const m = chamberModel(collection(projects).sources, "wide");
    const out = new Float32Array(m.tracks.length * ROW_FLOATS);
    m.tracks.forEach((t, row) => integrate(t, restField(), m.bounds, out, row));
    m.tracks.forEach((t, row) => {
      if (t.event < 0 || t.kind === "delta" || t.kind === "vee") return;
      const v = m.vertices[t.event];
      expect(out[row * ROW_FLOATS]).toBeCloseTo(v?.x ?? NaN, 5);
      expect(out[row * ROW_FLOATS + 1]).toBeCloseTo(v?.y ?? NaN, 5);
    });
    // Parents come before the tracks that start on them.
    m.tracks.forEach((t, row) => expect(t.parent).toBeLessThan(row));
  });

  it("draws an empty chamber, and survives odd data", () => {
    for (const shape of SHAPES) {
      const empty = drawChamber(chamberModel([], shape));
      expect(empty.labels).toEqual([]);
      expect(empty.tracks.length).toBeGreaterThan(0);
      const odd = drawChamber(
        chamberModel(
          [
            source("", "???", -4, true, null),
            source("日本語", "active", 99, false, 99999),
            source("same", "wip", 0),
            source("same", "wip", 0),
          ],
          shape
        )
      );
      expect(odd.labels).toHaveLength(4);
      for (const t of odd.tracks) expect(t.d).not.toMatch(/NaN|Infinity/);
    }
  });

  it("round-trips the board and rejects junk", () => {
    const sources = many(3);
    const board = decodeBoard(encodeBoard(sources, 2));
    expect(board.focus).toBe(2);
    expect(board.sources.map((s) => s.slug)).toEqual(["p-0", "p-1", "p-2"]);
    expect(decodeBoard("{not json")).toEqual({ sources: [], focus: -1 });
    expect(decodeBoard(JSON.stringify({ s: [[1, 2]], f: 7 })).focus).toBe(-1);
    expect(itemEvent(eventItem(4))).toBe(4);
    expect(itemEvent("stone:1")).toBe(-1);
    expect(figureOf(0)).toBe("01");
  });
});

describe("labels", () => {
  const cases: [string, EventSource[]][] = [
    ["the sample projects", collection(projects).sources],
    ["one", many(1)],
    ["two", many(2)],
    ["twelve", many(12)],
  ];

  for (const [name, sources] of cases) {
    for (const shape of SHAPES) {
      it(`sets every figure clear of the others for ${name} (${shape})`, () => {
        const d = drawChamber(chamberModel(sources, shape));
        const f = FRAMES[shape];
        const em = f.em;
        const boxes = d.labels.map((l) => boxOf(l, em));
        boxes.forEach((a, i) =>
          boxes.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false))
        );
        for (const l of d.labels) {
          const box = boxOf(l, em);
          // No figure covers any vertex, its own included.
          for (const other of d.labels) {
            const inside =
              other.vx > box.x0 &&
              other.vx < box.x1 &&
              other.vy > box.y0 &&
              other.vy < box.y1;
            expect(inside).toBe(false);
          }
          // Inside the window.
          for (const [x, y] of [
            [box.x0, box.y0],
            [box.x1, box.y1],
          ]) {
            const p = plateToChamber(
              f,
              (x ?? 0) / f.width,
              (y ?? 0) / f.height
            );
            expect(windowDistance(f.window, p[0], p[1])).toBeLessThan(0);
          }
          // It reads as its own event's: its vertex is the nearest one.
          const own = Math.hypot(l.x - l.vx, l.y - l.vy);
          for (const other of d.labels) {
            if (other.index === l.index) continue;
            expect(Math.hypot(l.x - other.vx, l.y - other.vy)).toBeGreaterThan(
              own
            );
          }
          expect(l.leader[0][0]).not.toBeNaN();
          expect(l.ring).toMatch(/^M/);
        }
      });
    }
  }

  it("moves a figure aside when the preferred place is taken", () => {
    const f = FRAMES.wide;
    const labels = placeLabels(
      [
        [500, 250],
        [500 - 2.6 * f.em, 250 - 2.4 * f.em],
      ],
      [],
      f
    );
    const [a, b] = labels;
    expect(a && b && overlaps(boxOf(a, f.em), boxOf(b, f.em))).toBe(false);
  });

  it("draws a pencil loop that overshoots its start", () => {
    const d = pencilRing(100, 100, 10, 42);
    expect(d.split("L")).toHaveLength(29);
  });

  it("simplifies a straight run to its ends", () => {
    const pts: [number, number][] = Array.from({ length: 20 }, (_, i) => [
      i,
      i * 2,
    ]);
    expect(simplify(pts, 0.1)).toEqual([
      [0, 0],
      [19, 38],
    ]);
  });
});
