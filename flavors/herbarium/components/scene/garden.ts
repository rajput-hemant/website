import { buildBuffers } from "@/flavors/herbarium/lib/specimen/buffers";
import {
  bladePoint,
  decodeGrowth,
  growSpecimen,
  type Blade,
} from "@/flavors/herbarium/lib/specimen/grow";
import {
  leafMark,
  lens,
  lensOffset,
  moveMark,
  takePush,
} from "@/flavors/herbarium/lib/specimen/lens";
import {
  centerOf,
  frameOf,
  MARK_AT,
  restYaw,
  VIEW,
  viewOffset,
  type Frame,
} from "@/flavors/herbarium/lib/specimen/plate";
import { Group, Vector3, type PerspectiveCamera } from "three";

import { Lamp } from "./relief";
import {
  createMaterials,
  createSpecimenObject,
  createUniforms,
  type SpecimenMaterials,
  type SpecimenObject,
  type SpecimenUniforms,
} from "./specimen-mesh";

/**
 * The bell jar: holds one specimen at a time, grows it, stirs it and frames
 * it. Geometry is built once per specimen and cached (a few at most, the
 * rest disposed); a frame only writes numbers into uniforms and the camera,
 * so it allocates nothing.
 */

type Entry = {
  key: string;
  object: SpecimenObject;
  frame: Frame;
  center: number;
  yaw: number;
  height: number;
  blades: Blade[];
  /** Seconds a full growth takes: older plants take a little longer. */
  duration: number;
};

/** How a new board arrives: as it is, grown in place, or after the old plant withdraws. */
export type Arrival = "instant" | "sprout" | "regrow";

export type Pointer = { x: number; y: number; inside: boolean };

const CACHE = 6;
const RETRACT = 0.42;
/** Spring for the stir: underdamped, so a flick sways and settles. */
const STIFF = 30;
const DAMP = 4.6;
const LEAN = 0.05;
const IMPULSE = 1.6;
const TURN = 0.24;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const K = 7.5;
const MID = 0.4;
const logistic = (p: number) => 1 / (1 + Math.exp(-K * (p - MID)));
const L0 = logistic(0);
const L1 = logistic(1);

/**
 * Growth over time: a slow germination, a long confident middle and a
 * gentle finish, the logistic curve of a real plant's growth, normalised to
 * start at 0 and end at 1.
 */
export const growthEase = (p: number) =>
  (logistic(clamp(p, 0, 1)) - L0) / (L1 - L0);

/** A withdrawal is quicker and plainer: ease in, so it leaves without a bounce. */
const retractEase = (p: number) => p * p;

export class Garden {
  /** Tipped by the view's pitch; the camera looks at it from +Z. */
  readonly root = new Group();
  private readonly lift = new Group();
  private readonly turn = new Group();
  readonly uniforms: SpecimenUniforms;
  private readonly materials: SpecimenMaterials;
  private readonly cache = new Map<string, Entry>();
  private shown: Entry | null = null;
  private wanted: string | null = null;
  private phase: "rest" | "retract" | "grow" = "rest";
  private clock = 0;
  private from = 1;
  private grow = 1;
  /** The stir, in view space: lean (x, z) and its velocity. */
  private bendX = 0;
  private bendZ = 0;
  private velX = 0;
  private velZ = 0;
  private yaw = 0;
  private yawVel = 0;
  private lastX = 0;
  private wasInside = false;
  /** The camera's framing is only recomputed when these change. */
  private framedAspect = 0;
  private framed: Frame | null = null;
  private framedLens = -1;
  private readonly region = { x: 0, y: 0, width: 0, height: 0 };
  private readonly lamp: Lamp;
  /** The marked blade's middle in the plant's own frame, and two scratch points. */
  private readonly markLocal = new Vector3();
  private readonly markRest = new Vector3();
  private readonly markNow = new Vector3();
  private markOf = "";

  constructor() {
    this.uniforms = createUniforms();
    this.lamp = new Lamp(this.uniforms.uLamp);
    this.materials = createMaterials(this.uniforms);
    this.root.rotation.x = VIEW.pitch;
    this.root.add(this.lift);
    this.lift.add(this.turn);
  }

  /** The key of the specimen on show, or the one it is changing to. */
  get current() {
    return this.wanted;
  }

  get progress() {
    return this.grow;
  }

