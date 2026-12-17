import {
  poseCamera,
  poseDrawing,
  posterScale,
  project,
} from "@/flavors/drawing-set/components/site/pose-projection";
import {
  fitDistance,
  poses,
  type SceneRoute,
  type Vec3,
} from "@/flavors/drawing-set/lib/scene/poses";
import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";

const routes = Object.keys(poses).filter((r): r is SceneRoute => r in poses);

describe("pose posters", () => {
  it("project the scene exactly as the live camera does", () => {
    const points: Vec3[] = [
      [0, 0, 0],
      [1.8, 1.4, 1.15],
      [-4.8, 0.3, 0],
      [-1.8, -1.6, -1.15],
    ];
    for (const route of routes) {
      const pose = poses[route];
      const aspect = 1.9;
      const d = fitDistance(pose.frame, pose.fov, aspect, pose.shift ?? 0);
      const live = new PerspectiveCamera(pose.fov, aspect, 0.1, 100);
      const [tx, ty, tz] = pose.target;
      live.position.set(
        tx + d * Math.cos(pose.el) * Math.sin(pose.az),
        ty + d * Math.sin(pose.el),
        tz + d * Math.cos(pose.el) * Math.cos(pose.az)
      );
      live.lookAt(tx, ty, tz);
      live.updateMatrixWorld();
      live.updateProjectionMatrix();
      const t = Math.tan((pose.fov * Math.PI) / 360);
      const camera = poseCamera(pose, d);
      for (const p of points) {
        const ndc = new Vector3(...p).project(live);
        const [x, y] = project(camera, p);
        expect(x).toBeCloseTo(ndc.x * t * aspect * d, 6);
        expect(y).toBeCloseTo(ndc.y * t * d, 6);
      }
    }
  });

  it("draw eight drawers and the table on home, none pulled", () => {
    const home = poseDrawing("home");
    expect(home.faces.length).toBeGreaterThan(8 * 3);
    expect(home.faces.some((face) => face.tone === "accent")).toBe(false);
    for (const value of [home.minX, home.maxX, home.minY, home.maxY]) {
      expect(Number.isFinite(value)).toBe(true);
    }
  });

  it("redline the route's pulled drawer", () => {
    expect(
      poseDrawing("projects").faces.some((face) => face.tone === "accent")
    ).toBe(true);
  });

  it("scale with container units the way fitDistance frames the slot", () => {
    const { wide, narrow, wideShift } = posterScale("home");
    expect(wideShift).toBe(0.2);
    expect(wide).toMatch(/^min\([\d.]+cqh, [\d.]+cqw\)$/);
    expect(narrow).toMatch(/^min\([\d.]+cqh, [\d.]+cqw\)$/);
    // 1440 x 700 slot: px per unit must equal height / (2 d t).
    const pose = poses.home;
    const [W, H] = [1400, 700];
    const d = fitDistance(pose.frame, pose.fov, W / H, 0.2);
    const t = Math.tan((pose.fov * Math.PI) / 360);
    const [, cqh = "0", cqw = "0"] =
      /min\(([\d.]+)cqh, ([\d.]+)cqw\)/.exec(wide) ?? [];
    const css = Math.min((Number(cqh) * H) / 100, (Number(cqw) * W) / 100);
    expect(css).toBeCloseTo(H / (2 * d * t), 2);
  });
});
