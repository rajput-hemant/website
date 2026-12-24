import {
  cloudItem,
  decodeBoard,
  encodeBoard,
  itemCloud,
} from "@/flavors/nephele/lib/atlas/board";
import {
  abbreviation,
  boxOf,
  classification,
  cloudFor,
  cloudsFor,
  extentOf,
  genusOf,
  km,
  latestYear,
  MAX_PUFFS,
  noteOf,
  plateOf,
  reachX,
  reachY,
  roman,
  speciesOf,
  type CloudSource,
  type Genus,
} from "@/flavors/nephele/lib/atlas/cloud";
import {
  ASPECT,
  axisFor,
  fitCloud,
  frameWidth,
  labelsFor,
  LETTER,
  placeLabels,
  riseOf,
  SCALE_STRIP,
  toU,
  toV,
  type Anchor,
  type Shape,
} from "@/flavors/nephele/lib/atlas/frame";
import {
  acrossLight,
  clockText,
  lightAt,
} from "@/flavors/nephele/lib/atlas/light";
import {
  bakeVolume,
  densityAt,
  GRID,
  NOISE,
  noiseVolume,
  VOXELS,
} from "@/flavors/nephele/lib/atlas/volume";
import { collection } from "@/flavors/nephele/lib/collection";
import { describe, expect, it } from "vitest";

import { projects as fallbackProjects } from "@/content/fallback/projects";

const source = (over: Partial<CloudSource> = {}): CloudSource => ({
  slug: "alpha",
  name: "Alpha",
  status: "active",
  year: 2023,
  stack: 3,
  featured: false,
  ...over,
});

const SHAPES: Shape[] = ["wide", "tall", "plate"];

/** A spread of projects across every genus, species and size. */
const spread: CloudSource[] = [];
for (const status of ["active", "wip", "maintained", "archived", "odd"]) {
  for (const stack of [0, 3, 8]) {
    for (const year of [2025, 2021, null]) {
      for (const featured of [false, true]) {
        spread.push(
          source({
            slug: `${status}-${stack}-${year ?? "u"}-${featured ? "f" : "n"}`,
            status,
            stack,
            year,
            featured,
          })
        );
      }
    }
  }
}

describe("classification", () => {
  it("reads the genus from the status, and a featured project towers", () => {
    expect(genusOf("active", false)).toBe("cumulus");
    expect(genusOf("wip", false)).toBe("altocumulus");
    expect(genusOf("maintained", false)).toBe("stratocumulus");
    expect(genusOf("archived", false)).toBe("cirrus");
    expect(genusOf("unheard-of", false)).toBe("stratus");
    expect(genusOf("archived", true)).toBe("cirrus");
    expect(genusOf("maintained", true)).toBe("cumulus");
    expect(genusOf("active", true)).toBe("cumulonimbus");
    expect(genusOf("wip", true)).toBe("cumulonimbus");
  });

  it("reads the species from the stack", () => {
    expect(speciesOf("cumulus", 1)).toBe("humilis");
    expect(speciesOf("cumulus", 4)).toBe("mediocris");
    expect(speciesOf("cumulus", 9)).toBe("congestus");
    expect(speciesOf("cirrus", 3)).toBe("uncinus");
    expect(speciesOf("cumulonimbus", 7)).toBe("capillatus");
    expect(speciesOf("altocumulus", Number.NaN)).toBe("stratiformis");
  });

  it("grows the extent with the years", () => {
    const genera: Genus[] = [
      "cumulus",
      "cumulonimbus",
      "altocumulus",
      "stratocumulus",
      "cirrus",
      "stratus",
    ];
    for (const g of genera) {
      expect(extentOf(g, 5)).toBeGreaterThan(extentOf(g, 1));
    }
  });

  it("abbreviates as an observer's register does", () => {
    const c = cloudFor(source({ stack: 4 }), 0, 2025);
    expect(abbreviation(c)).toBe("Cu med.");
    expect(classification(c)).toBe("Cumulus mediocris");
    expect(km(0.94)).toBe("0.9 km");
    expect(roman(14)).toBe("XIV");
    expect(plateOf(0)).toBe("I");
  });
});

