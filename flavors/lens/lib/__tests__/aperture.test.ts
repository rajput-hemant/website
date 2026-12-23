import { formFor, indexForm, type Form } from "@/flavors/lens/lib/optics";
import {
  BENCH_ASPECT_MIN,
  boxInside,
  CLEAR,
  fits,
  fitTitle,
  GLASS_MAG,
  GLASS_RADIUS,
  lineWidth,
  restPoses,
  silhouette,
  stretchLimit,
  titleBox,
} from "@/flavors/lens/lib/scene/aperture";
import { GLASS_SHARE } from "@/flavors/lens/lib/scene/pose";
import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback";

/*
 * Benches as the browser lays them out (CSS px), measured at each
 * breakpoint: the home bench, a project's specimen window and the 404's
 * empty rack. The plate's side padding is 1.5rem at most.
 */
const BENCHES: Record<string, [number, number][]> = {
  index: [
    [380, 380],
    [544, 544],
    [1014, 688],
    [1270, 720],
    [1430, 820],
  ],
  project: [
    [380, 237],
    [696, 298],
    [936, 401],
    [1175, 504],
    [1325, 568],
  ],
  notfound: [
    [308, 192],
    [664, 415],
    [423, 265],
    [663, 414],
    [813, 508],
  ],
};

/* Titles the browser set, with their measured widths in em (Geist Light at -0.045em). */
const MEASURED: [string, number][] = [
  ["Hemant Rajput", 6.16],
  ["Calculator", 4.17],
  ["Infinitunes", 4.22],
  ["leetcode", 3.55],
  ["JioSaavn API", 5.39],
  ["JioSaavn API (Rust)", 7.9],
  ["Lipi", 1.38],
  ["rajputhemant.me", 6.97],
  ["Three.js Journey", 6.64],
  ["ShellAI", 2.84],
  ["404", 1.72],
];

type Case = { route: string; title: string; form: Form };

const cases: Case[] = [
  { route: "index", title: "Hemant Rajput", form: indexForm },
  { route: "notfound", title: "404", form: indexForm },
  ...projects.flatMap((project) =>
    ["project", "index"].map((route) => ({
      route,
      title: project.name,
      form: formFor(project.slug),
    }))
  ),
  // Harder than any real title: one long word, and a long phrase.
  {
    route: "project",
    title: "Supercalifragilistic",
    form: formFor("prism-test"),
  },
  {
    route: "project",
    title: "A rather long project name",
    form: formFor("long"),
  },
];

describe("lens aperture", () => {
  it("never counts a title narrower than the browser sets it", () => {
    for (const [title, em] of MEASURED) {
      expect(lineWidth(title)).toBeGreaterThanOrEqual(em);
    }
  });

  it("sets every title whole inside the glass's clear aperture, at every pose it rests or leans in", () => {
    for (const { route, title, form } of cases) {
      const fit = fitTitle(title, form, route);
      expect(fit.lines.join(" ")).toBe(title);
      expect(fit.size).toBeGreaterThan(2);
      expect(
        fits(
          fit.lines,
          fit.size,
          form,
          fit.stretch,
          restPoses(route, form.twist)
        )
      ).toBe(true);
    }
  });

  it("keeps the title off the rim at every breakpoint, and the glass on the bench", () => {
    for (const { route, title, form } of cases) {
      const fit = fitTitle(title, form, route);
      for (const [width, height] of BENCHES[route] ?? []) {
        const cqmin = Math.min(width, height) / 100;
        const radius = GLASS_RADIUS * cqmin;
        // The glass, stretched, fits the bench inside its padding.
        expect(2 * radius * fit.stretch).toBeLessThanOrEqual(width - 2 * 16);
        expect(2 * radius).toBeLessThan(height);
        // The magnified title, in px, inside the clear part of the outline.
        const em = fit.size * cqmin;
        const halfW =
          (Math.max(...fit.lines.map(lineWidth)) * em * GLASS_MAG) / 2;
        const halfH = ((1.3 + (fit.lines.length - 1)) * em * GLASS_MAG) / 2;
        for (const pose of restPoses(route, form.twist)) {
          const clear = silhouette(form, fit.stretch, pose, CLEAR).map(
            ([x, y]): [number, number] => [x * radius, y * radius]
          );
          expect(boxInside(clear, halfW, halfH)).toBe(true);
        }
      }
    }
  });

  it("would catch a title across the rim", () => {
    const form = formFor("calculator");
    const fit = fitTitle("Calculator", form, "project");
    const poses = restPoses("project", form.twist);
    expect(fits(fit.lines, fit.size * 1.3, form, fit.stretch, poses)).toBe(
      false
    );
    expect(fits(fit.lines, fit.size, form, 1, poses)).toBe(false);
  });

  it("stretches the glass for a long title and keeps a short one round", () => {
    const short = fitTitle("Lipi", formFor("lipi"), "project");
    const long = fitTitle(
      "rajputhemant.me",
      formFor("rajputhemant-me"),
      "project"
    );
    expect(long.stretch).toBeGreaterThan(short.stretch);
    expect(long.stretch).toBeLessThanOrEqual(stretchLimit("project"));
    // A phrase may break at a space; a word never does.
    expect(fitTitle("Hemant Rajput", indexForm, "index").lines).toHaveLength(2);
    expect(long.lines).toEqual(["rajputhemant.me"]);
  });

  it("caps the stretch by the narrowest bench on each route", () => {
    for (const route of Object.keys(BENCH_ASPECT_MIN)) {
      const [width, height] = (BENCHES[route] ?? []).reduce<[number, number]>(
        (narrowest, bench) =>
          bench[0] / bench[1] < narrowest[0] / narrowest[1] ? bench : narrowest,
        [Infinity, 1]
      );
      expect(width / height).toBeGreaterThanOrEqual(
        BENCH_ASPECT_MIN[route] ?? 1
      );
      expect(
        stretchLimit(route) * GLASS_SHARE * Math.min(width, height)
      ).toBeLessThan(width);
    }
  });

  it("measures the title box in glass radii", () => {
    const box = titleBox(["ab"], GLASS_RADIUS);
    expect(box.halfH).toBeCloseTo((1.3 * GLASS_MAG) / 2);
    expect(box.halfW).toBeCloseTo((lineWidth("ab") * GLASS_MAG) / 2);
  });
});
