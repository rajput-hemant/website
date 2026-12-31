import {
  encodeBoard,
  parseBoard,
  pieces,
  sitePlan,
} from "@/flavors/maquette/lib/model";
import { boundsOf, drawModel, PLINTH } from "@/flavors/maquette/lib/scene/axo";
import {
  eyeOf,
  fitView,
  FOV,
  MARGIN,
  projector,
  unproject,
} from "@/flavors/maquette/lib/scene/camera";
import { poses } from "@/flavors/maquette/lib/scene/poses";
import { solar } from "@/flavors/maquette/lib/sun";
import { Group, PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback/projects";
import { orderProjectsForCatalog } from "@/lib/data/project-order";

const all = pieces(orderProjectsForCatalog(projects), new Date(2026, 8, 26));
const home = sitePlan(all);

describe("the shared camera fit", () => {
  for (const [route, pose] of Object.entries(poses)) {
    for (const aspect of [2, 1.6, 1.25, 1]) {
      it(`keeps the whole plinth in frame, inside the margins (${route}, ${aspect})`, () => {
        const points = boundsOf(home);
        const view = fitView(points, pose.yaw, pose.pitch, aspect);
        const project = projector(view, aspect * 500, 500);
        const xs: number[] = [];
        const ys: number[] = [];
        for (const p of points) {
          const q = project(p);
          xs.push(q.x / (aspect * 500));
          ys.push(q.y / 500);
        }
        const eps = 1e-3;
        expect(Math.min(...xs)).toBeGreaterThanOrEqual(MARGIN.side - eps);
        expect(Math.max(...xs)).toBeLessThanOrEqual(1 - MARGIN.side + eps);
        expect(Math.min(...ys)).toBeGreaterThanOrEqual(MARGIN.top - eps);
        expect(Math.max(...ys)).toBeLessThanOrEqual(1 - MARGIN.bottom + eps);
        // Tight: it touches the frame on at least one axis, so nothing is shrunk for nothing.
        const slack = Math.min(
          Math.min(...xs) - MARGIN.side,
          1 - MARGIN.side - Math.max(...xs),
          Math.min(...ys) - MARGIN.top,
          1 - MARGIN.bottom - Math.max(...ys)
        );
        expect(slack).toBeLessThan(0.01);
      });
    }
  }

  it("lands on the same pixels as a three.js camera set from it", () => {
    const pose = poses.home;
    const width = 1100;
    const height = 550;
    const view = fitView(boundsOf(home), pose.yaw, pose.pitch, width / height);
    const { eye, target } = eyeOf(view);
    const camera = new PerspectiveCamera(FOV, width / height, 0.1, 100);
    camera.position.set(eye.x, eye.y, eye.z);
    camera.lookAt(target.x, target.y, target.z);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    // The plinth turns on its rig, as the world turns it.
    const rig = new Group();
    rig.rotation.y = pose.yaw;
    rig.updateMatrixWorld();
    const project = projector(view, width, height);
    for (const p of boundsOf(home)) {
      const v = new Vector3(p.x, p.y, p.z).applyMatrix4(rig.matrixWorld);
      v.project(camera);
      const q = project(p);
      expect(((v.x + 1) / 2) * width).toBeCloseTo(q.x, 3);
      expect(((1 - v.y) / 2) * height).toBeCloseTo(q.y, 3);
    }
  });

  it("draws the poster at the stage's own aspect, the plinth inside it", () => {
    const board = parseBoard(encodeBoard(home));
    const stages: [number, number][] = [
      [1100, 550],
      [390, 312],
    ];
    for (const [w, h] of stages) {
      const drawing = drawModel(board, poses.home, solar(600), w, h);
      expect(drawing.width).toBe(w);
      expect(drawing.height).toBe(h);
      for (const face of drawing.plinth) {
        for (const pair of face.points.split(" ")) {
          const [x = 0, y = 0] = pair.split(",").map(Number);
          expect(x).toBeGreaterThan(0);
          expect(x).toBeLessThan(w);
          expect(y).toBeGreaterThan(0);
          expect(y).toBeLessThan(h);
        }
      }
    }
  });

  it("fits an empty site to the plinth alone", () => {
    const points = boundsOf({ blocks: [] });
    expect(Math.max(...points.map((p) => p.y))).toBeLessThan(0.5);
    expect(Math.min(...points.map((p) => p.y))).toBe(-PLINTH.h);
  });

  it("lifts a pointed-at piece in the poster", () => {
    const board = parseBoard(encodeBoard(home));
    const id = board.blocks[0]?.id ?? "";
    const rest = drawModel(board, poses.home, solar(600), 800, 500);
    const up = drawModel(
      board,
      poses.home,
      solar(600),
      800,
      500,
      new Set([id])
    );
    const y = (d: typeof rest) => d.blocks.find((b) => b.id === id)?.pin.y ?? 0;
    expect(y(up)).toBeLessThan(y(rest) - 5);
  });

  it("finds the point on the card under a stage pixel (unproject inverts the projector)", () => {
    for (const pose of Object.values(poses)) {
      const view = fitView(boundsOf(home), pose.yaw, pose.pitch, 1.6);
      const project = projector(view, 800, 500);
      for (const p of [
        { x: 0, y: 0.03, z: 0 },
        { x: 2.1, y: 0.03, z: -1.4 },
        { x: -3, y: 0.03, z: 1.2 },
      ]) {
        const s = project(p);
        const back = unproject(view, 800, 500, s.x, s.y, p.y);
        expect(back?.x).toBeCloseTo(p.x, 4);
        expect(back?.z).toBeCloseTo(p.z, 4);
      }
    }
  });
});

describe("the dolly to one piece", () => {
  it("frames the piece in its quarter of the plinth, never past the plinth", () => {
    const hw = PLINTH.w / 2;
    const hd = PLINTH.d / 2;
    for (const block of home.blocks) {
      const points = boundsOf(home, block.id);
      const xs = points.map((p) => p.x);
      const zs = points.map((p) => p.z);
      expect(Math.min(...xs)).toBeGreaterThanOrEqual(-hw - 1e-9);
      expect(Math.max(...xs)).toBeLessThanOrEqual(hw + 1e-9);
      expect(Math.min(...zs)).toBeGreaterThanOrEqual(-hd - 1e-9);
      expect(Math.max(...zs)).toBeLessThanOrEqual(hd + 1e-9);
      // One side edge and one front or back edge of the plinth are in frame.
      const xEdge =
        Math.min(...xs) <= -hw + 1e-9 || Math.max(...xs) >= hw - 1e-9;
      const zEdge =
        Math.min(...zs) <= -hd + 1e-9 || Math.max(...zs) >= hd - 1e-9;
      expect(xEdge && zEdge).toBe(true);
      // The whole quarter the piece stands in: out to the plinth's middle.
      expect(Math.min(...xs)).toBeLessThanOrEqual(1e-9);
      expect(Math.max(...xs)).toBeGreaterThanOrEqual(-1e-9);
      expect(Math.min(...zs)).toBeLessThanOrEqual(1e-9);
      expect(Math.max(...zs)).toBeGreaterThanOrEqual(-1e-9);
      // The plinth's foot is in frame too.
      expect(Math.min(...points.map((p) => p.y))).toBeLessThan(0);
    }
  });
});
