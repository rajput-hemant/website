import {
  DEPTH_BANDS,
  depthBand,
  depthSlices,
  drawChamber,
} from "@/flavors/fiducial/lib/chamber/drawing";
import {
  chamberEvents,
  type EventSource,
} from "@/flavors/fiducial/lib/chamber/events";
import {
  chamberModel,
  filmNumbers,
} from "@/flavors/fiducial/lib/chamber/model";
import { viewPath, viewPoint } from "@/flavors/fiducial/lib/chamber/recon-view";
import {
  formatMomentum,
  MEV_PER_UNIT,
  RECON_HEIGHT,
  RECON_WIDTH,
  reconstruct,
  restep,
  sectionTracks,
  trackTools,
} from "@/flavors/fiducial/lib/chamber/reconstruction";
import { collection } from "@/flavors/fiducial/lib/collection";
import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback/projects";

const source = (
  slug: string,
  status = "maintained",
  stack = 4,
  featured = false
): EventSource => ({ slug, name: slug, status, year: 2023, stack, featured });

const NUMBER = /^-?\d+(\.\d+)?$/;

/** Every coordinate in an SVG path of M and L commands. */
function coords(d: string): number[] {
  return d
    .split(/[ML ]/)
    .filter((part) => part !== "")
    .map(Number);
}