describe("clouds", () => {
  it("are deterministic", () => {
    expect(cloudFor(source(), 2, 2025)).toEqual(cloudFor(source(), 2, 2025));
    const a = cloudFor(source({ slug: "a" }), 0, 2025);
    const b = cloudFor(source({ slug: "b" }), 0, 2025);
    expect(a.puffs).not.toEqual(b.puffs);
  });

  it("have masses within the budget, inside their box, at their étage", () => {
    for (const s of spread) {
      const c = cloudFor(s, 0, latestYear(spread));
      expect(c.puffs.length).toBeGreaterThan(0);
      expect(c.puffs.length).toBeLessThanOrEqual(MAX_PUFFS);
      expect(c.top).toBeGreaterThan(c.base);
      for (const p of c.puffs) {
        expect(p.x - reachX(p)).toBeGreaterThanOrEqual(c.box.x0);
        expect(p.x + reachX(p)).toBeLessThanOrEqual(c.box.x1);
        expect(p.y - reachY(p)).toBeGreaterThanOrEqual(c.box.y0);
        expect(p.y + reachY(p)).toBeLessThanOrEqual(c.box.y1);
        expect(Number.isFinite(p.x + p.y + p.z + p.rx + p.ry + p.rz)).toBe(
          true
        );
      }
      if (c.genus === "cirrus") expect(c.base).toBeGreaterThan(6);
      if (c.genus === "cumulonimbus") expect(c.top).toBeGreaterThan(8.5);
      if (c.genus === "stratus") expect(c.top).toBeLessThan(1.5);
    }
  });

  it("give a storm a leaning tower, a broad base and an anvil spread downwind, never mirrored", () => {
    for (const stack of [1, 7]) {
      for (const slug of ["lipi", "storm", "a", "b", "c"]) {
        const c = cloudFor(
          source({ slug, status: "wip", featured: true, stack }),
          0,
          2025
        );
        expect(c.genus).toBe("cumulonimbus");
        const left = (ps: typeof c.puffs) =>
          Math.min(...ps.map((p) => p.x - reachX(p)));
        const right = (ps: typeof c.puffs) =>
          Math.max(...ps.map((p) => p.x + reachX(p)));
        const mid = (ps: typeof c.puffs) => (left(ps) + right(ps)) / 2;
        // The anvil: masses near the top, wider than the broad tower and base.
        const high = c.puffs.filter((p) => p.y > c.top - 3);
        const low = c.puffs.filter((p) => p.y + reachY(p) < c.top - 3.6);
        const a0 = left(high);
        const a1 = right(high);
        const t0 = left(low);
        const t1 = right(low);
        expect(a1 - a0).toBeGreaterThan((t1 - t0) * 1.25);
        // It spreads mostly downwind: what reaches past the tower downwind
        // is several times what overhangs it upwind.
        expect(a1 - t1).toBeGreaterThan(Math.max(0.5, (t0 - a0) * 3));
        // The tower leans downwind: its upper heads stand downwind of its root.
        const root = c.puffs.filter((p) => p.y < c.base + 1.4);
        const upper = c.puffs.filter(
          (p) => p.y > c.base + 4 && p.y < c.top - 3 && !p.fibrous
        );
        expect(mid(upper) - mid(root)).toBeGreaterThan(c.extent * 0.18);
        // The base is broad: wider than the tower's upper heads.
        expect(right(root) - left(root)).toBeGreaterThan(
          right(upper) - left(upper)
        );
        // The overshooting dome is the summit, off the anvil's middle and
        // upwind of it.
        const dome = [...c.puffs].sort(
          (p, q) => q.y + reachY(q) - (p.y + reachY(p))
        )[0];
        expect(dome).toBeDefined();
        if (dome) {
          expect(dome.x).toBeLessThan((a0 + a1) / 2 - (a1 - a0) * 0.15);
        }
        // Thick over the tower, thinner downwind: not a flat plate.
        const thick = (x: number) =>
          Math.max(
            0,
            ...high
              .filter((p) => Math.abs(p.x - x) < p.rx * 0.5)
              .map((p) => reachY(p) * 2)
          );
        expect(thick(mid(upper))).toBeGreaterThan(2.2);
        // A slab to its end, never a spike: the last lens before the
        // fibres is still about a kilometre deep.
        const lenses = high.filter((p) => !p.fibrous && p.ry < 2);
        const end = [...lenses].sort((p, q) => q.x - p.x)[0];
        expect((end?.ry ?? 0) * 2).toBeGreaterThan(1.1);
        // Never much wider than tall, so a plate can draw it large.
        expect(c.box.x1 - c.box.x0).toBeLessThan((c.box.y1 - c.box.y0) * 1.7);
        expect(thick(mid(upper))).toBeGreaterThan(thick(a1 - 0.5) * 1.5);
        // Its downwind edge is fibrous; capillatus frays most.
        const fibres = c.puffs.filter((p) => p.fibrous);
        expect(fibres.length).toBeGreaterThanOrEqual(stack > 4 ? 4 : 3);
        for (const f of fibres) expect(f.x).toBeGreaterThan(t1 - 0.5);
        expect(c.puffs.length).toBeLessThanOrEqual(MAX_PUFFS);
      }
    }
  });

  it("survive odd data", () => {
    const odd = [
      source({ slug: "", name: "" }),
      source({ slug: "", name: "" }),
      source({ slug: "云-☁️-ñ", stack: Number.NaN, year: Number.NaN }),
      source({ slug: "x", stack: -4, year: 1066 }),
      source({ slug: "y", stack: 1e9, year: 99999 }),
    ];
    const clouds = cloudsFor(odd);
    expect(clouds).toHaveLength(5);
    // Two plates without a slug are still two clouds, each its own.
    expect(clouds[0]?.puffs).not.toEqual(clouds[1]?.puffs);
    expect(clouds[3]?.year).toBeNull();
    expect(clouds[4]?.years).toBe(2);
    expect(cloudsFor([])).toEqual([]);
    expect(boxOf([]).x1).toBeGreaterThan(boxOf([]).x0);
  });

  it("reads the sample projects", () => {
    const c = collection(fallbackProjects);
    expect(c.clouds.length).toBe(fallbackProjects.length);
    expect(c.plates.every((p) => p.href.startsWith("/projects/"))).toBe(true);
  });
});

