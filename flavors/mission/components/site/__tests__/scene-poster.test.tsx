import { readFileSync } from "node:fs";
import { flightPlan } from "@/flavors/mission/lib/flight";
import { boardFor, type SceneRoute } from "@/flavors/mission/lib/scene/poses";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { experience } from "@/content/fallback/experience";
import { projects } from "@/content/fallback/projects";

import { ScenePoster } from "../scene-poster";

const css = readFileSync(
  new URL("../../../styles.css", import.meta.url),
  "utf8"
).replace(/\/\*[\s\S]*?\*\//g, "");

/** The declarations of every innermost rule that targets exactly `selector`. */
function declarations(selector: string): string {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selectors = ""]) =>
      selectors
        .split(",")
        .map((s) => s.trim())
        .includes(selector)
    )
    .map(([, , body = ""]) => body)
    .join(";");
}

const board = boardFor(flightPlan(experience, projects, new Date(2026, 8, 27)));

describe("scene poster", () => {
  it("fills the craft and the site dot without a stroke", () => {
    // A stroke on these would be one user unit in a 3.84-unit view.
    expect(declarations(".globe .st")).toMatch(/stroke:\s*none/);
    expect(declarations(".globe .st")).toMatch(/fill:\s*var\(--color-signal\)/);
  });

  it("strokes only the non-scaling ring", () => {
    expect(declarations(".globe .st .rg")).toMatch(/fill:\s*none/);
    const routes: SceneRoute[] = ["home", "resume"];
    for (const route of routes) {
      const html = renderToStaticMarkup(
        <ScenePoster route={route} board={board} />
      );
      const rings = html.match(/<circle class="rg"[^>]*>/g) ?? [];
      for (const ring of rings) {
        expect(ring).toContain('vector-effect="non-scaling-stroke"');
      }
      // Every stroked element in the drawing is non-scaling.
      const stroked =
        html.match(/<(path|circle)[^>]*class="(gr|lb|ob[^"]*|rg)"[^>]*>/g) ??
        [];
      expect(stroked.length).toBeGreaterThan(0);
      for (const el of stroked) {
        expect(el).toContain('vector-effect="non-scaling-stroke"');
      }
    }
  });
});
