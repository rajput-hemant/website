import {
  decodeSlice,
  PROFILE,
  ringProfile,
  TURN_S,
  turnEase,
  xylemStore,
} from "@/flavors/herbarium/lib/xylem-slice";
import {
  Color,
  CylinderGeometry,
  DataTexture,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  PlaneGeometry,
  RGBAFormat,
  ShaderMaterial,
  Vector2,
  Vector4,
  type PerspectiveCamera,
} from "three";

import { kick } from "@/lib/scene/clock";

/** The most wedges the slice's shader keeps apart; more share the last. */
export const MAX_WEDGES = 24;

/** The disc's radius (to the bark's outside) and thickness, in its own units: the wood runs to 1. */
const BARK = 1.035;
/** A slab sawn thick enough that its edge reads (the drawing's `--slice-thick`). */
export const THICK = 0.2;
/**
 * How far the slice lies back toward the reader (radians): 14 degrees, so
 * the sawn edge and the bark's lower round show. The drawing lies back by
 * the same angle under the same eye (`.xylem__tilt`), so the two coincide.
 */
export const TILT = (14 * Math.PI) / 180;
/**
 * World units per disc unit: the camera (fov 18 at z 14) sees 2.217 units
 * above the middle of the slot, and the drawn disc's wood (radius 100 of a
 * 268 box) fills 100 / 134 of that, so the lit slice lands on the drawing.
 */
const UNIT = 14 * Math.tan((9 * Math.PI) / 180) * (100 / 134);

const TOP_VERTEX = /* glsl */ `
varying vec2 vP;
void main() {
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * The cut face: the ring profile looked up along the wood's own waved
 * radius (as the drawing waves it), earlywood and latewood and the year
 * lines; each station's wedge tinted, the one under the needle stronger
 * and its edges catching the light as if it stood a hair proud; dashed rays
 * between wedges; the bark's crust round the rim. The height the saw left
 * (latewood proud of earlywood, plus the arcs of the blade's passes) is
 * shaded against a lamp held low at the upper left, fixed while the wood
 * turns under it, so the marks catch and lose the light as it turns.
 */
const TOP_FRAGMENT = /* glsl */ `
uniform sampler2D uProfile;
uniform vec4 uWedges[${MAX_WEDGES}];
uniform float uCount;
uniform float uCurrent;
uniform float uGap;
uniform float uPith;
uniform vec3 uWood;
uniform vec3 uLate;
uniform vec3 uYear;
uniform vec3 uLeaf;
uniform vec3 uAccent;
uniform vec3 uInk;
uniform vec3 uBark;
uniform vec2 uLamp;
uniform vec2 uLampLocal;
varying vec2 vP;

const float TAU = 6.28318530718;
const float PI = 3.14159265359;

