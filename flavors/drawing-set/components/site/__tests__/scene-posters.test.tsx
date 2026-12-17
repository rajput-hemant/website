import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { poseDrawing } from "../pose-projection";
import { ScenePoster } from "../scene-posters";

describe("ScenePoster home", () => {
  it("draws the live scene's ensemble: the table and the eight-drawer chest, none pulled (H3)", () => {
    const html = renderToStaticMarkup(<ScenePoster route="home" />);
    const polygons = html.match(/<polygon/g)?.length ?? 0;
    // Every visible face of every box the pose projects, and nothing else.
    expect(polygons).toBe(poseDrawing("home").faces.length);
    expect(polygons).toBeGreaterThan(66);
    expect(html).not.toContain("stroke-accent");
    expect(html).toContain('class="pose-poster"');
    expect(html).toContain("--sw:0.2");
  });

  it("redlines the drawer a route pulls", () => {
    const html = renderToStaticMarkup(<ScenePoster route="projects" />);
    expect(html).toContain("stroke-accent");
  });
});
