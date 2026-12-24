import { signFor } from "@/flavors/benchlight/lib/neon/sign";
import { benchDrawingOf } from "@/flavors/benchlight/lib/neon/svg";
import {
  fovOf,
  paperOf,
  PHONE_ASPECT,
  phoneAspect,
  phoneSign,
  project,
  viewOf,
  WALK,
  walkedEye,
} from "@/flavors/benchlight/lib/neon/view";
import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";

const sign = (name: string, featured = false) =>
  signFor({ slug: "s", name, status: "maintained", stack: 5, featured }, 0);

/** The live bench's camera for a sign and a frame, as the world sets it. */
function cameraFor(s: ReturnType<typeof sign>, aspect: number) {
  const view = viewOf(s);
  const camera = new PerspectiveCamera(fovOf(view, aspect), aspect, 0.1, 100);
  camera.position.set(view.eye.x, view.eye.y, view.eye.z);
  camera.up.set(0, 1, 0);
  camera.lookAt(view.target.x, view.target.y, view.target.z);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return { camera, view };
}

describe("the bench's eye", () => {
  it("projects as the live camera does, for any frame (the poster's meet fit)", () => {
    for (const name of ["Infinitunes", "Lipi", "JioSaavn API (Rust)"]) {
      const s = sign(name, true);
      for (const aspect of [1.5, 4 / 3, 2, 3]) {
        const { camera, view } = cameraFor(s, aspect);
        // The drawing's frame under `xMidYMid meet` in a box of this aspect.
        const scale = Math.min(aspect / (2 * view.hw), 1 / (2 * view.hh));
        for (const [x, y, z] of [
          [s.box.x0, s.box.y0, 0.44],
          [s.box.x1, s.box.y1, 0],
          [0.3, 0.7, 0.25],
        ] satisfies [number, number, number][]) {
          const ndc = new Vector3(x, y, z).project(camera);
          const p = project(view, x, y, z);
          // Box units: width `aspect`, height 1, centred.
          expect(p.x * scale).toBeCloseTo((ndc.x * aspect) / 2, 6);
          expect(p.y * scale).toBeCloseTo(ndc.y / 2, 6);
        }
      }
    }
  });

  it("frames a phone's bench to its sign, within limits", () => {
    const long = phoneAspect(viewOf(sign("Infinitunes", true)));
    const two = phoneAspect(viewOf(sign("JioSaavn API (Rust)")));
    expect(long).toBeGreaterThan(two);
    for (const a of [long, two]) {
      expect(a).toBeGreaterThanOrEqual(PHONE_ASPECT[0]);
      expect(a).toBeLessThanOrEqual(PHONE_ASPECT[1]);
    }
  });

  it("lays paper under all the frame sees", () => {
    const s = sign("Calculator");
    for (const aspect of [4 / 3, 2, 3]) {
      const { camera, view } = cameraFor(s, aspect);
      const paper = paperOf(view, s, aspect);
      for (const [nx, ny] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        const ray = new Vector3(nx, ny, 0.5)
          .unproject(camera)
          .sub(camera.position);
        const t = -camera.position.z / ray.z;
        const x = camera.position.x + ray.x * t;
        const y = camera.position.y + ray.y * t;
        expect(x).toBeGreaterThan(paper.x0);
        expect(x).toBeLessThan(paper.x1);
        expect(y).toBeGreaterThan(paper.y0);
        expect(y).toBeLessThan(paper.y1);
      }
    }
  });

  it("lays paper under all the frame sees at either end of a walk", () => {
    for (const name of ["Calculator", "Infinitunes", "Lipi"]) {
      const s = sign(name, true);
      for (const aspect of [1.25, 2, 3]) {
        const { camera, view } = cameraFor(s, aspect);
        const paper = paperOf(view, s, aspect, WALK);
        const home = paperOf(view, s, aspect);
        // The walk's paper grows, but not past what it needs.
        expect(paper.x1 - paper.x0).toBeGreaterThanOrEqual(home.x1 - home.x0);
        expect((paper.y1 - paper.y0) / (home.y1 - home.y0)).toBeLessThan(1.8);
        for (const yaw of [-WALK.yaw, WALK.yaw])
          for (const pitch of [-WALK.pitch, WALK.pitch]) {
            const eye = walkedEye(view, yaw, pitch, { x: 0, y: 0, z: 0 });
            camera.position.set(eye.x, eye.y, eye.z);
            camera.up.set(0, 1, 0);
            camera.lookAt(view.target.x, view.target.y, view.target.z);
            camera.updateMatrixWorld();
            for (const [nx, ny] of [
              [-1, -1],
              [1, -1],
              [-1, 1],
              [1, 1],
            ]) {
              const ray = new Vector3(nx, ny, 0.5)
                .unproject(camera)
                .sub(camera.position);
              const t = -camera.position.z / ray.z;
              const x = camera.position.x + ray.x * t;
              const y = camera.position.y + ray.y * t;
              expect(x).toBeGreaterThan(paper.x0);
              expect(x).toBeLessThan(paper.x1);
              expect(y).toBeGreaterThan(paper.y0);
              expect(y).toBeLessThan(paper.y1);
            }
          }
      }
    }
  });

  it("draws the poster from the same geometry, repeatably", () => {
    const a = benchDrawingOf(sign("Infinitunes", true));
    const b = benchDrawingOf(sign("Infinitunes", true));
    expect(a).toEqual(b);
    expect(a.units).toHaveLength(2);
    for (const u of a.units) {
      expect(u.lit).toMatch(/^M/);
      expect(u.housings.match(/M/g)).toHaveLength(2);
      expect(u.rings).toHaveLength(2);
    }
    expect(a.viewBox.split(" ").map(Number).every(Number.isFinite)).toBe(true);
  });

  it("opens a phone's bench on the offered sign that frames tallest", () => {
    const signs = ["Infinitunes", "Lipi", "leetcode"].map((name, i) =>
      signFor(
        { slug: name, name, status: "active", stack: 2, featured: i !== 1 },
        i
      )
    );
    expect(phoneSign(signs)).toBe(1);
    expect(phoneSign(signs, (s) => s.featured)).toBe(2);
    expect(phoneSign(signs, () => false)).toBe(-1);
  });
});
