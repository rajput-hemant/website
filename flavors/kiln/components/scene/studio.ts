import { MAX_LIFT } from "@/flavors/kiln/lib/look";
import {
  cutDepth,
  cutFaceFloats,
  writeCutFace,
} from "@/flavors/kiln/lib/vessel/cut";
import { decodeVessel, vesselParams } from "@/flavors/kiln/lib/vessel/form";
import { clays, glazes, type GlazeId } from "@/flavors/kiln/lib/vessel/glaze";
import { latheBuffers } from "@/flavors/kiln/lib/vessel/lathe";
import {
  ELEVATION,
  SHELF_LINE,
  STAGE_ASPECT,
  stageSpan,
} from "@/flavors/kiln/lib/vessel/plate";
import { throwSection, type Section } from "@/flavors/kiln/lib/vessel/profile";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  ShapeUtils,
  Vector2,
  type PerspectiveCamera,
} from "three";

import { COAST_DRAG } from "./turn";
import {
  capMaterial,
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
/**
 * How fast the wall rises under a held hand, against a free throw: a hand
 * pulls slower than the wheel left to itself, so the wall takes about five
 * seconds to come up and there is time to feel it.
 */
const HELD_RATE = 0.5;
/** The wheel's speed while throwing, radians a second: slow, a potter's pace. */
const WHEEL = 1.9;
/** The angle a pot comes to rest at, so the drips face the window. */
const REST = -0.35;
/** How fast a flung pot slows, per second, and below what speed it stops. */
const DRAG = COAST_DRAG;
const STOP = 0.002;
/** A pot set down on the shelf arrives turned this far from its rest, then comes round. */
const PRESENT_FROM = 2.3;
/** How quickly it comes round, per second. */
const PRESENT_RATE = 2.4;
/** The dip: the new glaze runs down from the rim over this long, in seconds. */
const DIP = 1.15;
/** Above this wheel speed, radians a second, the wet lines are at their strongest. */
const SPIN_FULL = 7;
/** Plane depth (world units) that cuts nothing. */
const UNCUT = 1e3;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 3;
const easeIn = (t: number) => clamp01(t) ** 2;

type Glazing = { pool: Color; base: Color; thin: Color; gloss: number };

type Entry = {
  key: string;
  span: number;
  radius: number;
  height: number;
  dip: number;
  clay: Color;
  /** The pot's own glaze, to come back to after a test dip. */
  own: Glazing;
  section: Section;
  mesh: Mesh<BufferGeometry, ShaderMaterial>;
  /** The cut face, built the first time this pot is cut. */
  cap: {
    geometry: BufferGeometry;
    positions: Float32Array;
    triangles: Uint32Array;
  } | null;
};

const glazing = (id: GlazeId, into?: Glazing): Glazing => {
  const g = glazes[id];
  const out = into ?? {
    pool: new Color(),
    base: new Color(),
    thin: new Color(),
    gloss: 0,
  };
  out.pool.set(g.pool);
  out.base.set(g.base);
  out.thin.set(g.thin);
  out.gloss = g.gloss;
  return out;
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
  /**
   * The view's tilt, radians above the catalogue's own angle: up to look
   * down into the pot, below 0 to bring the eye down to its height. Set by
   * a hand, a key or "Look inside" (`setLift` in `turn.ts`), and held; the
   * studio eases to it.
   */
  lift?: number;
};

/** How fast the view eases to the hand's tilt, and back, per second. */
const LIFT_RATE = 10;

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
  private readonly cap: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly cache = new Map<string, Entry>();
  private shown: Entry | null = null;
  private queued: Entry | null = null;
  private phase: "rest" | "reclaim" | "throw" = "rest";
  private t = 0;
  /**
   * A hand on the throw: "held" pulls the wall up only while the button is
   * held, "rested" leaves it standing where the hand let go (the wheel runs
   * down and the clock sleeps), "none" runs it through to the firing.
   */
  private hand: "none" | "held" | "rested" = "none";
  private angle = REST;
  private coast = 0;
  private span = 300;
  private framedSpan = -1;
  private framedAspect = -1;
  private framedLift = -1;
  /** The view's tilt above the catalogue's angle now, radians. */
  private lift = 0;
  /** Where a presented pot is coming round to, or null. */
  private aim: number | null = null;
  private lastAngle = REST;
  /** The wheel's speed, 0 to 1, smoothed. */
  private spin = 0;
  private cutNow = 0;
  private cutTarget = 0;
  private cutDrawn = -1;
  /** The glaze the pot is dipped in (null: its own) and how far the dip has run. */
  private dipped: GlazeId | null = null;
  private dipK = 1;
  private readonly dipGlaze: Glazing = glazing("celadon");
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
    this.cap = new Mesh(new BufferGeometry(), capMaterial());
    this.cap.visible = false;
    this.cap.frustumCulled = false;
    this.root.add(this.cap);
  }

  /**
   * Shows the pot a board names: at rest, thrown from a lump, or set down
   * and turned round to its best side ("present", for the shelf).
   */
  show(board: string | null, mode: "instant" | "throw" | "present") {
    const entry = this.entry(board);
    if (!entry) {
      this.place(null);
      this.phase = "rest";
      return;
    }
    if (mode === "present") {
      this.place(entry);
      this.rest();
      this.span = entry.span;
      this.angle = REST + PRESENT_FROM;
      this.lastAngle = this.angle;
      this.aim = REST;
      return;
    }
    if (mode === "instant" || !this.shown) {
      this.place(entry);
      // Framed as its poster from the first frame: the span eases only when
      // one piece follows another, never from the studio's empty default
      // (which drew the first live pot about 15 percent larger than its
      // plate and shrank it into place).
      this.span = entry.span;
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

  /**
   * Throws the shown pot again, from the lump. `hold` puts a hand on it:
   * the wall rises only while held (see `hold`). A hand back on a throw it
   * rested picks it up where it stood rather than starting again.
   */
  rethrow(hold = false) {
    if (!this.shown) return;
    if (hold && this.hand !== "none" && this.phase !== "rest") {
      this.hand = "held";
      return;
    }
    this.queued = this.shown;
    this.begin("reclaim");
    this.hand = hold ? "held" : "none";
  }

  /** The hand lets go: `run` lets the throw run on to the firing, else it rests. */
  letGo(run: boolean) {
    if (this.hand === "none") return;
    this.hand = run ? "none" : "rested";
  }

  /** True while a throw stands where a hand let go of it, unfired. */
  get standing() {
    return this.hand === "rested" && this.phase !== "rest";
  }

  /** How far the wall is up while a hand holds or rests a throw, 0 to 1; else null. */
  get pulled(): number | null {
    if (this.hand === "none" || this.phase === "rest") return null;
    return this.phase === "reclaim" ? 0 : clamp01((this.t - DROP) / THROW);
  }

  /**
   * Dips the pot on show in another glaze (null: back to its own): the
   * colours change and the glaze runs down from the rim.
   */
  dip(glaze: GlazeId | null, animate: boolean) {
    if (glaze === this.dipped) return;
    this.finishStanding();
    this.dipped = glaze;
    if (glaze) glazing(glaze, this.dipGlaze);
    this.paint(this.shown);
    this.dipK = animate && this.shown ? 0 : 1;
    this.dipAt(this.dipK);
  }

  /** Cuts the pot, 0 (whole) to 1 (a half-section through the axis). */
  setCut(amount: number, animate: boolean) {
    const target = Math.min(1, Math.max(0, amount));
    if (target !== this.cutTarget) this.finishStanding();
    this.cutTarget = target;
    if (!animate) this.cutNow = this.cutTarget;
    this.applyCut();
  }

  setColors(light: StudioLight, shadow: string, wheel: string) {
    this.light = light;
    lightMaterial(this.cap.material, light);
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
      this.aim = null;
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
      if (this.aim !== null) {
        if (this.coast !== 0) this.aim = null;
        else {
          const left = this.aim - this.angle;
          if (Math.abs(left) < 0.003) {
            this.angle = this.aim;
            this.aim = null;
          } else {
            this.angle += left * (1 - Math.exp(-step * PRESENT_RATE));
          }
          moving = true;
        }
      }
    }
    this.turntable.rotation.y = this.angle;
    if (this.spinAt(step)) moving = true;
    // The cut waits while the pot is on the wheel (see `advance`).
    if (this.phase === "rest") {
      if (Math.abs(this.cutTarget - this.cutNow) > 0.0005) {
        this.cutNow +=
          (this.cutTarget - this.cutNow) * (1 - Math.exp(-step * 9));
        moving = true;
      } else {
        this.cutNow = this.cutTarget;
      }
    }
    this.applyCut();
    if (this.dipK < 1) {
      this.dipK = Math.min(1, this.dipK + step / DIP);
      this.dipAt(this.dipK);
      moving = true;
    }

    const lift = turn.lift ?? 0;
    if (Math.abs(lift - this.lift) > 0.0008) {
      this.lift += (lift - this.lift) * (1 - Math.exp(-step * LIFT_RATE));
      moving = true;
    } else {
      this.lift = lift;
    }

    const look = this.mat()?.uniforms.uLook;
    if (look) look.value = clamp01(this.lift / MAX_LIFT);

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
    for (const entry of this.cache.values()) this.free(entry);
    this.cache.clear();
    this.shown = null;
    this.queued = null;
    this.wheel.geometry.dispose();
    this.wheel.material.dispose();
    this.shadow.geometry.dispose();
    this.shadow.material.dispose();
    this.cap.material.dispose();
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

  /**
   * The view's eased tilt now, radians above the catalogue's angle: the
   * stage's CSS shelf follows it, so the pot and its shelf tilt as one.
   */
  get viewLift() {
    return this.lift;
  }

  /** True while the wheel head is on the stage (a throw, or a reclaim). */
  get onWheel() {
    return this.wheel.visible;
  }

  /** Smooths the wheel's speed into the shader; says whether it still changes. */
  private spinAt(step: number): boolean {
    const speed = step > 0 ? Math.abs(this.angle - this.lastAngle) / step : 0;
    this.lastAngle = this.angle;
    const target = Math.min(1, speed / SPIN_FULL);
    const next = this.spin + (target - this.spin) * (1 - Math.exp(-step * 6));
    const settled = Math.abs(next - target) < 0.004;
    this.spin = settled ? target : next;
    const u = this.mat()?.uniforms.uSpin;
    if (u) u.value = this.spin;
    return !settled || this.spin > 0;
  }

  /** The dip's sweep, 0 (the new glaze at the rim) to 1 (down to its line). */
  private dipAt(k: number) {
    const shown = this.shown;
    const u = this.mat()?.uniforms.uDip;
    if (!shown || !u) return;
    u.value = shown.dip + (shown.height + 24 - shown.dip) * (1 - easeOut(k));
  }

  /** Writes the cut into the shader and the cut face, only when it changed. */
  private applyCut() {
    const shown = this.shown;
    const u = this.mat()?.uniforms.uCut;
    // No cut while the pot is reclaimed or thrown: there is no wall yet.
    const cutting =
      shown !== null && this.cutNow > 0.001 && this.phase === "rest";
    this.cap.visible = cutting;
    if (!shown || !u) return;
    if (!cutting) {
      u.value = UNCUT;
      this.cutDrawn = -1;
      return;
    }
    const depth = cutDepth(shown.section, this.cutNow);
    u.value = depth * MM;
    if (
      this.cutDrawn === this.cutNow &&
      this.cap.geometry === shown.cap?.geometry
    )
      return;
    const cap = this.capOf(shown);
    writeCutFace(shown.section, cap.triangles, depth, cap.positions);
    const attr = cap.geometry.getAttribute("position");
    attr.needsUpdate = true;
    this.cap.geometry = cap.geometry;
    this.cutDrawn = this.cutNow;
  }

  /**
   * The cut face for a pot: its section triangulated once at depth 0, then
   * clipped and mapped onto the plane per cut by `writeCutFace`.
   */
  private capOf(entry: Entry) {
    if (entry.cap) return entry.cap;
    const contour = entry.section.points.map((p) => new Vector2(p.r, p.y));
    const faces = ShapeUtils.triangulateShape(contour, []);
    const triangles = new Uint32Array(faces.length * 3);
    faces.forEach(([a = 0, b = 0, c = 0], i) =>
      triangles.set([a, b, c], i * 3)
    );
    const positions = new Float32Array(cutFaceFloats(triangles.length));
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    entry.cap = { geometry, positions, triangles };
    return entry.cap;
  }

  /** Puts a pot's glaze uniforms to its own glaze or the dip's. */
  private paint(entry: Entry | null) {
    if (!entry) return;
    const g = this.dipped ? this.dipGlaze : entry.own;
    const u = entry.mesh.material.uniforms;
    if (u.uPool?.value instanceof Color) u.uPool.value.copy(g.pool);
    if (u.uBase?.value instanceof Color) u.uBase.value.copy(g.base);
    if (u.uThin?.value instanceof Color) u.uThin.value.copy(g.thin);
    if (u.uGloss) u.uGloss.value = g.gloss;
    if (u.uDip) u.uDip.value = entry.dip;
  }

  private free(entry: Entry) {
    entry.mesh.geometry.dispose();
    entry.mesh.material.dispose();
    entry.cap?.geometry.dispose();
  }

  /**
   * The wire or a tile on a throw left standing: there is no fired wall to
   * cut or dip yet, so the kiln takes the pot and both follow once it rests.
   */
  private finishStanding() {
    if (this.standing) this.hand = "none";
  }

  private begin(phase: "throw" | "reclaim") {
    this.hand = "none";
    this.phase = phase;
    this.t = 0;
    this.wheel.visible = true;
  }

  private rest() {
    this.phase = "rest";
    this.t = 0;
    this.angle = REST;
    this.lastAngle = REST;
    this.aim = null;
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
    if (this.hand !== "none" && this.t >= DROP) {
      // The wall is up: the kiln takes it from here.
      if (this.t >= DROP + THROW) this.hand = "none";
      else if (this.hand === "rested") {
        // Left standing: time stops and the wheel runs down (`spinAt`).
        this.t -= dt;
        return false;
      } else {
        // Held: the wall rises at a hand's pace.
        this.t -= dt * (1 - HELD_RATE);
      }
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
      // A pot thrown again comes off the wheel whole; the wire, still set,
      // draws through it again from the outside.
      this.cutNow = 0;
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
      this.paint(entry);
      const u = this.cap.material.uniforms;
      if (u.uClay?.value instanceof Color) u.uClay.value.copy(entry.clay);
      if (u.uHeight) u.uHeight.value = entry.height;
    }
    this.cutDrawn = -1;
    this.applyCut();
    this.shadowFor(1);
  }

  private frameCamera(camera: PerspectiveCamera, aspect: number) {
    if (!(aspect > 0)) return;
    if (
      this.span === this.framedSpan &&
      aspect === this.framedAspect &&
      this.lift === this.framedLift
    )
      return;
    this.framedSpan = this.span;
    this.framedAspect = aspect;
    this.framedLift = this.lift;
    const elevation = ELEVATION + this.lift;
    const span = this.span * MM;
    const visible =
      aspect < STAGE_ASPECT ? (span * STAGE_ASPECT) / aspect : span;
    const distance = visible / 2 / Math.tan((camera.fov * Math.PI) / 360);
    // The point the camera turns about is set so the foot's centre stays on
    // the shelf line at any tilt: the eye rises over the pot, the pot does
    // not lift off its shelf or sink through it (the stage's CSS shelf
    // widens with the same angle, `shelfView`).
    const lookY = (span * (SHELF_LINE - 0.5)) / Math.cos(elevation);
    camera.position.set(
      0,
      lookY + distance * Math.sin(elevation),
      distance * Math.cos(elevation)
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
    const material = vesselMaterial(params, this.quality, {
      mouth: Math.min(
        section.points[section.inside]?.r ?? section.rim * 0.9,
        section.rim - 1
      ),
      floor: section.floor,
    });
    lightMaterial(material, this.light);
    const mesh = new Mesh(geometry, material);
    // The bounds hold the finished pot; the lump sits inside them.
    mesh.frustumCulled = false;
    const made: Entry = {
      key: board,
      span: stageSpan(section),
      radius: section.radius,
      height: section.height,
      dip: params.dip,
      clay: new Color(clays[params.clay].fired),
      own: glazing(params.glaze),
      section,
      mesh,
      cap: null,
    };
    this.cache.set(board, made);
    for (const [key, old] of this.cache) {
      if (this.cache.size <= CACHE) break;
      if (old === this.shown || old === this.queued) continue;
      this.free(old);
      this.cache.delete(key);
    }
    return made;
  }
}