  show(board: string | null, arrival: Arrival) {
    if (!board || board === this.wanted) return;
    if (!decodeGrowth(board)) return;
    this.wanted = board;
    if (!this.shown || arrival !== "regrow") {
      this.swap(board);
      this.setGrow(arrival === "instant" ? 1 : 0);
      this.phase = arrival === "instant" ? "rest" : "grow";
      this.clock = 0;
      return;
    }
    this.startRetract();
  }

  /** Grows the plant on show again from seed. */
  sow() {
    if (this.shown) this.startRetract();
  }

  private startRetract() {
    this.phase = "retract";
    this.clock = 0;
    this.from = this.grow;
  }

  setColors(colors: {
    ink: string;
    leaf: string;
    dried: string;
    bloom: string;
    accent: string;
  }) {
    this.uniforms.uInk.value.setStyle(colors.ink);
    this.uniforms.uLeaf.value.setStyle(colors.leaf);
    this.uniforms.uDried.value.setStyle(colors.dried);
    this.uniforms.uBloom.value.setStyle(colors.bloom);
    this.uniforms.uAccent.value.setStyle(colors.accent);
  }

  /**
   * Advances growth and the stir by `dt` seconds, frames the camera for the
   * slot's `aspect`, and reports whether anything is still moving.
   */
  frame(
    dt: number,
    pointer: Pointer,
    camera: PerspectiveCamera,
    aspect: number
  ) {
    const step = clamp(dt, 0, 1 / 30);
    this.advanceGrowth(dt);
    const stirring = this.advanceStir(step, pointer);
    const raking = this.lamp.step(step, pointer);
    this.frameCamera(camera, aspect);
    this.trackMark(camera);
    return this.phase !== "rest" || stirring || raking;
  }

  private advanceGrowth(dt: number) {
    if (this.phase === "rest" || !this.shown) return;
    // Long stalls (a hidden tab) jump ahead rather than replaying.
    this.clock += Math.min(dt, 0.1);
    if (this.phase === "retract") {
      const p = clamp(this.clock / (RETRACT * Math.max(this.from, 0.25)), 0, 1);
      this.setGrow(this.from * (1 - retractEase(p)));
      if (p < 1) return;
      if (this.wanted && this.wanted !== this.shown.key) this.swap(this.wanted);
      this.phase = "grow";
      this.clock = 0;
      return;
    }
    const p = clamp(this.clock / this.shown.duration, 0, 1);
    this.setGrow(growthEase(p));
    if (p >= 1) this.phase = "rest";
  }

  private advanceStir(dt: number, pointer: Pointer) {
    const targetX = pointer.inside ? pointer.x * LEAN : 0;
    const targetZ = pointer.inside ? -pointer.y * LEAN * 0.5 : 0;
    // Moving the sheet under the lens carries the plant: it lags, then sways.
    const push = takePush();
    if (push !== 0) this.velX -= clamp(push, -0.5, 0.5) * IMPULSE * 1.4;
    if (pointer.inside && this.wasInside && dt > 0) {
      // A quick pass of the pointer gives the plant a push the way it went.
      this.velX += clamp(pointer.x - this.lastX, -0.2, 0.2) * IMPULSE;
    }
    this.wasInside = pointer.inside;
    this.lastX = pointer.x;

    this.velX += (-STIFF * (this.bendX - targetX) - DAMP * this.velX) * dt;
    this.velZ += (-STIFF * (this.bendZ - targetZ) - DAMP * this.velZ) * dt;
    this.bendX += this.velX * dt;
    this.bendZ += this.velZ * dt;

    const yawTarget = pointer.inside ? pointer.x * TURN : 0;
    // Critically damped: the turn follows the pointer without overshoot.
    const w = 5;
    this.yawVel += (-w * w * (this.yaw - yawTarget) - 2 * w * this.yawVel) * dt;
    this.yaw += this.yawVel * dt;

    const base = this.shown?.yaw ?? 0;
    this.turn.rotation.y = base + this.yaw;
    // The bend lives in the plant's own frame: undo its turn.
    const angle = this.turn.rotation.y;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    this.uniforms.uBend.value.set(
      c * this.bendX - s * this.bendZ,
      s * this.bendX + c * this.bendZ
    );
    this.uniforms.uFlutter.value = clamp(this.velX * 0.35, -0.12, 0.12);

    const still =
      Math.abs(this.velX) < 1e-4 &&
      Math.abs(this.velZ) < 1e-4 &&
      Math.abs(this.bendX - targetX) < 1e-4 &&
      Math.abs(this.bendZ - targetZ) < 1e-4 &&
      Math.abs(this.yawVel) < 1e-4 &&
      Math.abs(this.yaw - yawTarget) < 1e-4;
    return !still;
  }

