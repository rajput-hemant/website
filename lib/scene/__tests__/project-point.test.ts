import { OrthographicCamera, PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { createCssPoint, leaderLine, projectToCss } from "../project-point";

function perspective() {
  const camera = new PerspectiveCamera(50, 800 / 600, 0.1, 100);
  camera.position.set(0, 0, 10);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return camera;
}

describe("projectToCss", () => {
  it("puts the look-at point at the view's centre", () => {
    const out = projectToCss({ x: 0, y: 0, z: 0 }, perspective(), 800, 600);
    expect(out.x).toBeCloseTo(400);
    expect(out.y).toBeCloseTo(300);
    expect(out.visible).toBe(true);
  });

  it("matches three's own Vector3.project, mapped to CSS px", () => {
    const camera = perspective();
    for (const [x, y, z] of [
      [1, 2, 0],
      [-3, 1, 2],
      [2, -2, -5],
    ]) {
      const ndc = new Vector3(x, y, z).project(camera);
      const out = projectToCss(
        { x: x ?? 0, y: y ?? 0, z: z ?? 0 },
        camera,
        800,
        600
      );
      expect(out.x).toBeCloseTo(((ndc.x + 1) / 2) * 800);
      expect(out.y).toBeCloseTo(((1 - ndc.y) / 2) * 600);
      expect(out.depth).toBeCloseTo(ndc.z);
    }
  });

  it("flags points behind the camera or off-view as not visible", () => {
    const camera = perspective();
    expect(projectToCss({ x: 0, y: 0, z: 20 }, camera, 800, 600).visible).toBe(
      false
    );
    expect(projectToCss({ x: 100, y: 0, z: 0 }, camera, 800, 600).visible).toBe(
      false
    );
  });

  it("works with an orthographic camera and reuses the out object", () => {
    const camera = new OrthographicCamera(-4, 4, 3, -3, 0.1, 100);
    camera.position.set(0, 0, 10);
    camera.updateMatrixWorld();
    const out = createCssPoint();
    const result = projectToCss({ x: 2, y: 1.5, z: 0 }, camera, 800, 600, out);
    expect(result).toBe(out);
    expect(out.x).toBeCloseTo(600);
    expect(out.y).toBeCloseTo(150);
  });
});

describe("leaderLine", () => {
  it("returns length and angle in degrees", () => {
    const line = leaderLine(0, 0, 0, 10);
    expect(line.length).toBeCloseTo(10);
    expect(line.angle).toBeCloseTo(90);
  });
});
