import { posesFor } from "@/flavors/press/lib/scene/poses";
import {
  hull,
  POSTER_H,
  POSTER_W,
  PRESS,
  pressCamera,
  projectPress,
} from "@/flavors/press/lib/scene/poster-projection";
import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";

/** The live camera exactly as world.tsx sets it, in a poster-sized slot. */
function liveCamera() {
  const camera = new PerspectiveCamera(PRESS.FOV, POSTER_W / POSTER_H);
  const aim = new Vector3(...PRESS.AIM);
  camera.position
    .copy(aim)
    .addScaledVector(new Vector3(...PRESS.VIEW).normalize(), PRESS.DISTANCE);
  camera.lookAt(aim);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return camera;
}

describe("the poster's projection", () => {
  it("puts every point where the live camera does", () => {
    const camera = liveCamera();
    const ours = pressCamera();
    for (const p of [
      [0, 0, 0],
      [1.3, 0.004, 2.3],
      [-1.7, 0.34, 0],
      [1.86, -0.5, 0.31],
      [0.6, 1.2, -0.9],
    ] satisfies [number, number, number][]) {
      const v = new Vector3(...p).project(camera);
      const q = ours(p);
      expect(q.x).toBeCloseTo(((v.x + 1) / 2) * POSTER_W, 3);
      expect(q.y).toBeCloseTo(((1 - v.y) / 2) * POSTER_H, 3);
    }
  });

  it("frames the whole press inside the drawing on every route", () => {
    for (const [route, pose] of Object.entries(posesFor("HR"))) {
      const press = projectPress(pose);
      for (const [x, y] of [
        ...press.sheet,
        ...press.drums.p1,
        ...press.drums.p2,
        ...press.frames.flat(),
      ]) {
        expect(x, route).toBeGreaterThan(-40);
        expect(x, route).toBeLessThan(POSTER_W + 40);
        expect(y, route).toBeGreaterThan(-40);
        expect(y, route).toBeLessThan(POSTER_H + 40);
      }
      // The peeled corner shows its back once it is past upright.
      if (pose.peel >= 0.25)
        expect(press.curl.length, route).toBeGreaterThan(0);
    }
  });

  it("outlines a set of points", () => {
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