float wave(float a) {
  return 1.0 + 0.018 * sin(3.0 * a + 0.7) + 0.01 * sin(7.0 * a + 2.1);
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

/** To and from sRGB, near enough: the face is composed as the drawing is, in sRGB. */
vec3 toS(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
vec3 toL(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }

/** Whether a point of the face lies in the wedge under the needle. */
float inCurrent(vec2 p) {
  float r = length(p);
  float a = atan(p.x, p.y);
  if (a < 0.0) a += TAU;
  float rr = r / wave(a);
  float span = TAU / max(uCount, 1.0);
  float k = mod(floor(a / span + 0.5), max(uCount, 1.0));
  if (abs(k - uCurrent) > 0.5) return 0.0;
  vec4 w = uWedges[0];
  for (int i = 0; i < ${MAX_WEDGES}; i++) {
    if (float(i) == k) w = uWedges[i];
  }
  float da = abs(mod(a - k * span + PI, TAU) - PI);
  return step(w.x, rr) * step(rr, w.y) * step(da, span * 0.5 - uGap);
}

void main() {
  float r = length(vP);
  float a = atan(vP.x, vP.y);
  if (a < 0.0) a += TAU;
  float rr = r / wave(a);
  vec3 color;
  float h;
  if (rr > 1.0) {
    // The bark's crust: furrowed round the rim, rough across it.
    float furrow = 0.5 + 0.5 * sin(a * 70.0 + 4.0 * sin(a * 9.0));
    float grit = hash(floor(vP * 160.0));
    color = toS(uBark) * (0.82 + 0.14 * furrow + 0.08 * grit);
    h = 0.6 + 0.4 * furrow;
  } else {
    vec4 g = texture2D(uProfile, vec2(rr, 0.5));
    color = mix(toS(uWood), toS(uLate), 0.9 * g.r);
    color = mix(color, toS(uYear), 0.85 * g.g);
    h = g.b;
    float span = TAU / max(uCount, 1.0);
    float k = mod(floor(a / span + 0.5), max(uCount, 1.0));
    vec4 w = uWedges[0];
    for (int i = 0; i < ${MAX_WEDGES}; i++) {
      if (float(i) == k) w = uWedges[i];
    }
    float da = abs(mod(a - k * span + PI, TAU) - PI);
    float halfw = span * 0.5;
    float inBand = step(w.x, rr) * step(rr, w.y) * step(da, halfw - uGap);
    float current = 1.0 - step(0.5, abs(k - uCurrent));
    vec3 band = toS(w.z > 0.5 ? uAccent : uLeaf);
    // Tinted as the drawing tints its wedges (fill 0.26, the one under the
    // needle 0.62), each outlined in its own colour, the current in ink.
    color = mix(color, band, inBand * (0.26 + 0.36 * current));
    float side = (halfw - uGap - da) * r;
    float rim = min(side, min(rr - w.x, w.y - rr));
    float edge = inBand * (1.0 - smoothstep(0.003, 0.0075, rim));
    color = mix(color, current > 0.5 ? toS(uInk) : band, edge * (current > 0.5 ? 0.85 : 0.6));
    // The wedge under the needle stands proud: its sides and rim catch the
    // lamp, and it throws a short shadow away from it.
    float lip = inBand * current * (1.0 - smoothstep(0.0, 0.016, rim));
    h += 0.9 * lip;
    float shade = 0.5 * inCurrent(vP + uLampLocal * 0.045)
      + 0.5 * inCurrent(vP + uLampLocal * 0.025);
    color *= 1.0 - 0.38 * shade * (1.0 - inBand * current);
    if (uCount > 1.5) {
      float off = abs(da - halfw) * r;
      float dash = step(0.5, fract(r * 34.0));
      float ray = (1.0 - smoothstep(0.002, 0.006, off)) * dash * step(uPith, rr);
      color = mix(color, toS(uInk), 0.3 * ray);
    }
    color = mix(color, toS(uYear), 0.8 * g.a);
  }
  color = toL(color);
  // The saw's passes: long arcs from a blade whose middle is off the slice.
  float d = length(vP - vec2(-3.6, 1.1));
  float saw = 0.5 + 0.5 * sin(d * 70.0 + 0.8 * sin(d * 9.0));
  h = 0.8 * h + 0.2 * saw;
  vec2 grad = vec2(dFdx(h), dFdy(h));
  // The lamp is low: it rakes across the face, so the saw's marks and the
  // proud wedge catch and lose it as the wood turns under it.
  float lit = clamp(dot(grad, uLamp) * 3.2, -1.0, 1.0);
  color *= 0.94 + 0.36 * lit;
  // The lamp falls off toward the lower right of the face.
  color *= 1.04 - 0.08 * clamp(dot(vP, vec2(0.45, -0.45)), -1.0, 1.0);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

const SIDE_VERTEX = /* glsl */ `
varying vec3 vPos;
varying vec3 vNormal;
void main() {
  vPos = position;
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/** The bark round the edge: furrows along the stem, lit from the upper left. */
const SIDE_FRAGMENT = /* glsl */ `
uniform vec3 uBark;
varying vec3 vPos;
varying vec3 vNormal;
void main() {
  float a = atan(vPos.x, vPos.y);
  float furrow = 0.5 + 0.5 * sin(a * 70.0 + 4.0 * sin(a * 9.0) + vPos.z * 30.0);
  vec3 lamp = normalize(vec3(-0.55, 0.65, 0.55));
  float diffuse = max(dot(normalize(vNormal), lamp), 0.0);
  vec3 color = uBark * (0.4 + 0.25 * furrow + 0.45 * diffuse);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

const SHADOW_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/** A soft shadow on the paper under the slice, off to the lower right. */
const SHADOW_FRAGMENT = /* glsl */ `
uniform float uStrength;
varying vec2 vUv;
void main() {
  float d = length(vUv * 2.0 - 1.0);
  float a = uStrength * (1.0 - smoothstep(0.7, 0.98, d));
  gl_FragColor = vec4(vec3(0.0), a);
  #include <colorspace_fragment>
}
`;

export type SliceColors = {
  ink: string;
  leaf: string;
  dried: string;
  accent: string;
  sheet: string;
};

/**
 * The xylarium slice: a disc of wood cut across the field record, its face
 * shaded from the same ring model as the drawn disc (`lib/xylem.ts`), turned
 * under the page's needle through `xylemStore`. It eases a turn with the
 * drawing's own curve and time, so the numbers drawn round it keep pace;
 * under the hand it follows at once. It only moves while a turn runs.
 */
export class Slice {
  readonly root = new Group();
  private readonly tilt = new Group();
  private readonly spin = new Group();
  private readonly geometry = new CylinderGeometry(BARK, BARK, THICK, 160, 1);
  private readonly shadowGeometry = new PlaneGeometry(2.5, 2.5);
  private readonly grain = new Uint8Array(PROFILE * 4);
  private readonly profile = new DataTexture(
    this.grain,
    PROFILE,
    1,
    RGBAFormat
  );
  private readonly wedges = Array.from(
    { length: MAX_WEDGES },
    () => new Vector4()
  );
  private readonly u = {
    uProfile: { value: this.profile },
    uWedges: { value: this.wedges },
    uCount: { value: 1 },
    uCurrent: { value: 0 },
    uGap: { value: 0 },
    uPith: { value: 0.07 },
    uWood: { value: new Color() },
    uLate: { value: new Color() },
    uYear: { value: new Color() },
    uLeaf: { value: new Color() },
    uAccent: { value: new Color() },
    uInk: { value: new Color() },
    uBark: { value: new Color() },
    uLamp: { value: new Vector2(-0.6, 0.8) },
    /** The lamp's direction in the turning wood's own frame (for the wedge's shadow). */
    uLampLocal: { value: new Vector2(-0.6, 0.8) },
  };
  private readonly top: ShaderMaterial;
  private readonly side: ShaderMaterial;
  private readonly shadow: ShaderMaterial;
  private board: string | null = null;
  private angle = 0;
  private from = 0;
  private to = 0;
  private startedAt = 0;
  private turning = false;
  private framedAspect = 0;
  private readonly offStore: () => void;
  private readonly mixA = new Color();
  private readonly mixB = new Color();
  private readonly mixC = new Color();

  constructor() {
    this.profile.magFilter = LinearFilter;
    this.profile.minFilter = LinearMipmapLinearFilter;
    this.profile.generateMipmaps = true;
    this.top = new ShaderMaterial({
      vertexShader: TOP_VERTEX,
      fragmentShader: TOP_FRAGMENT,
      uniforms: this.u,
    });
    this.side = new ShaderMaterial({
      vertexShader: SIDE_VERTEX,
      fragmentShader: SIDE_FRAGMENT,
      uniforms: { uBark: { value: this.u.uBark.value } },
    });
    this.shadow = new ShaderMaterial({
      vertexShader: SHADOW_VERTEX,
      fragmentShader: SHADOW_FRAGMENT,
      uniforms: { uStrength: { value: 0.22 } },
      transparent: true,
      depthWrite: false,
    });
    // The cylinder stands on y; laid on z its top cap faces the camera.
    this.geometry.rotateX(Math.PI / 2);
    const disc = new Mesh(this.geometry, [this.side, this.top, this.side]);
    const shade = new Mesh(this.shadowGeometry, this.shadow);
    shade.position.set(0.07, -0.12, -THICK);
    this.spin.add(disc);
    this.tilt.add(shade, this.spin);
    this.tilt.rotation.x = -TILT;
    this.tilt.scale.setScalar(UNIT);
    this.root.add(this.tilt);
    this.root.visible = false;

    const turn = xylemStore.getState();
    this.angle = this.from = this.to = turn.turn;
    this.offStore = xylemStore.subscribe((next) => {
      this.u.uCurrent.value = next.current;
      if (next.dragging) {
        this.turning = false;
        this.angle = this.from = this.to = next.turn;
      } else if (next.turn !== this.to) {
        this.from = this.angle;
        this.to = next.turn;
        this.startedAt = performance.now();
        this.turning = true;
      }
      kick();
    });
  }

  /** Shows the slice a board asks for; false (and nothing changes) if it is not one. */
  show(board: string | null): boolean {
    if (!board) return false;
    if (board === this.board) return true;
    const disc = decodeSlice(board);
    if (!disc) return false;
    this.board = board;
    this.grain.set(ringProfile(disc));
    this.profile.needsUpdate = true;
    const u = this.u;
    this.wedges.forEach((v, i) => {
      const w = disc.wedges[Math.min(i, disc.wedges.length - 1)];
      if (w) v.set(w.inner, w.outer, w.open ? 1 : 0, 0);
    });
    const count = disc.wedges.length;
    u.uCount.value = count;
    u.uPith.value = disc.pith;
    u.uGap.value =
      count > 1 ? (Math.min(3, (360 / count) * 0.06) * Math.PI) / 180 : 0;
    const turn = xylemStore.getState();
    u.uCurrent.value = turn.current;
    this.turning = false;
    this.angle = this.from = this.to = turn.turn;
    return true;
  }

  setColors(colors: SliceColors) {
    const u = this.u;
    const dried = this.mixA.setStyle(colors.dried).convertLinearToSRGB();
    const ink = this.mixB.setStyle(colors.ink).convertLinearToSRGB();
    const sheet = this.mixC.setStyle(colors.sheet).convertLinearToSRGB();
    // The drawing's own mixes (`.xylem__ground`, `__late`, `__year`,
    // `__bark`), mixed as CSS mixes, in sRGB: the same wood in both, and in
    // lamplight the bark lightens toward the ink as the drawing's does.
    const mix = (out: Color, a: Color, b: Color, bShare: number) =>
      out.copy(a).lerp(b, bShare).convertSRGBToLinear();
    mix(u.uWood.value, dried, sheet, 0.68);
    mix(u.uLate.value, dried, ink, 0.3);
    mix(u.uYear.value, dried, ink, 0.55);
    mix(u.uBark.value, dried, ink, 0.45);
    u.uLeaf.value.setStyle(colors.leaf);
    u.uAccent.value.setStyle(colors.accent);
    u.uInk.value.copy(ink).convertSRGBToLinear();
  }

  /** Advances a running turn and frames the camera; whether it still moves. */
  frame(camera: PerspectiveCamera, aspect: number): boolean {
    let moving = false;
    if (this.turning) {
      const p = (performance.now() - this.startedAt) / (TURN_S * 1000);
      this.angle = this.from + (this.to - this.from) * turnEase(p);
      if (p >= 1) {
        this.angle = this.to;
        this.turning = false;
      } else moving = true;
    }
    // The drawing turns clockwise on screen for a positive turn.
    const spin = (-this.angle * Math.PI) / 180;
    this.spin.rotation.z = spin;
    // The lamp stays put while the wood turns: carry it into the wood's frame.
    const lamp = this.u.uLamp.value;
    const c = Math.cos(-spin);
    const sn = Math.sin(-spin);
    this.u.uLampLocal.value.set(
      lamp.x * c - lamp.y * sn,
      lamp.x * sn + lamp.y * c
    );
    if (aspect !== this.framedAspect && aspect > 0) {
      this.framedAspect = aspect;
      camera.aspect = aspect;
      camera.setViewOffset(2000 * aspect, 2000, 0, 0, 2000 * aspect, 2000);
    }
    return moving;
  }

  /** Lets the next frame set the camera again (after another view framed it). */
  invalidate() {
    this.framedAspect = 0;
  }

  dispose() {
    this.offStore();
    this.geometry.dispose();
    this.shadowGeometry.dispose();
    this.profile.dispose();
    this.top.dispose();
    this.side.dispose();
    this.shadow.dispose();
    this.root.removeFromParent();
  }
}
