import {
  decodeBoard,
  figureItem,
} from "@/flavors/ringdown/lib/harmonograph/board";
import {
  dialFigureNow,
  dialVersion,
  onDialFigure,
} from "@/flavors/ringdown/lib/harmonograph/dial";
import {
  figureFor,
  latestYear,
  MAX_POINTS,
  nudged,
  pointCount,
  positionAt,
  traceInto,
  type Figure,
} from "@/flavors/ringdown/lib/harmonograph/figure";
import {
  onPageHover,
  pageHover,
} from "@/flavors/ringdown/lib/harmonograph/hover";
import {
  ARM_ROOT_Y,
  CARD,
  frameFor,
  PEN,
  PIVOTS,
  SOLIDS,
  TOP_TRAVEL,
  type Frame,
  type Material,
} from "@/flavors/ringdown/lib/harmonograph/instrument";
import { onNudge, takeNudge } from "@/flavors/ringdown/lib/harmonograph/nudge";
import {
  penDone,
  sceneHolds,
  sceneTakes,
  swingsAfter,
} from "@/flavors/ringdown/lib/harmonograph/pen-clock";
import {
  clearDrawnBob,
  onTuning,
  setDrawnBob,
  SWING_PERIODS,
  swingAngle,
  tuningNow,
} from "@/flavors/ringdown/lib/harmonograph/pendulum";
import { onScrub, scrubNow } from "@/flavors/ringdown/lib/harmonograph/scrub";
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  Matrix4,
  Mesh,
  Quaternion,
  ShaderMaterial,
  Vector2,
  Vector3,
  type PerspectiveCamera,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { sceneStore } from "@/lib/scene/store";

import { probe } from "./pointer";

/** How fast the swing dies once the pen has lifted, per second. */
const STILL = 2.6;
/** Swings a second the dying swing still runs at once the pen is up. */
const RATE_AFTER = 1.6;
/** Below this the pendulums are at rest and the clock may sleep. */
const AT_REST = 0.0025;
/** The ink's half width on the card (table units) and its least, in pixels. */
const INK_HALF = 0.0011;
const INK_MIN_PX = 1.2;
/** The card's surface, a hair above the paper solid. */
const INK_Y = CARD.center[1] + 0.0007;
/** How high the pen lifts from the card when a figure is done. */
const LIFT = 0.035;
/** The engraving's hatch: a line every 5 drawing units, 0.55 wide, at 38°. */
const HATCH_EVERY = 5;
const HATCH_WIDTH = 0.55;

const INK_VERTEX = /* glsl */ `
uniform vec2 uResolution;
uniform float uHalf;
uniform float uMinPx;
attribute vec2 aNormal;
attribute float aSide;
attribute float aIndex;
varying float vSide;
varying float vIndex;
varying float vCover;
void main() {
  mat4 mvp = projectionMatrix * modelViewMatrix;
  vec4 c = mvp * vec4(position, 1.0);
  vec4 e = mvp * vec4(position + vec3(aNormal.x, 0.0, aNormal.y) * uHalf, 1.0);
  vec2 half_res = uResolution * 0.5;
  float px = length(e.xy / e.w * half_res - c.xy / c.w * half_res);
  // Too fine for the screen: drawn a little wider and lighter, as ink is.
  float grow = px < uMinPx ? uMinPx / max(px, 1e-4) : 1.0;
  vCover = clamp(sqrt(px / uMinPx), 0.85, 1.0);
  vec3 p = position + vec3(aNormal.x, 0.0, aNormal.y) * uHalf * grow * aSide;
  vSide = aSide;
  vIndex = aIndex;
  gl_Position = mvp * vec4(p, 1.0);
}
`;

const INK_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
uniform float uHead;
uniform float uOpacity;
varying float vSide;
varying float vIndex;
varying float vCover;
void main() {
  if (vIndex > uHead) discard;
  float edge = 1.0 - abs(vSide);
  float aa = fwidth(vSide);
  float alpha = clamp(edge / max(aa, 1e-4), 0.0, 1.0) * vCover * uOpacity;
  // The wet line at the pen is a touch darker for a moment.
  alpha *= 0.82 + 0.18 * smoothstep(uHead - 24.0, uHead, vIndex);
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(uInk, alpha);
  #include <colorspace_fragment>
}
`;

/**
 * Every solid of the instrument, in one mesh and one draw. Each vertex
 * names the rig that moves it (`aRig`, an index into `uRig`), its tone
 * (`aTone`) and how its edges are drawn (`aEdge`: a box's four sides, a
 * turning's ends and silhouette, a cap's rim). The look is the poster's:
 * flat engraver's tones, wood hatched at 38 degrees in screen space at the
 * engraving's own pitch, turned metal shaded across by a band like the
 * engraving's gradient, and every edge in a fine ink line. No textures,
 * no environment map and no lights: it is all in the shader.
 */
const SOLID_VERTEX = /* glsl */ `
uniform mat4 uRig[8];
attribute float aRig;
attribute float aTone;
attribute float aEdge;
varying vec3 vNormal;
varying vec3 vView;
varying vec2 vUv;
varying float vTone;
varying float vEdge;
void main() {
  mat4 rig = uRig[int(aRig + 0.5)];
  vec4 world = modelMatrix * rig * vec4(position, 1.0);
  vec4 view = viewMatrix * world;
  vNormal = normalize(mat3(viewMatrix) * mat3(modelMatrix) * mat3(rig) * normal);
  vView = -view.xyz;
  vUv = uv;
  vTone = aTone;
  vEdge = aEdge;
  gl_Position = projectionMatrix * view;
}
`;

const SOLID_FRAGMENT = /* glsl */ `
uniform vec3 uTone[6];
uniform vec3 uLine;
uniform float uHatchAlpha;
uniform float uPitch;
uniform float uHatchWidth;
uniform float uLineWidth;
uniform vec3 uKey;
varying vec3 vNormal;
varying vec3 vView;
varying vec2 vUv;
varying float vTone;
varying float vEdge;