describe("frames", () => {
  it("fit every cloud whole in every frame, clear of the scale", () => {
    for (const s of spread) {
      const c = cloudFor(s, 0, 2025);
      for (const shape of SHAPES) {
        const f = fitCloud(c, shape);
        expect(f.w / f.h).toBeCloseTo(ASPECT[shape]);
        const u0 = toU(f, c.box.x0);
        const u1 = toU(f, c.box.x1);
        const v0 = toV(f, c.box.y1);
        const v1 = toV(f, c.box.y0);
        expect(u0).toBeGreaterThan(f.w * SCALE_STRIP[shape]);
        expect(u1).toBeLessThan(f.w * 0.93);
        expect(v0).toBeGreaterThan(f.h * 0.1);
        expect(v1).toBeLessThan(f.h * 0.9);
        // Nothing is a speck: the cloud fills the frame one way or the other.
        expect(Math.max((u1 - u0) / f.w, (v1 - v0) / f.h)).toBeGreaterThan(0.6);
      }
    }
  });
});

describe("labels", () => {
  const check = (
    labels: ReturnType<typeof placeLabels>,
    anchors: readonly Anchor[],
    w: number,
    h: number,
    d: number
  ) => {
    for (const [i, l] of labels.entries()) {
      expect(l.x - d / 2).toBeGreaterThanOrEqual(0);
      expect(l.x + d / 2).toBeLessThanOrEqual(w);
      expect(l.y - d / 2).toBeGreaterThanOrEqual(0);
      expect(l.y + d / 2).toBeLessThanOrEqual(h);
      for (const [j, m] of labels.entries()) {
        if (i !== j) {
          expect(Math.hypot(l.x - m.x, l.y - m.y)).toBeGreaterThanOrEqual(d);
        }
      }
      const own = Math.hypot(l.x - l.ax, l.y - l.ay);
      for (const a of anchors) {
        if (a.letter === l.letter) continue;
        // Nearer its own part than any other, by a clear margin.
        expect(Math.hypot(l.x - a.x, l.y - a.y)).toBeGreaterThan(own * 1.2);
      }
    }
  };

  it("never sit nearer another part than their own, in any frame", () => {
    for (const s of spread) {
      const c = cloudFor(s, 0, 2025);
      for (const shape of SHAPES) {
        const labels = labelsFor(c, shape);
        const f = fitCloud(c, shape);
        expect(labels.map((l) => l.letter)).toEqual(["a", "b", "c"]);
        const anchors = labels.map((l) => ({
          letter: l.letter,
          x: l.ax,
          y: l.ay,
          prefer: 0,
        }));
        check(labels, anchors, f.w, f.h, LETTER[shape]);
        for (const l of labels) {
          expect(l.x - LETTER[shape] / 2).toBeGreaterThanOrEqual(
            f.w * SCALE_STRIP[shape]
          );
        }
      }
    }
  });

  it("prints a cloud's breadth as drawn, a storm's anvil included", () => {
    for (const c of collection(fallbackProjects).clouds) {
      const reach = c.puffs.map((p) => [p.x - reachX(p), p.x + reachX(p)]);
      const x0 = Math.min(...reach.map(([a = 0]) => a));
      const x1 = Math.max(...reach.map(([, b = 0]) => b));
      expect(c.across).toBeCloseTo(x1 - x0);
      if (c.genus === "cumulonimbus") {
        expect(c.across).toBeGreaterThan(c.extent * 2);
      }
    }
  });

  it("lights a storm from the left at every hour, and says so", () => {
    for (const night of [false, true]) {
      for (let h = 0; h < 24; h += 1.5) {
        const light = acrossLight(lightAt(h, night));
        expect(light.x).toBeLessThan(0);
        expect(light.side).toBeLessThan(-0.15);
        expect(light.glowU).toBeLessThan(0.5);
        expect(Math.hypot(light.x, light.y, light.z)).toBeCloseTo(1);
      }
    }
  });

  it("never set a ring the ground would cut, the storm's ascent included", () => {
    const clouds = [
      ...spread.map((s) => cloudFor(s, 0, 2025)),
      ...collection(fallbackProjects).clouds,
    ];
    for (const c of clouds) {
      for (const shape of SHAPES) {
        const f = fitCloud(c, shape);
        const ground = toV(f, 0);
        if (ground >= f.h) continue;
        for (const l of labelsFor(c, shape)) {
          expect(l.y + LETTER[shape] / 2).toBeLessThanOrEqual(ground + 1e-6);
        }
      }
    }
  });

  it("hold apart for crowded, collinear and ringed anchors", () => {
    const d = 40;
    const crowded: Anchor[] = [
      { letter: "a", x: 500, y: 500, prefer: 0 },
      { letter: "b", x: 520, y: 505, prefer: 0 },
      { letter: "c", x: 510, y: 530, prefer: 0 },
    ];
    const collinear: Anchor[] = [0, 1, 2].map((i) => ({
      letter: "abc"[i] ?? "a",
      x: 300 + i * 60,
      y: 500,
      prefer: -Math.PI / 2,
    }));
    const ringed: Anchor[] = [0, 1, 2].map((i) => ({
      letter: "abc"[i] ?? "a",
      x: 500 + Math.cos((i / 3) * Math.PI * 2) * 70,
      y: 500 + Math.sin((i / 3) * Math.PI * 2) * 70,
      prefer: (i / 3) * Math.PI * 2,
    }));
    for (const anchors of [crowded, collinear, ringed]) {
      const labels = placeLabels(anchors, 1000, 1000, d);
      check(labels, anchors, 1000, 1000, d);
    }
  });

  it("take their anchor's share of the wind: none at the base, most at the summit", () => {
    const shapes: Shape[] = ["wide", "tall"];
    for (const c of cloudsFor(spread)) {
      for (const shape of shapes) {
        const rises = labelsFor(c, shape).map((l) => riseOf(c, shape, l));
        for (const h of rises) {
          expect(h).toBeGreaterThanOrEqual(0);
          expect(h).toBeLessThanOrEqual(1);
        }
        const [a, b] = rises;
        if (a === undefined || b === undefined) continue;
        // a is the summit and b the base.
        expect(a).toBeGreaterThan(0.75);
        expect(b).toBeLessThan(0.15);
      }
    }
  });

  it("keep out of a keep-out strip", () => {
    const anchors: Anchor[] = [{ letter: "a", x: 60, y: 500, prefer: Math.PI }];
    const [l] = placeLabels(anchors, 1000, 1000, 40, {
      avoid: [{ x0: 0, y0: 0, x1: 90, y1: 1000 }],
    });
    expect(l?.x).toBeGreaterThan(90 + 20);
  });
});

