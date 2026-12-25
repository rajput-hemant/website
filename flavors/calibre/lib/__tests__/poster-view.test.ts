import {
  CLOSE_ZOOM,
  encodeBoard,
  FOCUS_SHIFT,
  FOCUS_ZOOM,
  FRAME,
  poseFor,
  POSTER_SCALE,
  posterView,
  settings,
} from "@/flavors/calibre/lib/scene/poses";
import { Group, Object3D, PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";

const FOV = 30;

/** Where the scene's camera puts a plate point, as a share of its square window (0..1, y down). */
function live(route: string, board: string, x: number, y: number) {
  const view = posterView(route, board);
  const pose = poseFor(route);
  const parsed = board.split(":");
  const jewels = Number(parsed[0]);
  const lit = Number(parsed[1]);
  const focused = pose.close === "balance" || (board.includes(":f") && lit > 0);
  const rig = new Group();
  rig.rotation.set(-pose.tilt, 0, pose.turn);
  const shift = new Group();
  shift.add(rig);
  if (focused) {
    const seat = settings(jewels).find((s) => s.n === lit);
    const at = new Object3D();
    at.position.set(seat?.x ?? 0, seat?.y ?? 0, 0);
    rig.add(at);
    shift.updateMatrixWorld(true);
    const w = at.getWorldPosition(new Vector3());
    shift.position.set(-w.x * FOCUS_SHIFT, -w.y * FOCUS_SHIFT, 0);
  }
  const p = new Object3D();
  p.position.set(x, y, 0);
  rig.add(p);
  shift.updateMatrixWorld(true);
  const fit = 1 / Math.tan(((FOV / 2) * Math.PI) / 180);
  const zoom = focused ? FOCUS_ZOOM : 0;
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 80);
  camera.position.set(0, 0, fit * FRAME * (1 - zoom));
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const ndc = p.getWorldPosition(new Vector3()).project(camera);
  return { view, x: (ndc.x + 1) / 2, y: (1 - ndc.y) / 2 };
}

/** Where the poster puts the same point, as a share of its viewBox. */
function poster(route: string, board: string, x: number, y: number) {
  const { matrix, viewBox } = posterView(route, board);
  const [a, b, c, d, e, f] = matrix;
  const [vx = 0, vy = 0, vw = 1, vh = 1] = viewBox.split(" ").map(Number);
  const X = 100 + x * POSTER_SCALE;
  const Y = 100 - y * POSTER_SCALE;
  return {
    x: (a * X + c * Y + e - vx) / vw,
    y: (b * X + d * Y + f - vy) / vh,
  };
}

describe("the poster seen through the scene's camera", () => {
  const points: [number, number][] = [
    [0, 0],
    [0.5, 0.2],
    [-0.4, -0.35],
    [0.1, 0.6],
  ];
  const cases = [
    ["home", encodeBoard({ jewels: 9, lit: 0 })],
    ["projects", encodeBoard({ jewels: 9, lit: 0 })],
    ["about", encodeBoard({ jewels: 9, lit: 0 })],
    ["project", encodeBoard({ jewels: 9, lit: 3, focus: true })],
  ];
  for (const [route = "", board = ""] of cases) {
    it(`puts the movement where the live scene does (${route})`, () => {
      for (const [x, y] of points) {
        const l = live(route, board, x, y);
        const p = poster(route, board, x, y);
        // The poster leaves out the scene's slight perspective.
        expect(Math.abs(l.x - p.x)).toBeLessThan(0.06);
        expect(Math.abs(l.y - p.y)).toBeLessThan(0.06);
      }
    });
  }

  it("closes in on the balance on the rate log", () => {
    const { viewBox } = posterView("now", encodeBoard({ jewels: 9, lit: 0 }));
    const side = Number(viewBox.split(" ")[2]);
    expect(side).toBeCloseTo(2 * FRAME * (1 - CLOSE_ZOOM) * POSTER_SCALE, 2);
  });
});