// A line of ink: 1 within half its width of the edge (d in pixels), soft by a pixel.
float ink(float d, float width) {
  return 1.0 - smoothstep(width * 0.5 - 0.5, width * 0.5 + 0.5, d);
}

// The engraver's parallel lines, in screen space at the poster's pitch.
float hatch(vec2 dir) {
  float v = dot(gl_FragCoord.xy, dir) / uPitch;
  float d = min(fract(v), 1.0 - fract(v)) * uPitch;
  return ink(d, uHatchWidth);
}

void main() {
  int tone = int(vTone + 0.5);
  vec3 base = uTone[0];
  for (int i = 1; i < 6; i++) {
    if (i == tone) base = uTone[i];
  }
  vec3 n = normalize(vNormal);
  vec3 eye = normalize(vView);
  float lit = clamp(dot(n, uKey), 0.0, 1.0);
  float a = 0.0;

  // The wood is hatched; the apron's end grain closer, and both deeper in shadow.
  bool wood = tone == 0 || tone == 1;
  if (wood) {
    float h = hatch(vec2(-0.6157, 0.7880));
    float weight = tone == 1 ? 1.0 : 0.55;
    a = max(a, h * uHatchAlpha * weight);
    // In the shade, the engraver crosses the hatch.
    float shade = 1.0 - smoothstep(0.05, 0.45, lit);
    a = max(a, hatch(vec2(0.7880, 0.6157)) * uHatchAlpha * 0.6 * shade);
  }

  // Turned metal: the engraving's band across the turning, from the light edge
  // to the shaded one.
  if (vEdge > 0.5 && vEdge < 1.5 && (tone == 2 || tone == 3)) {
    float u = clamp(n.x * 0.5 + 0.5, 0.0, 1.0);
    float band = u < 0.34 ? mix(0.18, 0.0, u / 0.34) : mix(0.0, 0.42, (u - 0.34) / 0.66);
    a = max(a, band);
  }
  // A flat face turned from the light is a touch darker, as a plate's sides are.
  if (vEdge < 0.5 && tone != 4) a = max(a, (1.0 - lit) * 0.12);

  // The ink lines: a box's edges, a turning's ends and outline, a cap's rim.
  float line = 0.0;
  if (vEdge < 0.5) {
    float d = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    line = ink(d / max(fwidth(d), 1e-5), uLineWidth);
  } else if (vEdge < 1.5) {
    float rim = min(vUv.y, 1.0 - vUv.y);
    line = ink(rim / max(fwidth(rim), 1e-5), uLineWidth * 0.6) * 0.7;
    float side = abs(dot(n, eye));
    line = max(line, ink(side / max(fwidth(side), 1e-5), uLineWidth));
  } else {
    float r = 1.0 - length(vUv - 0.5) * 2.0;
    line = ink(r / max(fwidth(r), 1e-5), uLineWidth * 0.6) * 0.7;
  }
  if (tone == 5) line = 0.0;
  a = max(a, line);

  gl_FragColor = vec4(mix(base, uLine, a), 1.0);
  #include <colorspace_fragment>
}
`;

type Ink = {
  mesh: Mesh<BufferGeometry, ShaderMaterial>;
  position: Float32Array;
  normal: Float32Array;
  /** The traced line on the card, xy per point. */
  xy: Float32Array;
  count: number;
};

/** The ribbon's static parts for MAX_POINTS points: sides, indices, order. */
function inkGeometry() {
  const n = MAX_POINTS;
  const position = new Float32Array(n * 2 * 3);
  const normal = new Float32Array(n * 2 * 2);
  const side = new Float32Array(n * 2);
  const order = new Float32Array(n * 2);
  const index = new Uint16Array((n - 1) * 6);
  for (let i = 0; i < n; i++) {
    side[i * 2] = -1;
    side[i * 2 + 1] = 1;
    order[i * 2] = i;
    order[i * 2 + 1] = i;
    if (i < n - 1) {
      const a = i * 2;
      index.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], i * 6);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(position, 3));
  g.setAttribute("aNormal", new BufferAttribute(normal, 2));
  g.setAttribute("aSide", new BufferAttribute(side, 1));
  g.setAttribute("aIndex", new BufferAttribute(order, 1));
  g.setIndex(new BufferAttribute(index, 1));
  g.setDrawRange(0, 0);
  return { g, position, normal };
}

/** Writes a traced line into the ribbon's buffers. Allocates nothing. */
function writeInk(ink: Ink, count: number) {
  const { xy, position, normal } = ink;
  const n = Math.min(count, MAX_POINTS);
  for (let i = 0; i < n; i++) {
    const x = xy[i * 2] ?? 0;
    const y = xy[i * 2 + 1] ?? 0;
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    let dx = (xy[b * 2] ?? 0) - (xy[a * 2] ?? 0);
    let dy = (xy[b * 2 + 1] ?? 0) - (xy[a * 2 + 1] ?? 0);
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const wx = CARD.center[0] + x * CARD.figure;
    const wz = CARD.center[2] - y * CARD.figure;
    for (let s = 0; s < 2; s++) {
      const v = i * 2 + s;
      position[v * 3] = wx;
      position[v * 3 + 1] = INK_Y;
      position[v * 3 + 2] = wz;
      // The normal in table xz: the line runs (dx, -dy) on the table.
      normal[v * 2] = dy;
      normal[v * 2 + 1] = dx;
    }
  }
  ink.count = n;
  const g = ink.mesh.geometry;
  const pos = g.getAttribute("position");
  const nor = g.getAttribute("aNormal");
  pos.needsUpdate = true;
  nor.needsUpdate = true;
  g.setDrawRange(0, Math.max(0, n - 1) * 6);
}

/**
 * The moving parts, each with its own matrix in `uRig`: the table, the
 * three pendulums, the card on the table pendulum, the pen, and its arms.
 */
const RIG = {
  table: 0,
  a: 1,
  b: 2,
  c: 3,
  card: 4,
  pen: 5,
  armA: 6,
  armB: 7,
} satisfies Record<string, number>;
type RigName = keyof typeof RIG;
const RIG_NAMES: readonly RigName[] = [
  "table",
  "a",
  "b",
  "c",
  "card",
  "pen",
  "armA",
  "armB",
];

const TONE: Record<Material | "line", number> = {
  wood: 0,
  endgrain: 1,
  brass: 2,
  steel: 3,
  paper: 4,
  line: 5,
};

/** How a part's edges are inked: box (0), a turning's side (1), a cap (2). */
const EDGE_BOX = 0;
const EDGE_SIDE = 1;
const EDGE_CAP = 2;

/** Stamps a part's rig, tone and edges on every vertex. */
function tag(g: BufferGeometry, rig: number, tone: number, sideVerts = -1) {
  const n = g.getAttribute("position").count;
  const r = new Float32Array(n).fill(rig);
  const t = new Float32Array(n).fill(tone);
  const e = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    e[i] = sideVerts < 0 ? EDGE_BOX : i < sideVerts ? EDGE_SIDE : EDGE_CAP;
  }
  g.setAttribute("aRig", new BufferAttribute(r, 1));
  g.setAttribute("aTone", new BufferAttribute(t, 1));
  g.setAttribute("aEdge", new BufferAttribute(e, 1));
  return g;
}

const RADIAL = 32;

/** A turning: CylinderGeometry's side comes first, then its caps. */
function turning(
  rTop: number,
  rBottom: number,
  height: number,
  rig: number,
  tone: number,
  radial = RADIAL
) {
  const g = new CylinderGeometry(rTop, rBottom, height, radial, 1);
  return tag(g, rig, tone, (radial + 1) * 2);
}

function solidGeometry(s: (typeof SOLIDS)[number]) {
  const rig = RIG[s.rig];
  const pivot =
    s.rig === "a" || s.rig === "b" || s.rig === "c" ? PIVOTS[s.rig] : null;
  const px = pivot?.[0] ?? 0;
  const py = pivot?.[1] ?? 0;
  const pz = pivot?.[2] ?? 0;
  if (s.kind === "box") {
    const g = tag(
      new BoxGeometry(s.size[0], s.size[1], s.size[2]),
      rig,
      TONE[s.material]
    );
    g.translate(s.center[0] - px, s.center[1] - py, s.center[2] - pz);
    return g;
  }
  const g = turning(s.rTop, s.rBottom, s.height, rig, TONE[s.material]);
  g.translate(s.base[0] - px, s.base[1] + s.height / 2 - py, s.base[2] - pz);
  return g;
}

/** The whole instrument as one geometry: every solid, the pen and its arms. */
function instrumentGeometry(): BufferGeometry | null {
  const parts = SOLIDS.map(solidGeometry);
  // The pen: a block on a point where the two arms meet, drawn in ink as the
  // engraving draws it.
  const block = turning(0.016, 0.016, 0.05, RIG.pen, TONE.line, 16);
  block.translate(0, PEN.block - PEN.tip, 0);
  const pointLength = PEN.block - PEN.tip - 0.03;
  const point = turning(0.006, 0.0015, pointLength, RIG.pen, TONE.line, 8);
  point.translate(0, pointLength / 2, 0);
  // Each arm is a unit rod along y, aimed and stretched by its rig.
  const arm = (rig: number) => {
    const g = turning(0.0036, 0.0036, 1, rig, TONE.line, 6);
    g.translate(0, 0.5, 0);
    return g;
  };
  parts.push(block, point, arm(RIG.armA), arm(RIG.armB));
  const merged = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return merged;
}

/**
 * The About page's tuning pendulum, in rem (the stage's CSS is set in rem,
 * so the drawn pendulum sits on the page's notches): a brass bracket with
 * a steel pin, the steel rod (drawn in ink, as the poster draws it), and
 * the brass bob with its tuning screw. The pivot is the origin. Its rigs: the bracket stands still (0), the rod
 * swings and is stretched to the stage's height (1), the bob swings and
 * slides along the rod (2).
 */
const PENDULUM = {
  /** The pivot below the stage's top edge. */
  pivot: 2,
  bracket: { width: 7, height: 0.75, depth: 1.75 },
  pin: { r: 0.3125, length: 2.25 },
  rod: { r: 0.09375, reach: 0.96 },
  bob: { r: 2.125, height: 5 },
  screw: { r: 0.4, length: 0.75 },
  /** The camera's lean: a little from above and from the right. */
  pitch: (12 * Math.PI) / 180,
  yaw: (20 * Math.PI) / 180,
  fov: 12,
};
const PENDULUM_RIG = { still: 0, rod: 1, bob: 2 } satisfies Record<
  string,
  number
>;

function pendulumGeometry(): BufferGeometry | null {
  const { bracket, pin, rod, bob, screw } = PENDULUM;
  const block = tag(
    new BoxGeometry(bracket.width, bracket.height, bracket.depth),
    PENDULUM_RIG.still,
    TONE.brass
  );
  block.translate(0, bracket.height / 2, 0);
  const axle = turning(
    pin.r,
    pin.r,
    pin.length,
    PENDULUM_RIG.still,
    TONE.steel,
    16
  );
  axle.rotateX(Math.PI / 2);
  // The rod: a unit turning hanging from the pivot, stretched by its rig.
  const stem = turning(rod.r, rod.r, 1, PENDULUM_RIG.rod, TONE.line, 8);
  stem.translate(0, -0.5, 0);
  const weight = turning(
    bob.r,
    bob.r,
    bob.height,
    PENDULUM_RIG.bob,
    TONE.brass
  );
  const nut = turning(
    screw.r,
    screw.r,
    screw.length,
    PENDULUM_RIG.bob,
    TONE.steel,
    12
  );
  nut.rotateZ(Math.PI / 2);
  nut.translate(bob.r + screw.length / 2 - 0.05, 0, 0);
  const parts = [block, axle, stem, weight, nut];
  const merged = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return merged;
}

/**
 * The harmonograph as plain three.js under the shared R3F root: the table,
 * its three pendulums, the card and the pen, drawn in the engraving's own
 * manner, and the figure in ink on the card, drawn as the pendulums swing
 * down. Three draws at most: the instrument, the figure and a push. The
 * page's hover chooses the figure; a push from the pointer or the page
 * draws a second figure in violet over it. When the swing has died the
 * world says so and the clock sleeps. `attach` builds and subscribes;
 * `detach` unsubscribes and frees every geometry and program, so a later
 * `attach` starts clean.
 */
export function createHarmonographWorld() {
  const root = new Group();
  const rigMatrices = RIG_NAMES.map(() => new Matrix4());
  const tones = [0, 1, 2, 3, 4, 5].map(() => new Color());
  const solidUniforms = {
    uRig: { value: rigMatrices },
    uTone: { value: tones },
    uLine: { value: new Color("#2a251f") },
    uHatchAlpha: { value: 0.5 },
    uPitch: { value: 6 },
    uHatchWidth: { value: 0.7 },
    uLineWidth: { value: 1 },
    uKey: { value: new Vector3(0, 1, 0) },
  };
  const solidMaterial = new ShaderMaterial({
    uniforms: solidUniforms,
    vertexShader: SOLID_VERTEX,
    fragmentShader: SOLID_FRAGMENT,
  });
  const inkUniforms = () => ({
    uResolution: { value: new Vector2(1, 1) },
    uHalf: { value: INK_HALF },
    uMinPx: { value: INK_MIN_PX },
    uInk: { value: new Color("#1f1c18") },
    uHead: { value: -1 },
    uOpacity: { value: 1 },
  });
  const inkMaterial = (u: ReturnType<typeof inkUniforms>) =>
    new ShaderMaterial({
      uniforms: u,
      vertexShader: INK_VERTEX,
      fragmentShader: INK_FRAGMENT,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  const mainUniforms = inkUniforms();
  const pushUniforms = inkUniforms();
  const mainMaterial = inkMaterial(mainUniforms);
  const pushMaterial = inkMaterial(pushUniforms);

  /**
   * The rigs' poses, kept as plain groups for their matrices: each
   * pendulum tilts about its gimbal, the card rides the table pendulum.
   * Only the card is in the scene graph, carrying the ink.
   */
  const groups: Record<RigName, Group> = {
    table: new Group(),
    a: new Group(),
    b: new Group(),
    c: new Group(),
    card: new Group(),
    pen: new Group(),
    armA: new Group(),
    armB: new Group(),
  };
  const pen = groups.pen;
  const armA = groups.armA;
  const armB = groups.armB;
  groups.a.position.set(PIVOTS.a[0], PIVOTS.a[1], PIVOTS.a[2]);
  groups.b.position.set(PIVOTS.b[0], PIVOTS.b[1], PIVOTS.b[2]);
  groups.c.position.set(PIVOTS.c[0], PIVOTS.c[1], PIVOTS.c[2]);

  let built: {
    meshes: Mesh[];
    main: Ink;
    push: Ink;
    /** The instrument's solids: hidden while the pendulum is drawn. */
    table: Mesh | null;
    /** The About page's pendulum: shown only there. */
    pendulum: Mesh | null;
  } | null = null;
  let attached = false;
  let boardKey = "";
  let board = decodeBoard(null);
  let hovered = -1;
  let frame: Frame | null = null;
  let offStore = () => {};
  let offTheme = () => {};
  let offHover = () => {};
  let offNudge = () => {};
  let offDial = () => {};
  let offScrub = () => {};
  let offTuning = () => {};

  /* The pendulum's state (About). */
  /** Drawing the pendulum, not the instrument. */
  let about = false;
  /** The page's root size in pixels: the pendulum is set in rem. */
  let rem = 16;
  /** The bob where it is drawn, sliding to where the page has set it. */
  let bobShown = -1;
  /** The retuning the swing belongs to, its seconds and its way. */
  let swingSeen = 0;
  let swingTime = -1;
  let swingDir: 1 | -1 = 1;
  let viewW = 0;
  let viewH = 0;

  /* The drawing's state. */
  let figure: Figure | null = null;
  /** The figure after the latest push, drawn in violet; null before any. */
  let after: Figure | null = null;
  let shown = -2;
  /** Pendulum time, in swings, of whichever figure the pen follows. */
  let t = 0;
  /** Seconds since the figure (or the push) began. */
  let elapsed = 0;
  /** Drawing the page's own figure on the page's clock (pen-clock.ts). */
  let intro = false;
  /** What is left of the swing after the pen lifted: 1 while drawing. */
  let fade = 1;
  let lifted = 0;
  let frames = 0;
  let published: string | null = null;
  let publishedIndex = -1;
  const at = [0, 0, 0, 0, 0, 0];
  const scratch = [0, 0, 0, 0, 0, 0];
  const v0 = new Vector3();
  const v1 = new Vector3();
  const up = new Vector3(0, 1, 0);
  const q = new Quaternion();
  const m0 = new Matrix4();
  /** The pendulum's swing about its pivot, kept for its matrix. */
  const swing = new Group();

  function colors() {
    const set = (tone: number, token: string, fallback: string) =>
      tones[tone]?.setStyle(tokenColor(token, fallback));
    set(TONE.wood, "--color-eng-wood", "#e6dac4");
    set(TONE.endgrain, "--color-eng-endgrain", "#d8c7a8");
    set(TONE.brass, "--color-eng-brass", "#ecdfb9");
    set(TONE.steel, "--color-eng-steel", "#dcdcd6");
    set(TONE.paper, "--color-card", "#fbf9f3");
    set(TONE.line, "--color-eng-line", "#2a251f");
    solidUniforms.uLine.value.setStyle(
      tokenColor("--color-eng-line", "#2a251f")
    );
    const night = document.documentElement.dataset.theme === "dark";
    // The poster's hatch: the line at half strength by day, less at night.
    solidUniforms.uHatchAlpha.value = night ? 0.4 : 0.5;
    mainUniforms.uInk.value.setStyle(tokenColor("--color-figure", "#1f1c18"));
    pushUniforms.uInk.value.setStyle(tokenColor("--color-accent", "#5a3d98"));
    kick();
  }

  function build() {
    const geometry = instrumentGeometry();
    const meshes: Mesh[] = [];
    let table: Mesh | null = null;
    let pendulum: Mesh | null = null;
    if (geometry) {
      table = new Mesh(geometry, solidMaterial);
      // Its parts move in the shader, so its bounds at rest mean little.
      table.frustumCulled = false;
      root.add(table);
      meshes.push(table);
    }
    const hanging = pendulumGeometry();
    if (hanging) {
      // The same engraver's material, with the pendulum's own rigs.
      pendulum = new Mesh(hanging, solidMaterial);
      pendulum.frustumCulled = false;
      pendulum.visible = false;
      root.add(pendulum);
      meshes.push(pendulum);
    }
    root.add(groups.card);

    const ink = (material: ShaderMaterial): Ink => {
      const { g, position, normal } = inkGeometry();
      const mesh = new Mesh(g, material);
      mesh.frustumCulled = false;
      mesh.renderOrder = 2;
      groups.card.add(mesh);
      meshes.push(mesh);
      return {
        mesh,
        position,
        normal,
        xy: new Float32Array(MAX_POINTS * 2),
        count: 0,
      };
    };
    built = {
      meshes,
      main: ink(mainMaterial),
      push: ink(pushMaterial),
      table,
      pendulum,
    };
    built.push.mesh.visible = false;
  }

  function free() {
    if (!built) return;
    for (const m of built.meshes) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    root.remove(groups.card);
    built = null;
    about = false;
    bobShown = -1;
    swingTime = -1;
    viewW = 0;
    viewH = 0;
    figure = null;
    after = null;
    intro = false;
    shown = -2;
    published = null;
    publishedIndex = -1;
  }

  /** The figure the page is about: its focus, else the first plate. */
  const pageFigure = () =>
    board.focus >= 0 ? board.focus : board.sources.length > 0 ? 0 : -1;

  /**
   * Starts drawing from a still card: plate `index` of the board, or the
   * dials' own figure (`key` below -1 names it, `dial` is it).
   */
  function begin(key: number, dial: Figure | null = null) {
    if (!built) return;
    shown = key;
    const index = dial ? dial.index : key;
    const source = dial ? null : board.sources[index];
    after = null;
    built.push.mesh.geometry.setDrawRange(0, 0);
    built.push.mesh.visible = false;
    pushUniforms.uHead.value = -1;
    t = 0;
    elapsed = 0;
    fade = 1;
    lifted = 0;
    // The page's own figure picks up the page's clock where the poster has
    // got to; any other figure ends the page's drawing.
    const resumed =
      !dial && key === pageFigure() && motionOn() ? sceneTakes(boardKey) : null;
    intro = resumed !== null;
    if (intro && resumed !== null) elapsed = resumed;
    else penDone(boardKey);
    if (!source && !dial) {
      figure = null;
      built.main.mesh.geometry.setDrawRange(0, 0);
      mainUniforms.uHead.value = -1;
      return;
    }
    figure =
      dial ??
      (source ? figureFor(source, index, latestYear(board.sources)) : null);
    if (!figure) return;
    const count = pointCount(figure);
    traceInto(figure, 0, figure.swings, count, built.main.xy, scratch);
    writeInk(built.main, count);
    t = motionOn()
      ? Math.min(figure.swings, swingsAfter(elapsed))
      : figure.swings;
    mainUniforms.uHead.value = (t / figure.swings) * (count - 1);
  }

  /** A push: the figure that follows, traced into the violet ribbon. */
  function push(by: readonly [number, number]) {
    if (!built || !figure) return;
    const current = after ?? figure;
    const next = nudged(current, t, by, fade);
    after = next;
    const count = pointCount(next);
    traceInto(next, 0, next.swings, count, built.push.xy, scratch);
    writeInk(built.push, count);
    built.push.mesh.visible = true;
    pushUniforms.uHead.value = 0;
    if (intro) {
      intro = false;
      penDone(boardKey);
    }
    // The first figure stops where the pen left it.
    if (current === figure) {
      const head = mainUniforms.uHead.value;
      mainUniforms.uHead.value = Math.min(head, built.main.count);
    }
    t = 0;
    elapsed = 0;
    fade = 1;
    kick();
  }

  function readStore() {
    const next = sceneStore.getState().board ?? "";
    if (next !== boardKey) {
      boardKey = next;
      board = decodeBoard(sceneStore.getState().board);
      shown = -2;
    }
  }

  function attach() {
    if (attached) return;
    attached = true;
    build();
    offStore = sceneStore.subscribe((s, prev) => {
      if (s.board !== prev.board) {
        readStore();
        kick();
      }
    });
    offHover = onPageHover(() => {
      hovered = pageHover();
      kick();
    });
    offNudge = onNudge(() => kick());
    offDial = onDialFigure(() => kick());
    offScrub = onScrub(() => kick());
    offTuning = onTuning(() => kick());
    offTheme = watchTheme(colors);
    rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    readStore();
    hovered = pageHover();
    colors();
  }

  function detach() {
    if (!attached) return;
    attached = false;
    offStore();
    offTheme();
    offHover();
    offNudge();
    offDial();
    offScrub();
    offTuning();
    offTuning = () => {};
    offDial = () => {};
    offScrub = () => {};
    offStore = () => {};
    offTheme = () => {};
    offHover = () => {};
    offNudge = () => {};
    free();
    solidMaterial.dispose();
    mainMaterial.dispose();
    pushMaterial.dispose();
    boardKey = "";
    board = decodeBoard(null);
    hovered = -1;
    frame = null;
    frames = 0;
    settle(false);
  }

  /**
   * The figure the page asks for: a pointed-at plate, then the dials'
   * figure, then the page's own. A dial figure's key is below -2, one per
   * version, so each new setting starts a new drawing.
   */
  function wanted(): number {
    if (hovered >= 0 && hovered < board.sources.length) return hovered;
    if (dialFigureNow()) return -3 - dialVersion();
    if (board.focus >= 0) return board.focus;
    return board.sources.length > 0 ? 0 : -1;
  }

  function placeCamera(camera: PerspectiveCamera, f: Frame) {
    camera.position.set(f.eye[0], f.eye[1], f.eye[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(f.target[0], f.target[1], f.target[2]);
    camera.fov = f.fov;
    camera.near = 0.1;
    camera.far = 40;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // The key light in view space, for the instrument's shading.
    solidUniforms.uKey.value
      .set(-2.6, 4.2, 2.6)
      .normalize()
      .transformDirection(camera.matrixWorldInverse);
  }

  function aim(arm: Group, fromX: number, fromY: number, fromZ: number) {
    v0.set(fromX, fromY, fromZ);
    v1.copy(pen.position)
      .setY(pen.position.y + PEN.block - PEN.tip)
      .sub(v0);
    const len = v1.length();
    arm.position.copy(v0);
    q.setFromUnitVectors(up, v1.normalize());
    arm.quaternion.copy(q);
    arm.scale.set(1, len, 1);
  }

  /** Sets the rods, the card, the pen and the arms where the swing puts them. */
  function pose(px: number, py: number, tx: number, ty: number) {
    const k = CARD.figure;
    const lenTop = ARM_ROOT_Y;
    // Each pen pendulum's top moves a little of the pen's travel.
    const ax = px * k * TOP_TRAVEL * 3;
    const bz = -py * k * TOP_TRAVEL * 3;
    groups.a.rotation.set(0, 0, -Math.atan2(ax, lenTop));
    groups.b.rotation.set(Math.atan2(bz, lenTop), 0, 0);
    // The table pendulum carries the card round in its orbit.
    const cx = tx * k;
    const cz = -ty * k;
    groups.c.rotation.set(Math.atan2(cz, 0.6), 0, -Math.atan2(cx, 0.6));
    groups.card.position.set(cx, 0, cz);
    pen.position.set(
      CARD.center[0] + px * k,
      PEN.tip + lifted * LIFT,
      CARD.center[2] - py * k
    );
    aim(armA, PIVOTS.a[0] + ax, ARM_ROOT_Y, PIVOTS.a[2]);
    aim(armB, PIVOTS.b[0], ARM_ROOT_Y, PIVOTS.b[2] + bz);
    for (let i = 0; i < RIG_NAMES.length; i++) {
      const name = RIG_NAMES[i];
      const m = rigMatrices[i];
      if (!name || !m) continue;
      const g = groups[name];
      g.updateMatrix();
      m.copy(g.matrix);
    }
  }

  /** Changes between the instrument and the pendulum. */
  function enter(pendulum: boolean) {
    if (!built) return;
    about = pendulum;
    if (built.table) built.table.visible = !pendulum;
    if (built.pendulum) built.pendulum.visible = pendulum;
    groups.card.visible = !pendulum;
    // Whichever is drawn next places its own camera.
    frame = null;
    viewW = 0;
    viewH = 0;
    // A swing set going before the stage was live is not replayed.
    swingSeen = tuningNow()?.swing ?? 0;
    swingTime = -1;
    bobShown = -1;
    clearDrawnBob();
    if (pendulum) {
      shown = -2;
      publishedIndex = -2;
      published = null;
      if (sceneStore.getState().active !== null) {
        sceneStore.setState({ active: null });
      }
    }
  }

  /**
   * The pendulum's frame: the camera set so a rem on the page is a rem on
   * the stage (the drawn pivot and bob land on the page's notches), the
   * bob sliding to its notch, and a retuning's swing at the period its
   * length gives, dying away over four periods. Returns whether it moves.
   */
  function hang(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    dt: number,
    dpr: number
  ): boolean {
    const { pitch, yaw, fov, pivot, rod } = PENDULUM;
    const stretch = 1 / Math.cos(pitch);
    if (width !== viewW || height !== viewH) {
      viewW = width;
      viewH = height;
      const tall = height / rem;
      const distance = tall / 2 / Math.tan((fov * Math.PI) / 360);
      // The pivot `pivot` rem below the top edge, seen a little from above.
      const cy = -(tall / 2 - pivot) * stretch;
      camera.position.set(
        distance * Math.sin(yaw) * Math.cos(pitch),
        cy + distance * Math.sin(pitch),
        distance * Math.cos(yaw) * Math.cos(pitch)
      );
      camera.up.set(0, 1, 0);
      camera.lookAt(0, cy, 0);
      camera.fov = fov;
      camera.near = Math.max(0.1, distance - 40);
      camera.far = distance + 40;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      solidUniforms.uKey.value
        .set(-2.6, 4.2, 2.6)
        .normalize()
        .transformDirection(camera.matrixWorldInverse);
    }
    solidUniforms.uPitch.value = HATCH_EVERY * dpr;
    solidUniforms.uHatchWidth.value = Math.max(0.6, HATCH_WIDTH * dpr);
    solidUniforms.uLineWidth.value = Math.max(0.9, 0.9 * dpr);

    // A press on the pendulum's stage is not a push: the instrument is not
    // here, and a push kept would land on the next page's instrument.
    probe.take();
    takeNudge();
    const tuning = tuningNow();
    const live = motionOn();
    // The rod hangs from the pivot to near the stage's foot.
    const hang = Math.max(1, height / rem - pivot);
    const target = (tuning?.bob ?? 0.5) * hang;
    const step = Math.min(dt, 1 / 20);
    let moving = false;
    if (bobShown < 0 || !live) bobShown = target;
    else {
      // Eased as the page's bob is (480ms; quicker under a hand).
      const gap = target - bobShown;
      const k = 1 - Math.exp(-step / (tuning?.held ? 0.04 : 0.11));
      bobShown = Math.abs(gap) < 0.002 ? target : bobShown + gap * k;
      moving = bobShown !== target;
    }
    if (tuning && tuning.swing !== swingSeen) {
      swingSeen = tuning.swing;
      swingDir = tuning.swing % 2 ? 1 : -1;
      swingTime = live && tuning.swing > 0 ? 0 : -1;
    }
    // A hand on the bob holds the swing still, as the page's does.
    if (tuning?.held) swingTime = -1;
    let angle = 0;
    const period = tuning?.period ?? 1;
    if (swingTime >= 0 && live) {
      swingTime += step;
      if (swingTime >= period * SWING_PERIODS) swingTime = -1;
      else {
        angle = swingAngle(swingTime, period, swingDir);
        moving = true;
      }
    }
    // The page's swing turns clockwise for a positive angle; three, anti.
    const theta = (-angle * Math.PI) / 180;
    const still = rigMatrices[PENDULUM_RIG.still];
    const rodRig = rigMatrices[PENDULUM_RIG.rod];
    const bobRig = rigMatrices[PENDULUM_RIG.bob];
    still?.identity();
    const turn = swing;
    turn.rotation.set(0, 0, theta);
    turn.scale.set(1, hang * rod.reach * stretch, 1);
    turn.updateMatrix();
    rodRig?.copy(turn.matrix);
    turn.scale.set(1, 1, 1);
    turn.updateMatrix();
    bobRig
      ?.copy(turn.matrix)
      .multiply(m0.makeTranslation(0, -bobShown * stretch, 0));
    // Tell the page where the bob is drawn, so its grip and focus ring
    // follow it through the swing: the bob's centre and the pivot,
    // projected to the stage's pixels.
    if (bobRig) {
      v0.set(0, 0, 0).applyMatrix4(bobRig).project(camera);
      v1.set(0, 0, 0).project(camera);
      const bx = ((v0.x + 1) / 2) * width;
      const by = ((1 - v0.y) / 2) * height;
      const px = ((v1.x + 1) / 2) * width;
      const py = ((1 - v1.y) / 2) * height;
      const lean = (-Math.atan2(bx - px, by - py) * 180) / Math.PI;
      setDrawnBob(bx - width / 2, by - pivot * rem, lean);
    }
    return moving;
  }

  function tick(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    dt: number,
    dpr = 1
  ) {
    if (!attached || !built || !width || !height) return;
    frames++;
    const onAbout = sceneStore.getState().route === "about";
    if (onAbout !== about) enter(onAbout);
    if (about) {
      settle(hang(camera, width, height, dt, dpr));
      return;
    }
    const want = frameFor(width / height);
    if (want !== frame) {
      frame = want;
      placeCamera(camera, want);
    }
    mainUniforms.uResolution.value.set(width * dpr, height * dpr);
    pushUniforms.uResolution.value.set(width * dpr, height * dpr);
    // The engraving's pitch and line weights, in this canvas's pixels.
    const scale = (width * dpr) / want.width;
    solidUniforms.uPitch.value = HATCH_EVERY * scale;
    solidUniforms.uHatchWidth.value = Math.max(0.6, HATCH_WIDTH * scale);
    solidUniforms.uLineWidth.value = Math.max(0.9, 0.9 * dpr);

    const chosen = wanted();
    if (chosen !== shown) begin(chosen, chosen < -2 ? dialFigureNow() : null);
    if (shown !== publishedIndex) {
      // Made only when the figure changes: no string per frame.
      const plate = shown < -2 ? (figure?.index ?? -1) : shown;
      published = plate >= 0 ? figureItem(plate) : null;
      publishedIndex = shown;
      sceneStore.setState({ active: published });
    } else if (sceneStore.getState().active !== published) {
      sceneStore.setState({ active: published });
    }

    const scrub = scrubNow();
    const pending = takeNudge() ?? probe.take();
    // Read by scroll, the pen follows the reader alone: pushes wait.
    if (pending && motionOn() && scrub === null) push(pending);

    const step = Math.min(dt, 1 / 20);
    const live = motionOn();
    const f = after ?? figure;
    let moving = false;
    if (f && built) {
      const ink = after ? built.push : built.main;
      const uniforms = after ? pushUniforms : mainUniforms;
      if (scrub !== null && !after && live) {
        // Pen time is the reader's place in the story: the swing dies
        // as they read, and the pen lifts at the end.
        t = scrub * f.swings;
        uniforms.uHead.value = scrub * (ink.count - 1);
        const lift = scrub >= 0.995 ? 1 : 0;
        const gap = lift - lifted;
        lifted =
          Math.abs(gap) < 0.004 ? lift : lifted + gap * Math.min(1, step * 8);
        fade = 1;
        moving = lifted !== lift;
      } else if (!live) {
        // Motion turned off mid-figure: finish it at once, still.
        t = f.swings;
        fade = 0;
        lifted = 1;
        uniforms.uHead.value = ink.count;
      } else if (t < f.swings) {
        // The page's clock (pen-clock.ts): slow at first, then hurrying.
        elapsed += step;
        t = Math.min(f.swings, swingsAfter(elapsed));
        uniforms.uHead.value = (t / f.swings) * (ink.count - 1);
        if (intro) {
          sceneHolds(elapsed);
          if (t >= f.swings) {
            intro = false;
            penDone(boardKey);
          }
        }
        moving = true;
      } else {
        // The pen lifts, and what is left of the swing dies away.
        uniforms.uHead.value = ink.count;
        lifted = Math.min(1, lifted + step * 3);
        fade *= Math.exp(-step * STILL);
        t += step * RATE_AFTER;
        if (fade < AT_REST) fade = 0;
        moving = fade > 0 || lifted < 1;
      }
      positionAt(f, t, at);
      pose(
        (at[0] ?? 0) * fade,
        (at[1] ?? 0) * fade,
        (at[2] ?? 0) * fade,
        (at[3] ?? 0) * fade
      );
    } else {
      pose(0, 0, 0, 0);
    }
    settle(moving);
  }

  return {
    root,
    attach,
    detach,
    frame: tick,
    /**
     * A push is drawing: the frame monitor rests, as the uneven run of
     * frames a hand sets off is not a measure of the device.
     */
    pushing: () => !about && after !== null && t < after.swings,
    inspect: () => ({
      built: built !== null,
      attached,
      children: root.children.length,
      shown,
      swings: t,
      drawing: t < ((after ?? figure)?.swings ?? 0),
      pushed: after !== null,
      fade,
      frames,
      head: mainUniforms.uHead.value,
      pushHead: pushUniforms.uHead.value,
      about,
      bob: bobShown,
      swinging: swingTime >= 0,
    }),
    /** The traced line on the card, for tests. */
    ink: () => (built ? built.main.xy.subarray(0, built.main.count * 2) : null),
    dispose: detach,
  };
}

export type HarmonographWorld = ReturnType<typeof createHarmonographWorld>;
