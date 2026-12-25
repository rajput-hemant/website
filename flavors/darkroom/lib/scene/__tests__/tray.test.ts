import { poses } from "@/flavors/darkroom/lib/scene/poses";
import {
  CAMERA_TARGET,
  cameraPosition,
  FOV,
  hull,
  trayDrawing,
  trayProjector,
  VIEW_H,
  VIEW_W,
  type Vec3,
} from "@/flavors/darkroom/lib/scene/tray";
import { Group, Object3D, PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";

/** The scene's own projection: a three.js camera framed as the world frames it. */
function threeProject(yaw: number, p: Vec3) {
  const aspect = VIEW_W / VIEW_H;
  const camera = new PerspectiveCamera(FOV, aspect, 0.1, 100);
  camera.position.set(...cameraPosition(aspect));
  camera.lookAt(...CAMERA_TARGET);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  const rig = new Group();
  rig.rotation.set(0, yaw, 0);
  const point = new Object3D();
  point.position.set(...p);
  rig.add(point);
  rig.updateMatrixWorld(true);
  const v = point.getWorldPosition(new Vector3()).project(camera);
  return [((v.x + 1) / 2) * VIEW_W, ((1 - v.y) / 2) * VIEW_H];
}

describe("the poster's tray", () => {
  it("projects every point where the scene's camera puts it", () => {
    const points: Vec3[] = [
      [0, 0, 0],
      [2.15, 0.46, 1.6],
      [-2.15, 0.46, -1.6],
      [1.7, 0.055, -1.09],
      [-2.15, -0.1, 1.6],
    ];
    for (const { yaw } of Object.values(poses)) {
      const at = trayProjector(yaw);
      for (const p of points) {
        const [x, y] = at(p);
        const [tx, ty] = threeProject(yaw, p);
        expect(x).toBeCloseTo(tx ?? 0, 3);
        expect(y).toBeCloseTo(ty ?? 0, 3);
      }
    }
  });

  it("keeps the tray inside the drawing on every page", () => {
    for (const { yaw } of Object.values(poses)) {
      const at = trayProjector(yaw);
      for (const x of [-2.15, 2.15])
        for (const z of [-1.6, 1.6])
          for (const y of [-0.1, 0.46]) {
            const [sx, sy] = at([x, y, z]);
            expect(sx).toBeGreaterThan(0);
            expect(sx).toBeLessThan(VIEW_W);
            expect(sy).toBeGreaterThan(0);
            expect(sy).toBeLessThan(VIEW_H);
          }
    }
  });

  it("turns with the page: a different yaw draws a different tray", () => {
    expect(trayDrawing(poses.home.yaw).outline).not.toBe(
      trayDrawing(poses.projects.yaw).outline
    );
    expect(trayDrawing(-0.14).printMatrix).toMatch(/^matrix\(/);
  });

  it("outlines a convex hull", () => {
    expect(
      hull([
        [0, 0],
        [2, 0],
        [1, 1],
        [2, 2],
        [0, 2],
      ])
    ).toEqual([
      [0, 0],
      [2, 0],
      [2, 2],
      [0, 2],
    ]);
  });
});