describe("light", () => {
  it("rises on the left, sets on the right, and stays above the horizon", () => {
    const morning = lightAt(8, false);
    const noon = lightAt(12, false);
    const evening = lightAt(16.5, false);
    expect(morning.x).toBeLessThan(0);
    expect(evening.x).toBeGreaterThan(0);
    expect(noon.elevation).toBeGreaterThan(morning.elevation);
    for (const h of [0, 3, 6, 9, 12, 15, 18, 21, 23.9, Number.NaN, -5, 40]) {
      for (const night of [false, true]) {
        const l = lightAt(h, night);
        expect(l.y).toBeGreaterThan(0.2);
        expect(Math.hypot(l.x, l.y, l.z)).toBeCloseTo(1);
        expect(l.glowU).toBeGreaterThanOrEqual(0);
        expect(l.glowU).toBeLessThanOrEqual(1);
      }
    }
    expect(lightAt(12, true).elevation).toBeLessThan(45);
    expect(clockText(new Date(2026, 0, 1, 7, 5))).toBe("07:05");
  });
});

describe("volume", () => {
  it("bakes density and the light through it", () => {
    const c = cloudFor(source({ stack: 8 }), 0, 2025);
    const out = new Uint8Array(VOXELS * 2);
    const scratch = new Float32Array(VOXELS);
    bakeVolume(c, lightAt(12, false), out, scratch);
    let dense = 0;
    let shaded = 0;
    for (let i = 0; i < VOXELS; i++) {
      if ((out[i * 2] ?? 0) > 128) dense++;
      if ((out[i * 2] ?? 0) > 0 && (out[i * 2 + 1] ?? 255) < 128) shaded++;
    }
    expect(dense).toBeGreaterThan(VOXELS * 0.03);
    expect(shaded).toBeGreaterThan(0);
    // The sunward top is brighter than the deep base.
    const at = (i: number, j: number, k: number) =>
      out[(i + GRID.x * (j + GRID.y * k)) * 2 + 1] ?? 0;
    const mid = Math.floor(GRID.x / 2);
    const z = Math.floor(GRID.z / 2);
    let top = -1;
    let bottom = -1;
    for (let j = GRID.y - 1; j >= 0; j--) {
      if ((out[(mid + GRID.x * (j + GRID.y * z)) * 2] ?? 0) > 60) {
        if (top < 0) top = j;
        bottom = j;
      }
    }
    expect(top).toBeGreaterThan(bottom);
    expect(at(mid, top, z)).toBeGreaterThan(at(mid, bottom, z));
  });

  it("cuts a heaped cloud flat at its base", () => {
    const c = cloudFor(source({ stack: 4 }), 0, 2025);
    expect(densityAt(c, 0, c.base - 0.05, 0)).toBe(0);
  });

  it("makes a tiling noise", () => {
    const n = noiseVolume();
    expect(n.length).toBe(NOISE ** 3);
    expect(Math.max(...n)).toBeGreaterThan(200);
    expect(noiseVolume()).toEqual(n);
  });
});

