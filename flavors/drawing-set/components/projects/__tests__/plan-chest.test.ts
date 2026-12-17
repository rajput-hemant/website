import {
  PULL_DISTANCE,
  pullFor,
  releaseAction,
  stepSpring,
  type Spring,
} from "@/flavors/drawing-set/components/projects/drawer-pull";
import {
  fileDrawers,
  openDrawerIndex,
} from "@/flavors/drawing-set/components/projects/plan-chest";
import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback/projects";

describe("fileDrawers", () => {
  it("files every project in exactly one drawer, in register order", () => {
    const drawers = fileDrawers(projects);
    const filed = drawers.flatMap((drawer) => drawer.projects);
    expect(filed).toHaveLength(projects.length);
    expect(new Set(filed.map((p) => p.slug)).size).toBe(projects.length);
    for (const drawer of drawers) {
      expect(drawer.projects.length).toBeGreaterThan(0);
      for (const project of drawer.projects)
        expect(project.status).toBe(drawer.status);
      const order = drawer.projects.map((p) => projects.indexOf(p));
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }
  });

  it("keeps the drawer letters in chest order and leaves out empty drawers", () => {
    const only = projects.filter((p) => p.status === "archived");
    const drawers = fileDrawers(only);
    expect(drawers.map((d) => d.letter)).toEqual(only.length ? ["D"] : []);
    expect(fileDrawers([])).toEqual([]);
  });
});

describe("openDrawerIndex", () => {
  it("opens the fullest drawer, the first on a tie", () => {
    const drawers = fileDrawers(projects);
    const i = openDrawerIndex(drawers);
    const most = Math.max(...drawers.map((d) => d.projects.length));
    expect(drawers[i]?.projects.length).toBe(most);
    expect(drawers.findIndex((d) => d.projects.length === most)).toBe(i);
    expect(openDrawerIndex([])).toBe(0);
  });
});

describe("drawer pull", () => {
  it("maps a drag to a pull with give at both ends", () => {
    expect(pullFor(0)).toBe(0);
    expect(pullFor(PULL_DISTANCE / 2)).toBeCloseTo(0.5);
    expect(pullFor(PULL_DISTANCE)).toBe(1);
    expect(pullFor(PULL_DISTANCE * 10)).toBeLessThan(2);
    expect(pullFor(-PULL_DISTANCE * 10)).toBe(-0.25);
  });

  it("opens past the threshold, closes on a push, else leaves it", () => {
    expect(releaseAction(0.5, false)).toBe(true);
    expect(releaseAction(0.1, false)).toBeNull();
    expect(releaseAction(-0.2, true)).toBe(false);
    expect(releaseAction(0.3, true)).toBeNull();
  });

  it("settles the spring at rest so the frame loop stops", () => {
    const s: Spring = { x: 1, v: 0 };
    let frames = 0;
    while (!stepSpring(s, 0, 1 / 60) && frames < 600) frames++;
    expect(frames).toBeLessThan(120);
    expect(s).toEqual({ x: 0, v: 0 });
  });
});
