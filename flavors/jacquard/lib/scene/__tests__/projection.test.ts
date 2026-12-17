import { Group, PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { poses, type SceneRoute } from "../poses";
import {
  affineFrom,
  cameraDistance,
  CH,
  CW,
  drapeAt,
  posterFrame,
  project,
  RIG_PITCH,
  RIG_Y,
  ROD_OVERHANG,
  ROD_Y,
} from "../projection";

/** The live scene's own projection, through three.js, in poster viewBox units. */
function live(
  route: SceneRoute,
  point: [number, number, number],
  aspect: number
) {
  const camera = new PerspectiveCamera(28, aspect, 0.1, 60);
  camera.position.set(0, 0, cameraDistance(aspect));
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const rig = new Group();
  rig.position.y = RIG_Y;
  rig.rotation.set(RIG_PITCH, poses[route].yaw, 0);
  rig.updateMatrixWorld();
  const v = new Vector3(...point).applyMatrix4(rig.matrixWorld).project(camera);
  // NDC to the 400 by 480 viewBox (5:6, the slot's shape).
  return [200 + v.x * 200, 240 - v.y * 240];
}

const routes = Object.keys(poses).filter(
  (route): route is SceneRoute => route in poses
);

describe("the poster's projection", () => {
  it.each(routes)(
    "puts the cloth's corners and the rod where the live cloth draws them on %s",
    (route) => {
      const aspect = 5 / 6;
      const { drape } = poses[route];
      const corners: [number, number, number][] = [
        drapeAt(-CW / 2, CH / 2, drape),
        drapeAt(CW / 2, CH / 2, drape),
        drapeAt(-CW / 2, -CH / 2, drape),
        drapeAt(CW / 2, -CH / 2, drape),
        [-(CW / 2 + ROD_OVERHANG), ROD_Y, 0],
        [CW / 2 + ROD_OVERHANG, ROD_Y, 0],
      ];
      for (const corner of corners) {
        const [x, y] = project(corner, poses[route].yaw, aspect);
        const [lx = 0, ly = 0] = live(route, corner, aspect);
        expect(Math.abs(x - lx)).toBeLessThan(0.5);
        expect(Math.abs(y - ly)).toBeLessThan(0.5);
      }
      const frame = posterFrame(route, aspect);
      const [rx = 0, ry = 0] = live(
        route,
        [-(CW / 2 + ROD_OVERHANG), ROD_Y, 0],
        aspect
      );
      expect(Math.abs(frame.rod.from[0] - rx)).toBeLessThan(0.5);
      expect(Math.abs(frame.rod.from[1] - ry)).toBeLessThan(0.5);
    }
  );

  it("turns the cloth: a yawed pose is narrower than its full width", () => {
    const home = posterFrame("home");
    const left = home.columns[0];
    const right = home.columns.at(-1);
    const flat =
      project([CW / 2, CH / 2, 0], 0, 5 / 6)[0] -
      project([-CW / 2, CH / 2, 0], 0, 5 / 6)[0];
    expect((right?.top[0] ?? 0) - (left?.top[0] ?? 0)).toBeLessThan(
      flat * 0.97
    );
  });
});

describe("affineFrom", () => {
  it("maps three uv points onto three poster points", () => {
    const m = affineFrom(
      [
        [0.25, 0],
        [0.5, 0],
        [0.25, 1],
      ],
      [
        [100, 40],
        [150, 45],
        [98, 430],
      ]
    );
    const [a, b, c, d, e, f] = (m.match(/-?[\d.]+/g) ?? []).map(Number);
    const at = (u: number, v: number) => [
      (a ?? 0) * u + (c ?? 0) * v + (e ?? 0),
      (b ?? 0) * u + (d ?? 0) * v + (f ?? 0),
    ];
    expect(at(0.25, 0)[0]).toBeCloseTo(100, 2);
    expect(at(0.5, 0)[1]).toBeCloseTo(45, 2);
    expect(at(0.25, 1)[0]).toBeCloseTo(98, 2);
    expect(at(0.25, 1)[1]).toBeCloseTo(430, 2);
  });
});
