import { decodeVessel, vesselParams } from "@/flavors/kiln/lib/vessel/form";
import { latheBuffers } from "@/flavors/kiln/lib/vessel/lathe";
import {
  ELEVATION,
  SHELF_LINE,
  STAGE_ASPECT,
  stageSpan,
} from "@/flavors/kiln/lib/vessel/plate";
import { throwSection } from "@/flavors/kiln/lib/vessel/profile";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  type PerspectiveCamera,
} from "three";

import {
  lightMaterial,
  qualityMaterial,
  vesselMaterial,
  type StudioLight,
} from "./vessel-material";

/** Geometry is in millimetres; the world is in decimetres. */
const MM = 0.01;
/** Pots kept on the GPU at once; older ones are disposed. */
const CACHE = 4;

/** The throw, in seconds. */
const DROP = 0.42;
const THROW = 2.5;
const FIRE_AT = DROP + THROW - 0.15;
const FIRE = 1.45;
const SETTLE = 1.6;
const END = DROP + THROW + SETTLE;
const RECLAIM = 0.55;
/** The wheel's speed while throwing, radians a second: slow, a potter's pace. */
const WHEEL = 1.9;
/** The angle a pot comes to rest at, so the drips face the window. */
const REST = -0.35;
/** How fast a flung pot slows, per second, and below what speed it stops. */
const DRAG = 3.2;
const STOP = 0.002;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 3;
const easeIn = (t: number) => clamp01(t) ** 2;

type Entry = {
  key: string;
  span: number;
  radius: number;
  mesh: Mesh<BufferGeometry, ShaderMaterial>;
};

export type Turn = {
  /** Radians the pointer turned the pot since the last frame. */
  delta: number;
  dragging: boolean;
  /**
   * The pointer's speed when it let go, radians a second: 0 when it was
   * held still first, so a pot only coasts when it is flung.
   */
  fling: number;
};

const shadowVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const shadowFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uContact;
varying vec2 vUv;
void main() {
  float d = length(vUv);
  float soft = exp(-d * d * 3.2) * 0.55;
  float contact = exp(-pow(max(0.0, d - uContact) * 9.0, 2.0)) * smoothstep(1.0, 0.0, d);
  gl_FragColor = vec4(uColor, uOpacity * clamp(soft + contact * 0.5, 0.0, 1.0));
  #include <colorspace_fragment>
}
`;

const wheelVertex = /* glsl */ `
varying vec3 vNormal;
varying vec3 vPos;
void main() {
  vNormal = normalize(mat3(modelMatrix) * normal);
  vPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const wheelFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying vec3 vNormal;
varying vec3 vPos;
void main() {
  float light = 0.55 + 0.45 * max(0.0, dot(normalize(vNormal), normalize(vec3(-0.6, 0.7, 0.5))));
  // Fine lathe marks on the wheel head.
  float marks = 0.96 + 0.04 * sin(length(vPos.xz) * 1.6);
  gl_FragColor = vec4(uColor * light * marks, uOpacity);
  #include <colorspace_fragment>
}
`;

/**
 * The studio: one pot at a time on the wheel, then on the shelf. Each pot's
 * geometry is built once from its section (cached, the oldest disposed);
 * the throw and the firing are uniforms, the spin a rotation, so a frame
 * writes numbers and allocates nothing. `frame` reports whether anything
 * still moves, which keeps the shared clock awake only while it does.
 */
export class Studio {
  readonly root = new Group();
  private readonly turntable = new Group();
  private readonly wheel: Mesh<CylinderGeometry, ShaderMaterial>;
  private readonly shadow: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly cache = new Map<string, Entry>();
  private shown: Entry | null = null;
  private queued: Entry | null = null;
  private phase: "rest" | "reclaim" | "throw" = "rest";
  private t = 0;
  private angle = REST;
  private coast = 0;
  private span = 300;
  private framedSpan = -1;
  private framedAspect = -1;
  private light: StudioLight = {
    key: "#fff4e6",
    sky: "#f2efe9",
    floor: "#cdb79a",
  };

  constructor(private quality: 1 | 2) {
    this.root.scale.setScalar(MM);
    this.root.add(this.turntable);
    this.wheel = new Mesh(
      new CylinderGeometry(118, 122, 14, 72, 1),
      new ShaderMaterial({
        vertexShader: wheelVertex,
        fragmentShader: wheelFragment,
        transparent: true,
        uniforms: {
          uColor: { value: new Color("#8d8a84") },
          uOpacity: { value: 1 },
        },
      })
    );
    this.wheel.position.y = -7;
    this.wheel.visible = false;
    this.root.add(this.wheel);
    const plane = new PlaneGeometry(1, 1);
    plane.rotateX(-Math.PI / 2);
    this.shadow = new Mesh(
      plane,
      new ShaderMaterial({
        vertexShader: shadowVertex,
        fragmentShader: shadowFragment,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uColor: { value: new Color("#4a3826") },
          uOpacity: { value: 0.5 },
          uContact: { value: 0.32 },
        },
      })
    );
    this.shadow.position.y = 0.3;
    this.shadow.renderOrder = -1;
    this.root.add(this.shadow);
  }

  /** Shows the pot a board names: at rest, or thrown from a lump. */
  show(board: string | null, mode: "instant" | "throw") {
    const entry = this.entry(board);
    if (!entry) {
      this.place(null);
      this.phase = "rest";
      return;
    }
    if (mode === "instant" || !this.shown) {
      this.place(entry);
      if (mode === "throw") this.begin("throw");
      else this.rest();
      return;
    }
    if (entry === this.shown && this.phase !== "rest") return;
    this.queued = entry;
    this.begin(
      this.phase === "throw" && this.t < DROP + THROW * 0.3
        ? "throw"
        : "reclaim"
    );
    if (this.phase === "throw") this.swap();
  }

  /** Throws the shown pot again, from the lump. */
  rethrow() {
    if (!this.shown) return;
    this.queued = this.shown;
    this.begin("reclaim");
  }

  setColors(light: StudioLight, shadow: string, wheel: string) {
    this.light = light;
    for (const entry of this.cache.values())
      lightMaterial(entry.mesh.material, light);
    const s: unknown = this.shadow.material.uniforms.uColor?.value;
    if (s instanceof Color) s.set(shadow);
    const w: unknown = this.wheel.material.uniforms.uColor?.value;
    if (w instanceof Color) w.set(wheel);
  }

  /**
   * Advances the throw by `dt`, turns the pot by the pointer's `turn`,
   * frames the camera for the view's `aspect`, and says whether anything is
   * still moving.
   */
  frame(
    dt: number,
    camera: PerspectiveCamera,
    aspect: number,
    turn: Turn
  ): boolean {
    const step = Math.min(dt, 1 / 20);
    let moving = false;
    if (this.phase !== "rest") {
      this.t += step;
      moving = this.advance(step);
    }
    // A held pot follows the pointer and sleeps while the pointer rests;
    // each move kicks the clock. Let go, it coasts only if it was flung.
    if (turn.delta !== 0) {
      this.angle += turn.delta;
      turn.delta = 0;
      moving = true;
    }
    if (turn.dragging) {
      this.coast = 0;
    } else {
      if (turn.fling !== 0) {
        this.coast = turn.fling;
        turn.fling = 0;
      }
      if (Math.abs(this.coast) > STOP) {
        this.angle += this.coast * step;
        this.coast *= Math.exp(-step * DRAG);
        moving = true;
      } else {
        this.coast = 0;
      }
    }
    this.turntable.rotation.y = this.angle;

    const target = this.shown?.span ?? this.span;
    if (Math.abs(target - this.span) > 0.4) {
      this.span += (target - this.span) * (1 - Math.exp(-step * 3.5));
      moving = true;
    } else {
      this.span = target;
    }
    this.frameCamera(camera, aspect);
    return moving;
  }

  /**
   * Follows a tier change: every cached pot's material moves to the new
   * quality (recompiled on its next draw), and pots thrown from now on use
   * the new detail. Says whether anything changed.
   */
  setQuality(quality: 1 | 2): boolean {
    if (quality === this.quality) return false;
    this.quality = quality;
    for (const entry of this.cache.values())
      qualityMaterial(entry.mesh.material, quality);
    return true;
  }

  dispose() {
    for (const entry of this.cache.values()) {
      entry.mesh.geometry.dispose();
      entry.mesh.material.dispose();
    }
    this.cache.clear();
    this.shown = null;
    this.queued = null;
    this.wheel.geometry.dispose();
    this.wheel.material.dispose();
    this.shadow.geometry.dispose();
    this.shadow.material.dispose();
    this.root.removeFromParent();
    this.root.clear();
  }

  /** How many pots are on the GPU; for tests. */
  get cached() {
    return this.cache.size;
  }

  get resting() {
    return this.phase === "rest";
  }

  private begin(phase: "throw" | "reclaim") {
    this.phase = phase;
    this.t = 0;
    this.wheel.visible = true;
  }

  private rest() {
    this.phase = "rest";
    this.t = 0;
    this.angle = REST;
    this.coast = 0;
    this.wheel.visible = false;
    this.uniforms(1, 1, 0);
    this.shadowFor(1);
  }

  private swap() {
    const next = this.queued;
    this.queued = null;
    if (next) this.place(next);
  }

  private advance(dt: number): boolean {
    if (this.phase === "reclaim") {
      const k = this.t / RECLAIM;
      const fire: unknown = this.mat()?.uniforms.uFire?.value;
      const thrown: unknown = this.mat()?.uniforms.uThrow?.value;
      this.uniforms(
        Math.min(typeof thrown === "number" ? thrown : 1, 1 - easeIn(k)),
        Math.min(typeof fire === "number" ? fire : 1, 1 - clamp01(k * 3)),
        1,
        0
      );
      this.wheelAt(easeOut(k * 1.6), 1);
      this.angle += WHEEL * easeIn(k) * dt;
      this.shadowFor(1 - easeIn(k));
      if (k >= 1) {
        this.swap();
        this.phase = "throw";
        this.t = DROP;
      }
      return true;
    }
    const t = this.t;
    const thrown = clamp01((t - DROP) / THROW);
    const fire = clamp01((t - FIRE_AT) / FIRE);
    this.uniforms(thrown, fire, 1);
    const drop = this.shown?.mesh;
    if (drop) drop.position.y = t < DROP ? 34 * (1 - easeOut(t / DROP)) : 0;
    const spinUp = easeOut(t / 0.6);
    const spinDown = 1 - easeOut((t - DROP - THROW) / SETTLE);
    this.angle += WHEEL * spinUp * spinDown * dt;
    const sink = easeOut((t - DROP - THROW) / 0.9);
    this.wheelAt(1 - sink, 1 - sink);
    this.shadowFor(thrown);
    if (t >= END && fire >= 1) {
      this.phase = "rest";
      this.wheel.visible = false;
      this.uniforms(1, 1, 0);
      return false;
    }
    return true;
  }

  private mat() {
    return this.shown?.mesh.material ?? null;
  }

  private uniforms(thrown: number, fire: number, wobble: number, glow = 1) {
    const m = this.mat();
    if (!m) return;
    const u = m.uniforms;
    if (u.uGlow) u.uGlow.value = glow;
    if (u.uThrow) u.uThrow.value = thrown;
    if (u.uFire) u.uFire.value = fire;
    if (u.uWobble) u.uWobble.value = wobble;
    if (u.uTime) u.uTime.value = this.t;
  }

  /** The wheel head: up (1) while throwing, sunk and gone (0) once fired. */
  private wheelAt(up: number, opacity: number) {
    this.wheel.position.y = -7 - (1 - up) * 18;
    const o = this.wheel.material.uniforms.uOpacity;
    if (o) o.value = clamp01(opacity);
    this.wheel.visible = opacity > 0.01;
  }

  /** The pot's shadow, from the lump's (0) to the finished pot's (1). */
  private shadowFor(k: number) {
    const radius = 64 + ((this.shown?.radius ?? 64) - 64) * clamp01(k);
    this.shadow.scale.set(radius * 2.7, 1, radius * 2.1);
    this.shadow.visible = this.shown !== null;
  }

  private place(entry: Entry | null) {
    if (this.shown === entry) return;
    if (this.shown) this.turntable.remove(this.shown.mesh);
    this.shown = entry;
    if (entry) {
      entry.mesh.position.y = 0;
      this.turntable.add(entry.mesh);
    }
    this.shadowFor(1);
  }

  private frameCamera(camera: PerspectiveCamera, aspect: number) {
    if (!(aspect > 0)) return;
    if (this.span === this.framedSpan && aspect === this.framedAspect) return;
    this.framedSpan = this.span;
    this.framedAspect = aspect;
    const span = this.span * MM;
    const visible =
      aspect < STAGE_ASPECT ? (span * STAGE_ASPECT) / aspect : span;
    const distance = visible / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const lookY = (span * (SHELF_LINE - 0.5)) / Math.cos(ELEVATION);
    camera.position.set(
      0,
      lookY + distance * Math.sin(ELEVATION),
      distance * Math.cos(ELEVATION)
    );
    camera.near = Math.max(0.05, distance - 6);
    camera.far = distance + 6;
    camera.lookAt(0, lookY, 0);
    camera.updateProjectionMatrix();
  }

  private entry(board: string | null): Entry | null {
    const input = decodeVessel(board);
    if (!input || !board) return null;
    const cached = this.cache.get(board);
    if (cached) {
      this.cache.delete(board);
      this.cache.set(board, cached);
      return cached;
    }
    const params = vesselParams(input);
    const section = throwSection(params, this.quality === 2 ? 72 : 52);
    const buffers = latheBuffers(section, this.quality === 2 ? 72 : 48);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(buffers.position, 3));
    geometry.setAttribute("aTarget", new BufferAttribute(buffers.target, 4));
    geometry.setAttribute("aLump", new BufferAttribute(buffers.lump, 4));
    geometry.setAttribute("aGlaze", new BufferAttribute(buffers.glaze, 4));
    geometry.setAttribute("aPhi", new BufferAttribute(buffers.phi, 1));
    geometry.setIndex(new BufferAttribute(buffers.index, 1));
    geometry.computeBoundingSphere();
    const material = vesselMaterial(params, this.quality);
    lightMaterial(material, this.light);
    const mesh = new Mesh(geometry, material);
    // The bounds hold the finished pot; the lump sits inside them.
    mesh.frustumCulled = false;
    const made: Entry = {
      key: board,
      span: stageSpan(section),
      radius: section.radius,
      mesh,
    };
    this.cache.set(board, made);
    for (const [key, old] of this.cache) {
      if (this.cache.size <= CACHE) break;
      if (old === this.shown || old === this.queued) continue;
      old.mesh.geometry.dispose();
      old.mesh.material.dispose();
      this.cache.delete(key);
    }
    return made;
  }
}
