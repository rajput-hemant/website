import {
  BED_HALF_H,
  BED_MAX,
  BED_SOIL,
  bedFit,
  bedShape,
  decodeBed,
  mergeBed,
  type BedFit,
  type BedShape,
} from "@/flavors/herbarium/lib/specimen/bed-layout";
import { buildBuffers } from "@/flavors/herbarium/lib/specimen/buffers";
import {
  decodeGrowth,
  growSpecimen,
} from "@/flavors/herbarium/lib/specimen/grow";
import { restYaw, VIEW } from "@/flavors/herbarium/lib/specimen/plate";
import { Group, type PerspectiveCamera } from "three";

import {
  createBedObject,
  createBedUniforms,
  type BedObject,
  type BedUniforms,
} from "./bed-mesh";
import { growthEase, type Pointer } from "./garden";
import { Lamp } from "./relief";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Seconds the whole bed takes to come up from seed. */
const GROW = 2.6;
/** Rate of the wilt and of the framing's approach, per second. */
const WILT_RATE = 4.2;
const FRAME_RATE = 3.6;
const STIFF = 26;
const DAMP = 4.2;
const LEAN = 0.04;
const IMPULSE = 1.2;
const EPS = 1e-4;
/** The sway a bed set down already grown is given, so it settles once. */
const SETTLE = 0.32;
const HALF_H = BED_HALF_H;

/**
 * The garden bed on the key's page: every specimen in one row, grown from
 * seed when the bed is first seen. The key's choices wilt the plants it
 * rules out (each plant's wilt eases to its target), and with one plant
 * left the bed draws up round it. A pass of the pointer stirs the whole
 * row like a breeze. Frames are asked for only while something moves.
 */
export class Bed {
  readonly root = new Group();
  private readonly inner = new Group();
  readonly uniforms: BedUniforms = createBedUniforms();
  private object: BedObject | null = null;
  private key: string | null = null;
  private slugs: string[] = [];
  private shape: BedShape = {
    heights: [],
    xs: [],
    tallest: 1,
    left: 0,
    right: 0,
  };
  private readonly fit: BedFit = { scale: 0, x: 0 };
  private readonly target = new Float32Array(BED_MAX);
  private clock = 0;
  private growing = false;
  private scale = 0;
  private shift = 0;
  private bend = 0;
  private bendVel = 0;
  private lastX = 0;
  private wasInside = false;
  private framedAspect = 0;
  private readonly lamp = new Lamp(this.uniforms.uLamp);

  constructor() {
    this.root.rotation.x = VIEW.pitch;
    this.root.add(this.inner);
  }

  /** Lays out a bed board's plants; the same board again does nothing. */
  show(board: string, alive: readonly string[] | null, instant: boolean) {
    if (board === this.key) return;
    const plants = decodeBed(board);
    if (plants.length === 0) return;
    this.object?.dispose();
    this.key = board;
    this.slugs = plants.map((p) => p.slug);
    const specimens = plants.flatMap((p) => {
      const params = decodeGrowth(p.board);
      return params ? [growSpecimen(params)] : [];
    });
    this.shape = bedShape(specimens);
    this.object = createBedObject(
      mergeBed(
        specimens.map((s) => buildBuffers(s)),
        specimens.map((s) => restYaw(s.params.seed))
      ),
      this.uniforms
    );
    this.inner.add(this.object.group);
    this.uniforms.uX.value.set(this.shape.xs);
    this.uniforms.uH.value.set(this.shape.heights);
    this.setAlive(alive);
    this.uniforms.uWilt.value.set(this.target);
    this.uniforms.uGrow.value = instant ? 1 : 0;
    this.growing = !instant;
    this.clock = 0;
    this.scale = 0;
    // Set down grown over its own poster: one breath of air settles it.
    if (instant) this.bendVel = SETTLE;
  }

  /** The specimens the key keeps (null for all): the rest wilt. */
  setAlive(alive: readonly string[] | null) {
    this.target.fill(0);
    this.slugs.forEach((slug, i) => {
      this.target[i] = alive === null || alive.includes(slug) ? 0 : 1;
    });
    const left =
      alive === null ? [] : this.slugs.filter((s) => alive.includes(s));
    const lifted =
      left.length === 1 && left[0] ? this.slugs.indexOf(left[0]) : -1;
    // The one left is lifted out at once: the key flies its plate from here
    // to its sheet, so the plant is never in two places. With it gone the
    // bed eases back to the whole row, the gap where it stood in view.
    if (lifted >= 0) {
      this.target[lifted] = -1;
      this.uniforms.uWilt.value[lifted] = -1;
    }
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

  /** Advances growth, wilting, framing and the breeze; reports whether any still moves. */
  frame(
    dt: number,
    pointer: Pointer,
    camera: PerspectiveCamera,
    aspect: number
  ): boolean {
    if (!this.object) return false;
    const step = clamp(dt, 0, 1 / 30);
    let moving = false;

    if (this.growing) {
      this.clock += Math.min(dt, 0.1);
      const p = clamp(this.clock / GROW, 0, 1);
      this.uniforms.uGrow.value = growthEase(p);
      this.growing = p < 1;
      moving ||= this.growing;
    }

    const wilt = this.uniforms.uWilt.value;
    const k = 1 - Math.exp(-WILT_RATE * step);
    for (let i = 0; i < this.slugs.length; i++) {
      const now = wilt[i] ?? 0;
      const to = this.target[i] ?? 0;
      if (Math.abs(to - now) < EPS) {
        wilt[i] = to;
        continue;
      }
      wilt[i] = now + (to - now) * k;
      moving = true;
    }

    // The breeze: a pass of the pointer pushes the row the way it went.
    if (pointer.inside && this.wasInside && step > 0) {
      this.bendVel += clamp(pointer.x - this.lastX, -0.2, 0.2) * IMPULSE;
    }
    this.wasInside = pointer.inside;
    this.lastX = pointer.x;
    const lean = pointer.inside ? pointer.x * LEAN : 0;
    this.bendVel += (-STIFF * (this.bend - lean) - DAMP * this.bendVel) * step;
    this.bend += this.bendVel * step;
    this.uniforms.uBend.value.set(this.bend, 0);
    moving ||= Math.abs(this.bendVel) > EPS || Math.abs(this.bend - lean) > EPS;
    moving = this.lamp.step(step, pointer) || moving;

    const fit = bedFit(this.shape, HALF_H, aspect, null, this.fit);
    if (this.scale === 0) {
      this.scale = fit.scale;
      this.shift = fit.x;
    } else {
      const f = 1 - Math.exp(-FRAME_RATE * step);
      const ds = fit.scale - this.scale;
      const dx = fit.x - this.shift;
      if (Math.abs(ds) > EPS || Math.abs(dx) > EPS) {
        this.scale += ds * f;
        this.shift += dx * f;
        moving = true;
      } else {
        this.scale = fit.scale;
        this.shift = fit.x;
      }
    }
    this.inner.scale.setScalar(this.scale);
    this.inner.position.set(this.shift, -HALF_H * BED_SOIL, 0);

    if (aspect !== this.framedAspect) {
      this.framedAspect = aspect;
      camera.aspect = aspect;
      camera.setViewOffset(2000 * aspect, 2000, 0, 0, 2000 * aspect, 2000);
    }
    return moving;
  }

  /** Lets the next frame set the camera again (after the garden framed it). */
  invalidate() {
    this.framedAspect = 0;
  }

  dispose() {
    this.object?.dispose();
    this.object = null;
    this.key = null;
    this.root.removeFromParent();
  }
}
