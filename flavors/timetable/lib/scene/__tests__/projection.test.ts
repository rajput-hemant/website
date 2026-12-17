import { HOUSING, poses, type Pose } from "@/flavors/timetable/lib/scene/poses";
import {
  distanceFor,
  FOV,
  framing,
  PIVOT_Y,
  projector,
  RAIL,
} from "@/flavors/timetable/lib/scene/projection";
import { bottomOf } from "@/flavors/timetable/lib/scene/sign";
import { Group, PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";

const { W, H, D } = HOUSING;

/** The live scene's graph at rest, as world.tsx builds and frames it. */
function liveProjector(pose: Pose, width: number, height: number) {
  const frame = framing(pose);
  const aspect = width / height;
  const camera = new PerspectiveCamera(FOV, aspect, 0.1, 200);
  camera.position.set(
    frame.cx,
    frame.cy,
    distanceFor(frame.w, frame.h, aspect)
  );
  camera.lookAt(frame.cx, frame.cy, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const pivot = new Group();
  pivot.position.y = PIVOT_Y;
  pivot.rotation.set(pose.pitch, pose.yaw, 0);
  const sign = new Group();
  sign.position.y = -PIVOT_Y;
  pivot.add(sign);
  pivot.updateMatrixWorld(true);
  return (p: readonly [number, number, number]) => {
    const v = new Vector3(...p).applyMatrix4(sign.matrixWorld).project(camera);
    return [((v.x + 1) / 2) * width, ((1 - v.y) / 2) * height];
  };
}

describe("the poster's projection", () => {
  const sizes: [number, number][] = [
    [1600, 1000],
    [520, 357],
    [358, 156],
  ];
  it.each(Object.entries(poses))(
    "lands the %s housing's corners on the live frame's pixels",
    (_, pose) => {
      for (const [width, height] of sizes) {
        const live = liveProjector(pose, width, height);
        const { at } = projector(pose, width / height);
        const bottom = bottomOf(Boolean(pose.mini));
        for (const x of [-W / 2, W / 2]) {
          for (const y of [H / 2, bottom]) {
            for (const z of [D / 2, -D / 2]) {
              const [u, v] = at([x, y, z]);
              const [lx = 0, ly = 0] = live([x, y, z]);
              expect(Math.abs(u * width - lx)).toBeLessThan(1);
              expect(Math.abs(v * height - ly)).toBeLessThan(1);
            }
          }
        }
      }
    }
  );

  it("keeps the rail and the whole housing inside the frame", () => {
    for (const pose of Object.values(poses)) {
      const { at } = projector(pose, 1.6);
      const bottom = bottomOf(Boolean(pose.mini));
      const points: [number, number, number][] = [
        [-W / 2, H / 2, D / 2],
        [W / 2, bottom, D / 2],
        [W / 2, H / 2, -D / 2],
        [-W / 2, bottom, -D / 2],
        [0, PIVOT_Y + RAIL / 2, 0],
      ];
      for (const p of points) {
        const [u, v] = at(p);
        expect(u).toBeGreaterThanOrEqual(0);
        expect(u).toBeLessThanOrEqual(1);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });
});