describe("board", () => {
  it("round-trips and reads anything malformed as an empty sky", () => {
    const sources = [source(), source({ slug: "b", featured: true })];
    const board = decodeBoard(encodeBoard(sources, 1));
    expect(board.focus).toBe(1);
    expect(board.sources[1]?.featured).toBe(true);
    expect(decodeBoard("{").sources).toEqual([]);
    expect(decodeBoard(JSON.stringify({ s: [[1, 2]], f: 9 })).focus).toBe(-1);
    expect(itemCloud(cloudItem(3))).toBe(3);
    expect(itemCloud("figure:3")).toBe(-1);
    expect(itemCloud(null)).toBe(-1);
    expect(frameWidth("wide")).toBe(2000);
  });
});

describe("the altitude axis and the observer's note", () => {
  const clouds = collection(fallbackProjects).clouds;

  it("rules the axis true to the plate's scale, the cloud inside it", () => {
    for (const cloud of clouds) {
      for (const shape of ["wide", "tall", "plate"] satisfies Shape[]) {
        const fit = fitCloud(cloud, shape);
        const axis = axisFor(cloud, shape);
        expect(axis.ticks.length).toBeGreaterThan(2);
        for (const tick of axis.ticks) {
          expect(tick.v).toBeCloseTo(fit.oy - tick.km * fit.scale, 6);
          expect(tick.v).toBeGreaterThanOrEqual(axis.v0 - 1e-6);
          expect(tick.v).toBeLessThanOrEqual(axis.v1 + 1e-6);
          expect(tick.km).toBeGreaterThanOrEqual(0);
        }
        // Heights go up the page: ticks ascend in km as v falls.
        for (let i = 1; i < axis.ticks.length; i++) {
          const prev = axis.ticks[i - 1];
          const tick = axis.ticks[i];
          if (!prev || !tick) continue;
          expect(tick.km).toBeGreaterThan(prev.km);
          expect(tick.v).toBeLessThan(prev.v);
        }
        expect(axis.top).toBeLessThan(axis.base);
        if (axis.ground !== null) {
          expect(axis.ground).toBeGreaterThan(axis.base);
        }
      }
    }
  });

  it("keeps the ground a strip, not a band, under a low cloud", () => {
    for (const cloud of clouds) {
      const fit = fitCloud(cloud, "tall");
      if (cloud.top > 3) continue;
      expect(fit.oy).toBeGreaterThan(fit.h * 0.8);
    }
  });

  it("explains the plate from the project, and says when it grew", () => {
    for (const cloud of clouds) {
      const note = noteOf(cloud);
      expect(note).toMatch(/^Its status reads as /);
      expect(note).not.toMatch(/\u2014/);
      if (cloud.featured && cloud.genus !== "cirrus") {
        expect(note).toContain("Featured, so it grows to");
      }
    }
  });
});