  private frameCamera(camera: PerspectiveCamera, aspect: number) {
    const frame = this.shown?.frame ?? null;
    if (!frame || !(aspect > 0)) return;
    if (
      frame === this.framed &&
      aspect === this.framedAspect &&
      lens.rev === this.framedLens
    ) {
      return;
    }
    this.framed = frame;
    this.framedAspect = aspect;
    this.framedLens = lens.rev;
    this.uniforms.uZoom.value = lens.scale;
    // The hand lens zooms and pans the plate; the camera shows the same region.
    const o = viewOffset(frame, aspect);
    const r = lensOffset(o, lens, this.region);
    camera.aspect = aspect;
    camera.setViewOffset(
      o.fullWidth,
      o.fullHeight,
      r.x,
      r.y,
      r.width,
      r.height
    );
  }

  /**
   * Where the live plant has carried the marked leaf from its place on the
   * plate (the plant at its resting turn, unbent): the leaf's middle put
   * through the plant's turn and the stir's bend (as the vertex shader bends
   * it), projected both ways, the difference in the sheet's px at x1.
   */
  private trackMark(camera: PerspectiveCamera) {
    const shown = this.shown;
    const blade = shown?.blades[leafMark.blade];
    if (!shown || !blade || this.grow < 1 || !(lens.width > 0)) {
      moveMark(0, 0);
      return;
    }
    const key = `${shown.key}:${leafMark.blade}`;
    if (key !== this.markOf) {
      this.markOf = key;
      const p = bladePoint(blade, MARK_AT, 0);
      this.markLocal.set(p.x, p.y, p.z);
    }
    const local = this.markLocal;
    const matrix = shown.object.group.matrixWorld;
    camera.updateMatrixWorld();
    const turned = this.turn.rotation.y;
    this.turn.rotation.y = shown.yaw;
    this.root.updateMatrixWorld(true);
    this.markRest.copy(local).applyMatrix4(matrix).project(camera);
    this.turn.rotation.y = turned;
    this.root.updateMatrixWorld(true);
    const h = clamp(local.y / shown.height, 0, 1.4);
    const lean = h * h * shown.height;
    const bend = this.uniforms.uBend.value;
    this.markNow
      .set(local.x + bend.x * lean, local.y, local.z + bend.y * lean)
      .applyMatrix4(matrix)
      .project(camera);
    moveMark(
      (((this.markNow.x - this.markRest.x) / 2) * lens.width) / lens.scale,
      (((this.markRest.y - this.markNow.y) / 2) * lens.height) / lens.scale
    );
  }

  private setGrow(value: number) {
    this.grow = value;
    this.uniforms.uGrow.value = value;
  }

  private entry(key: string): Entry | null {
    const cached = this.cache.get(key);
    if (cached) {
      // Most recently used last.
      this.cache.delete(key);
      this.cache.set(key, cached);
      return cached;
    }
    const params = decodeGrowth(key);
    if (!params) return null;
    const specimen = growSpecimen(params);
    const made: Entry = {
      key,
      object: createSpecimenObject(buildBuffers(specimen), this.materials),
      frame: frameOf(specimen),
      center: centerOf(specimen),
      yaw: restYaw(params.seed),
      height: specimen.height,
      blades: specimen.blades,
      duration: Math.min(3.4, 2.3 + 0.13 * params.age),
    };
    this.cache.set(key, made);
    for (const [k, old] of this.cache) {
      if (this.cache.size <= CACHE) break;
      if (old === this.shown || k === key) continue;
      old.object.dispose();
      this.cache.delete(k);
    }
    return made;
  }

  private swap(key: string) {
    const next = this.entry(key);
    if (!next) return;
    if (this.shown) this.turn.remove(this.shown.object.group);
    this.shown = next;
    this.turn.add(next.object.group);
    this.lift.position.y = -next.center;
    this.turn.rotation.y = next.yaw + this.yaw;
    this.uniforms.uHeight.value = next.height;
  }

  /** Lets the next frame set the camera again (after the bed framed it). */
  invalidate() {
    this.framed = null;
  }

  /** Every geometry and material back to the GPU's free list. */
  dispose() {
    for (const entry of this.cache.values()) entry.object.dispose();
    this.cache.clear();
    this.materials.dispose();
    this.root.removeFromParent();
    this.shown = null;
    this.wanted = null;
    moveMark(0, 0);
  }
}