describe("sectionTracks", () => {
  it("gives each section its own track while there are enough", () => {
    expect(sectionTracks(2, 6)).toEqual([0, 1]);
    expect(sectionTracks(6, 6)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("keeps the reading order when sections outnumber tracks", () => {
    const map = sectionTracks(9, 4);
    expect(map).toHaveLength(9);
    expect([...map].sort((a, b) => a - b)).toEqual(map);
    expect(Math.max(...map)).toBeLessThan(4);
    expect(new Set(map).size).toBe(4);
  });

  it("copes with nothing to place and odd counts", () => {
    expect(sectionTracks(0, 4)).toEqual([]);
    expect(sectionTracks(3, 0)).toEqual([0, 0, 0]);
    expect(sectionTracks(-2, 4)).toEqual([]);
  });
});

describe("trackTools", () => {
  it("deals every tool to exactly one prong", () => {
    const stack = ["a", "b", "c", "d", "e", "f", "g", "h"];
    const dealt = trackTools(stack, 6);
    expect(dealt).toHaveLength(6);
    expect(dealt.flat().sort()).toEqual(stack);
    expect(dealt[0]).toEqual(["a", "g"]);
  });

  it("leaves prongs empty when no tools are named", () => {
    expect(trackTools([], 2)).toEqual([[], []]);
  });
});

describe("formatMomentum", () => {
  it("writes MeV/c to the nearest 5 and GeV/c from 1000", () => {
    expect(formatMomentum(412)).toBe("410 MeV/c");
    expect(formatMomentum(1840)).toBe("1.84 GeV/c");
  });
});

describe("restep", () => {
  const c = collection(projects);

  it("gives the reconstruction's own points in a field at rest", () => {
    for (const event of c.events) {
      const r = reconstruct(event);
      const rest = restep(event, { gain: 0, px: 0, py: 0, sigma: 0.6 });
      expect(rest.tracks).toEqual(r.tracks.map((t) => t.points));
      expect(rest.beam).toEqual(r.beam);
      expect(rest.marks).toEqual(r.marks);
    }
  });

  it("tightens the tracks under a bend and keeps their count", () => {
    const event = c.events[0];
    if (!event) throw new Error("no event");
    const r = reconstruct(event);
    const bent = restep(event, { gain: 1.7, px: 0, py: 0, sigma: 0.6 });
    expect(bent.tracks).toHaveLength(r.tracks.length);
    expect(bent.tracks).not.toEqual(r.tracks.map((t) => t.points));
  });
});

describe("reconstruct", () => {
  const c = collection(projects);

  it("measures one track per prong, and a V for a featured project", () => {
    for (const event of c.events) {
      const r = reconstruct(event);
      const prongs = r.tracks.filter((t) => t.kind === "prong");
      const vee = r.tracks.filter((t) => t.kind === "vee");
      expect(prongs).toHaveLength(event.prongs);
      expect(vee).toHaveLength(event.vee ? 2 : 0);
      expect(prongs.map((t) => t.label)).toEqual(
        prongs.map((_, i) => String(i + 1))
      );
      expect(new Set(r.tracks.map((t) => t.id)).size).toBe(r.tracks.length);
      // Charge is kept: two more positives than negatives among the prongs.
      const charge = prongs.reduce((sum, t) => sum + t.charge, 0);
      expect(charge).toBe(2);
    }
  });

  it("reads momentum from the curvature in the field", () => {
    const event = c.events[0];
    if (!event) throw new Error("no sample event");
    for (const t of reconstruct(event).tracks) {
      expect(t.momentum).toBeCloseTo(t.radius * MEV_PER_UNIT, 6);
      expect(t.momentum).toBeGreaterThan(0);
      expect(t.length).toBeGreaterThan(0);
      expect(Math.abs(t.depth)).toBeLessThanOrEqual(1.01);
    }
  });

  it("is the same every time for the same event", () => {
    const event = c.events[1];
    if (!event) throw new Error("no sample event");
    expect(reconstruct(event)).toEqual(reconstruct(event));
  });

  it("fits every camera's drawing inside the frame", () => {
    for (const event of c.events) {
      const r = reconstruct(event);
      for (const v of [r.centre, r.stereo["1"], r.stereo["3"]]) {
        expect(v.tracks).toHaveLength(r.tracks.length);
        expect(coords(v.beam).every(Number.isFinite)).toBe(true);
        // The beam comes in from off the frame; every measured track fits.
        const all = v.tracks.flatMap((t) => coords(t.d));
        for (const n of all) {
          expect(Number.isFinite(n)).toBe(true);
          expect(n).toBeGreaterThan(-1);
          expect(n).toBeLessThan(RECON_WIDTH + 1);
        }
        for (const t of v.tracks) {
          expect(t.tip[0]).toBeGreaterThanOrEqual(0);
          expect(t.tip[0]).toBeLessThanOrEqual(RECON_WIDTH);
          expect(t.tip[1]).toBeGreaterThanOrEqual(0);
          expect(t.tip[1]).toBeLessThanOrEqual(RECON_HEIGHT);
          expect(String(t.tip[0])).toMatch(NUMBER);
        }
      }
    }
  });

  it("draws the same paths on the page as on the server", () => {
    const event = c.events[3];
    if (!event) throw new Error("no sample event");
    const r = reconstruct(event);
    expect(r.tracks.map((t) => viewPath(r.fit, 0, t.points))).toEqual(
      r.centre.tracks.map((t) => t.d)
    );
  });

  it("keeps the vertex still while the camera moves", () => {
    const event = c.events[2];
    if (!event) throw new Error("no sample event");
    const r = reconstruct(event);
    expect(viewPoint(r.fit, -0.34, 0, 0, 0)).toEqual(
      viewPoint(r.fit, 0.34, 0, 0, 0)
    );
    // Depth shows as parallax: tracks move between the stereo cameras.
    expect(r.stereo["1"].tracks.map((t) => t.d)).not.toEqual(
      r.stereo["3"].tracks.map((t) => t.d)
    );
  });

  it("handles every regime and the smallest and largest events", () => {
    const sources = [
      source("a", "active", 0),
      source("b", "wip", 3, true),
      source("c", "archived", 20, true),
      source("d", "lost", 7),
    ];
    for (const event of chamberEvents(sources)) {
      const r = reconstruct(event);
      expect(r.tracks.length).toBe(event.prongs + (event.vee ? 2 : 0));
    }
  });
});

describe("depthBand", () => {
  it("puts every drawn track in one of the five layers", () => {
    const drawing = drawChamber(
      chamberModel(collection(projects).sources, "wide")
    );
    const bands = new Set(drawing.tracks.map(depthBand));
    for (const band of bands) expect(DEPTH_BANDS).toContain(band);
    expect(bands.has("back")).toBe(true);
    expect(bands.has("front")).toBe(true);
  });

  it("splits the passing beams by depth and keeps events whole", () => {
    expect(depthBand({ kind: "beam", depth: -0.5, event: -1 })).toBe("far");
    expect(depthBand({ kind: "delta", depth: 0, event: -1 })).toBe("mid");
    expect(depthBand({ kind: "beam", depth: 0.4, event: -1 })).toBe("near");
    expect(depthBand({ kind: "prong", depth: 0.6, event: 2 })).toBe("mid");
    expect(depthBand({ kind: "fiducial", depth: -1, event: -1 })).toBe("back");
  });
});

describe("depthSlices", () => {
  const model = chamberModel(collection(projects).sources, "wide");

  it("cuts the tracks through the depth, back glass to front", () => {
    const slices = depthSlices(model, 9);
    expect(slices.map((s) => s.depth)).toEqual(
      Array.from({ length: 9 }, (_, k) => (k / 8) * 2 - 1)
    );
    const runs = slices.flatMap((s) => s.runs);
    expect(runs.length).toBeGreaterThan(0);
    for (const run of runs) {
      expect(run.d.startsWith("M")).toBe(true);
      expect(run.kind).not.toBe("fiducial");
    }
    // More than one slice is used: the tracks have depth.
    expect(slices.filter((s) => s.runs.length > 0).length).toBeGreaterThan(2);
  });

  it("starts every event's tracks at its vertex's slice, the middle", () => {
    const slices = depthSlices(model, 9);
    const drawing = drawChamber(model);
    for (const label of drawing.labels) {
      const starts = slices
        .flatMap((s, k) => s.runs.map((run) => ({ run, k })))
        .filter(({ run }) => run.event === label.index)
        .filter(({ run }) => {
          const [x, y] = run.d.slice(1).split(/[ L]/).map(Number);
          return Math.hypot((x ?? 0) - label.vx, (y ?? 0) - label.vy) < 1.5;
        });
      for (const { k } of starts) expect(k).toBe(4);
    }
  });
});

describe("filmNumbers", () => {
  it("matches the plate's own roll and frame", () => {
    const { sources } = collection(projects);
    const model = chamberModel(sources, "wide");
    expect(filmNumbers(sources)).toEqual({
      roll: model.roll,
      picture: model.picture,
    });
  });
});
