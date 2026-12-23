import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback/projects";

import {
  BEND,
  bendEnergy,
  bendGain,
  bendMoved,
  isBending,
  onBending,
  setBending,
} from "../chamber/bend";
import { drawChamber, stepPaths } from "../chamber/drawing";
import { chamberModel } from "../chamber/model";
import { restField, ROW_FLOATS } from "../chamber/tracks";
import { collection } from "../collection";

describe("the bend", () => {
  it("pumps with travel, fades on its own and ends at exactly zero", () => {
    let e = bendEnergy(0, 0.1, 1 / 60);
    expect(e).toBeGreaterThan(0.3);
    expect(bendEnergy(0.99, 10, 0)).toBe(1);
    let frames = 0;
    while (e > 0 && frames < 2000) {
      e = bendEnergy(e, 0, 1 / 60);
      frames++;
    }
    expect(e).toBe(0);
    expect(frames).toBeLessThan(400);
  });

  it("tightens under a passing pointer and loosens under a held button", () => {
    expect(bendGain(0.5, false)).toBeCloseTo(0.5 * BEND.tighten);
    expect(bendGain(0.5, true)).toBeLessThan(0);
  });

  it("resteps only when the bend has moved enough to show", () => {
    const last = { gain: 0.5, x: 0, y: 0 };
    expect(bendMoved(0.5, 0, 0, last)).toBe(false);
    expect(bendMoved(0.505, 0.001, 0, last)).toBe(false);
    expect(bendMoved(0.52, 0, 0, last)).toBe(true);
    expect(bendMoved(0.5, 0.02, 0, last)).toBe(true);
    // Reaching zero always resteps, so the tracks come back to rest.
    expect(bendMoved(0, 0, 0, last)).toBe(true);
    expect(bendMoved(0, 0, 0, { gain: 0, x: 0, y: 0 })).toBe(false);
  });

  it("tells the scene when the field is bent", () => {
    const seen: boolean[] = [];
    const off = onBending(() => seen.push(isBending()));
    setBending(true);
    setBending(true);
    setBending(false);
    off();
    setBending(true);
    setBending(false);
    expect(seen).toEqual([true, false]);
  });
});

describe("the still's bend", () => {
  const { sources } = collection(projects);
  const model = chamberModel(sources, "wide");
  const buffer = new Float32Array(model.tracks.length * ROW_FLOATS);

  it("draws the drawing's own track paths at rest (the crosses never bend)", () => {
    const rest: string[] = [];
    stepPaths(model, restField(), buffer, rest);
    const drawn = drawChamber(model);
    expect(drawn.tracks.length).toBeGreaterThan(0);
    for (const t of drawn.tracks)
      expect(rest[t.row]).toBe(t.kind === "fiducial" ? "" : t.d);
  });

  it("bends the tracks under the pointer", () => {
    const rest: string[] = [];
    stepPaths(model, restField(), buffer, rest);
    const field = restField();
    field.gain = BEND.tighten;
    const bent: string[] = [];
    stepPaths(model, field, buffer, bent);
    expect(bent.some((d, i) => d !== rest[i])).toBe(true);
  });
});
