import {
  fieldDistance,
  GARDEN_FIELD_GLSL,
  MAX_STONES,
} from "@/flavors/raking/lib/garden/field";
import {
  groundAt,
  type Frame,
  type Shape,
} from "@/flavors/raking/lib/garden/frame";
import { currentHour, subscribeHour } from "@/flavors/raking/lib/garden/hour";
import type { Placed } from "@/flavors/raking/lib/garden/layout";
import { lightAt } from "@/flavors/raking/lib/garden/light";
import {
  decodeBoard,
  gardenModel,
  itemStone,
  stoneItem,
} from "@/flavors/raking/lib/garden/model";
import {
  PLAN_SIZE,
  planEye,
  planFrame,
  planLight,
  planReach,
} from "@/flavors/raking/lib/garden/plan";
import {
  createRakeField,
  RAKE_HALF,
  type RakeField,
} from "@/flavors/raking/lib/garden/rake";
import { surfacePoint } from "@/flavors/raking/lib/garden/surface";
import { WAVE_AMP, WAVE_LENGTH } from "@/flavors/raking/lib/garden/view";
import {
  BufferGeometry,
  Color,
  DataTexture,
  Float32BufferAttribute,
  FloatType,
  Group,
  IcosahedronGeometry,
  LinearFilter,
  Mesh,
  PlaneGeometry,
  RGBAFormat,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  type PerspectiveCamera,
} from "three";
import {
  mergeGeometries,
  mergeVertices,
} from "three/addons/utils/BufferGeometryUtils.js";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { sceneStore } from "@/lib/scene/store";

import { onPlan, plan } from "./plan-turn";
import { rake, setRaking } from "./pointer";

/** How long after its last change a stroke still holds the sampler, ms. */
const STROKE_HOLD_MS = 400;
/** Seconds for the plan's eye to close most of the way to a new turn. */
const PLAN_EASE = 0.14;
/** Degrees from its turn at which the plan's eye comes to rest. */
const PLAN_REST = 0.05;

/**
 * The visitor's raking, kept between plates for the visit: the map each
 * garden's last plate left behind, by garden (the same stones in the same
 * plate shape lie in the same places in every view, so the next plate of
 * that garden takes it over; the stone plan is a garden of its own).
 */
const keptRake = new Map<string, RakeField>();

/** Crest height of the raked rows, metres. */
const AMPLITUDE = 0.011;
/** Bite of a passing mouse, and of a held button or a finger. */
const BITE_HOVER = 0.55;
/**
 * The plan's trough shade, as a share of the gravel's tone: enough that the
 * rows read at every turn, whichever way the turned light runs.
 */
const PLAN_CAVITY = 0.32;
const BITE_PRESS = 1;

const LIGHTING_GLSL = /* glsl */ `
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform float uAmbient;
uniform float uIntensity;
uniform vec3 uGround;
uniform vec2 uFog;

vec3 fogged(vec3 color, float depth) {
  return mix(color, uGround, smoothstep(uFog.x, uFog.y, depth));
}
`;

const GRAVEL_VERTEX = /* glsl */ `
uniform sampler2D uRake;
uniform vec4 uRakeRect;
varying vec3 vWorld;
varying float vDepth;
void main() {
  vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
  vec2 ruv = (p.xz - uRakeRect.xy) * uRakeRect.zw;
  vec4 r = texture2D(uRake, ruv);
  float inside = step(0.0, ruv.x) * step(ruv.x, 1.0) * step(0.0, ruv.y) * step(ruv.y, 1.0);
  // The rake's pass lowers its track and heaps the gravel at its edges.
  float edge = abs(r.a) / ${RAKE_HALF.toFixed(4)};
  p.y += inside * r.r * (smoothstep(0.55, 0.95, edge) * 0.010 - 0.004);
  vWorld = p;
  vec4 view = viewMatrix * vec4(p, 1.0);
  vDepth = -view.z;
  gl_Position = projectionMatrix * view;
}
`;

const GRAVEL_FRAGMENT = /* glsl */ `
${GARDEN_FIELD_GLSL}
${LIGHTING_GLSL}
uniform sampler2D uRake;
uniform vec4 uRakeRect;
uniform vec3 uGravel;
uniform vec3 uAccent;
uniform int uActive;
uniform float uAmp;
uniform vec2 uWave;
uniform float uCavity;
varying vec3 vWorld;
varying float vDepth;

const float TAU = 6.28318530718;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

/* Raked height 0..1 at p, and the blended distance to the stones. */
float heightAt(vec2 p, out float dist) {
  float d = fieldDistance(p);
  dist = d;
  float ph = (d - COLLAR) / PITCH;
  float ring = 0.5 + 0.5 * cos(TAU * (ph - 0.5));
  // Straight rows, or waves when uWave has a height (seen from above).
  float row = 0.5 + 0.5 * cos(TAU * (p.y - uWave.x * sin(TAU * p.x / uWave.y)) / PITCH);
  float h = mix(ring, row, smoothstep(RINGS - 0.15, RINGS + 0.15, ph));
  h = mix(0.35, h, smoothstep(-0.2, 0.25, ph));
  vec2 ruv = (p - uRakeRect.xy) * uRakeRect.zw;
  if (ruv.x > 0.0 && ruv.x < 1.0 && ruv.y > 0.0 && ruv.y < 1.0) {
    vec4 r = texture2D(uRake, ruv);
    float fresh = r.r * smoothstep(0.0, COLLAR, d);
    float tine = 0.5 + 0.5 * cos(TAU * r.a / (PITCH * 0.82));
    h = mix(h, tine, smoothstep(0.0, 0.45, fresh));
  }
  return h;
}

float stoneShadow(vec3 p, vec3 l) {
  float lit = 1.0;
  for (int i = 0; i < MAX_STONES; i++) {
    if (i >= uCount) break;
    vec4 a = uA[i];
    vec4 b = uB[i];
    vec3 o = p - vec3(a.x, 0.0, a.y);
    vec3 lo = vec3(b.x * o.x + b.y * o.z, o.y, -b.y * o.x + b.x * o.z);
    vec3 ld = vec3(b.x * l.x + b.y * l.z, l.y, -b.y * l.x + b.x * l.z);
    vec3 s = vec3(a.z, b.z, a.w) * 1.04;
    lo /= s;
    ld /= s;
    float t = max(-dot(lo, ld) / dot(ld, ld), 0.0);
    float m = length(lo + ld * t);
    // Long shadows thin out with distance, as a low sun's penumbra does.
    float reach = exp(-t * 0.18);
    lit = min(lit, mix(1.0, smoothstep(0.78, 1.12, m), reach));
  }
  return lit;
}

void main() {
  vec2 p = vWorld.xz;
  // Pixel footprint in rows: far rows fade before they can shimmer.
  float foot = length(fwidth(p)) / PITCH;
  float amp = uAmp * (1.0 - smoothstep(0.3, 0.75, foot));
  float e = PITCH * 0.12;
  float d;
  float dx;
  float dz;
  float h = heightAt(p, d);
  float hx = heightAt(p + vec2(e, 0.0), dx);
  float hz = heightAt(p + vec2(0.0, e), dz);
  vec3 n = normalize(vec3(-(hx - h) / e * amp, 1.0, -(hz - h) / e * amp));
  vec3 l = normalize(uLightDir);
  float lit = max(dot(n, l), 0.0);

  // Crests shade the troughs behind them when the light is low.
  vec2 toward = normalize(l.xz + vec2(1e-5));
  float rise = l.y / max(length(l.xz), 1e-3);
  float y0 = h * amp;
  float selfShade = 1.0;
  {
    float s = PITCH * 0.3;
    float dd;
    float hq = heightAt(p + toward * s, dd) * amp;
    selfShade = smoothstep(-0.0015, 0.0015, y0 + s * rise - hq);
  }
  float shadow = selfShade * stoneShadow(vec3(p.x, y0, p.y), l);

  float even = uAmbient + uIntensity * max(l.y, 0.28);
  float light = (uAmbient + uIntensity * lit * shadow) / even;
  vec3 direct = mix(vec3(1.0), uLightColor, 0.85);
  vec3 color = uGravel * mix(vec3(light), direct * light, clamp(lit * shadow, 0.0, 1.0));

  // Close to a stone the gravel lies in its shade.
  color *= mix(0.64, 1.0, smoothstep(-0.005, 0.13, d));

  // The troughs hold a little shade of their own (the plan: its light turns
  // with the eye, and when it runs along the rows they would go flat).
  color *= 1.0 - uCavity * (1.0 - h) * (amp / max(uAmp, 1e-6));

  // Grains: a fine, fixed speckle, gone before it can alias.
  float grain = hash12(floor(p * 260.0)) - 0.5;
  color *= 1.0 + grain * 0.09 * (1.0 - smoothstep(0.08, 0.3, foot * PITCH * 260.0 / 18.0));

  if (uActive >= 0) {
    for (int i = 0; i < MAX_STONES; i++) {
      if (i != uActive) continue;
      float di = ellipseDistance(i, p);
      float w = max(fwidth(di) * 1.1, 0.0035);
      float mark = 1.0 - smoothstep(w * 0.5, w, abs(di - (COLLAR + PITCH * 0.5)));
      color = mix(color, uAccent, mark * 0.9);
    }
  }

  gl_FragColor = vec4(fogged(color, vDepth), 1.0);
  #include <colorspace_fragment>
}
`;

const STONE_VERTEX = /* glsl */ `
attribute float shade;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vDepth;
varying float vShade;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormal = normal;
  vShade = shade;
  vec4 view = viewMatrix * w;
  vDepth = -view.z;
  gl_Position = projectionMatrix * view;
}
`;

const STONE_FRAGMENT = /* glsl */ `
${LIGHTING_GLSL}
uniform vec3 uStone;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vDepth;
varying float vShade;

float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), f.x),
        mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), f.x),
        mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

void main() {
  // Weathered rock: mottling at two scales and a fine pitting in the normal.
  float m = vnoise(vWorld * 7.0) * 0.6 + vnoise(vWorld * 23.0) * 0.4;
  vec3 bump = vec3(
    vnoise(vWorld * 41.0) - 0.5,
    vnoise(vWorld * 41.0 + 17.0) - 0.5,
    vnoise(vWorld * 41.0 + 31.0) - 0.5);
  vec3 n = normalize(normalize(vNormal) + bump * 0.35);
  vec3 l = normalize(uLightDir);
  vec3 v = normalize(cameraPosition - vWorld);
  float lit = max(dot(n, l), 0.0);
  // Sky from above, and a little of the gravel's glow from below.
  float sky = 0.55 + 0.45 * n.y;
  float bounce = 0.18 * max(-n.y, 0.0) + 0.12;
  // Light from behind catches the stone's silhouette.
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0) * smoothstep(-0.2, 0.6, dot(normalize(vec3(l.x, 0.0, l.z)), -v) + 0.3);
  float speck = hash13(floor(vWorld * 220.0)) - 0.5;
  vec3 base = uStone * vShade * (0.78 + m * 0.44) * (1.0 + speck * 0.12);
  float foot = mix(0.5, 1.0, smoothstep(0.0, 0.08, vWorld.y));
  vec3 color = base * (uAmbient * (sky + bounce) + uIntensity * lit * uLightColor * 1.35);
  color += uLightColor * rim * uIntensity * 0.22 * (0.6 + m * 0.4);
  color *= foot;
  gl_FragColor = vec4(fogged(color, vDepth), 1.0);
  #include <colorspace_fragment>
}
`;

type Built = {
  /** The board and plate shape it was built for. */
  board: string;
  shape: Shape;
  /** Which garden the rake map belongs to: its stones and plate shape. */
  garden: string;
  frame: Frame;
  /** The stone plan: the turn `frame` was made for, and the eye's reach. */
  planTurn: number;
  planReach: number;
  stones: Placed[];
  gravel: Mesh<PlaneGeometry, ShaderMaterial>;
  rocks: Mesh<BufferGeometry, ShaderMaterial> | null;
  field: RakeField;
  texture: DataTexture;
};

/** Ground the plate can see, padded: the gravel plane and the rake map cover it. */
function visibleGround(frame: Frame) {
  const pts: [number, number][] = [];
  const at: [number, number] = [0, 0];
  // Seen from above the gravel reaches the plate's top edge.
  const top = frame.overhead ? -0.05 : 0.3;
  const corners: [number, number][] = [
    [-0.05, 1.05],
    [1.05, 1.05],
    [-0.05, top],
    [1.05, top],
  ];
  for (const [sx, sy] of corners) {
    const hit = groundAt(frame, sx, sy, at);
    if (hit) pts.push([hit[0], hit[1]]);
  }
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  return {
    x0: Math.max(-14, Math.min(...xs)),
    x1: Math.min(14, Math.max(...xs)),
    z0: Math.max(-16, Math.min(...zs)),
    z1: Math.max(...zs),
    // Out to where the fog has taken it all, so the gravel never ends in view.
    far: frame.eye[2] - frame.fogFar * 1.05,
    wide: frame.fogFar * frame.tanHalf * frame.aspect * 1.2,
  };
}

function stoneGeometry(stones: readonly Placed[]): BufferGeometry | null {
  if (stones.length === 0) return null;
  const parts: BufferGeometry[] = [];
  const out: [number, number, number] = [0, 0, 0];
  for (const stone of stones) {
    const ico = new IcosahedronGeometry(1, 9);
    ico.deleteAttribute("uv");
    ico.deleteAttribute("normal");
    const pos = ico.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const l = Math.hypot(x, y, z) || 1;
      surfacePoint(stone, x / l, y / l, z / l, out);
      pos.setXYZ(i, out[0], out[1], out[2]);
    }
    const welded = mergeVertices(ico);
    ico.dispose();
    welded.computeVertexNormals();
    // Each stone keeps its own tone: some darker, some weathered paler.
    const tone = 0.78 + ((stone.seed % 1000) / 1000) * 0.4;
    welded.setAttribute(
      "shade",
      new Float32BufferAttribute(
        new Float32Array(welded.getAttribute("position").count).fill(tone),
        1
      )
    );
    parts.push(welded);
  }
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return merged;
}

/**
 * The garden as plain three.js under the shared R3F root: one gravel plane
 * whose shader rakes and lights it, and every stone in one merged mesh.
 * `attach` subscribes; `detach` unsubscribes and frees every GPU resource,
 * so a later `attach` builds from nothing.
 */
export function createGardenWorld() {
  const root = new Group();
  const uniforms = {
    uA: { value: Array.from({ length: MAX_STONES }, () => new Vector4()) },
    uB: { value: Array.from({ length: MAX_STONES }, () => new Vector4()) },
    uCount: { value: 0 },
    uRake: { value: new DataTexture() },
    uRakeRect: { value: new Vector4() },
    uLightDir: { value: new Vector3(0, 1, 0) },
    uLightColor: { value: new Color(1, 1, 1) },
    uAmbient: { value: 0.5 },
    uIntensity: { value: 0.9 },
    uGround: { value: new Color("#eceae4") },
    uGravel: { value: new Color("#d8d4ca") },
    uStone: { value: new Color("#4a4842") },
    uAccent: { value: new Color("#b0442b") },
    uFog: { value: new Vector2(8, 18) },
    uActive: { value: -1 },
    uAmp: { value: AMPLITUDE },
    uWave: { value: new Vector2(0, 1) },
    uCavity: { value: 0 },
  };
  const gravelMaterial = new ShaderMaterial({
    uniforms,
    vertexShader: GRAVEL_VERTEX,
    fragmentShader: GRAVEL_FRAGMENT,
  });
  const stoneMaterial = new ShaderMaterial({
    uniforms,
    vertexShader: STONE_VERTEX,
    fragmentShader: STONE_FRAGMENT,
  });

  let built: Built | null = null;
  let attached = false;
  let boardKey = "";
  let board = decodeBoard(null);
  /** The stone a hovered key row names, read when the store changes. */
  let hoveredStone = -1;
  let offStore = () => {};
  let offTheme = () => {};
  let offHour = () => {};
  let offPlan = () => {};
  /** The turn the plan's eye is at, degrees. */
  let shownTurn = 0;
  /** performance.now() of the last frame of a turn, 0 at rest. */
  let planAt = 0;
  const eye: [number, number, number] = [0, 0, 0];
  /** The hour's light, and where it falls once the plan's turn is applied. */
  const hourLight: [number, number, number] = [0, 1, 0];
  const turnedLight: [number, number, number] = [0, 1, 0];
  let lastU = 0;
  let lastV = 0;
  let hasLast = false;
  let dark = false;
  let dirty = false;
  /** performance.now() of the last stroke that changed the map. */
  let rakedAt = -Infinity;
  /** performance.now() of the last settling frame, 0 once the map is clear. */
  let lastFrameAt = 0;
  const ground: [number, number] = [0, 0];
  const prevGround: [number, number] = [0, 0];

  function colors() {
    dark = document.documentElement.dataset.theme === "dark";
    uniforms.uGround.value.setStyle(tokenColor("--color-ground", "#eceae4"));
    uniforms.uGravel.value.setStyle(tokenColor("--color-gravel", "#d8d4ca"));
    uniforms.uStone.value.setStyle(tokenColor("--color-stone", "#4a4842"));
    uniforms.uAccent.value.setStyle(tokenColor("--color-accent", "#b0442b"));
    relight();
    kick();
  }

  /**
   * The visitor's own hour sets the sun, unless the light dial holds
   * another; the dark theme brings the moon.
   */
  function relight() {
    const light = lightAt(currentHour(), dark);
    hourLight[0] = light.dir[0];
    hourLight[1] = light.dir[1];
    hourLight[2] = light.dir[2];
    aimLight();
    uniforms.uLightColor.value.setRGB(...light.color);
    uniforms.uAmbient.value = light.ambient;
    uniforms.uIntensity.value = light.intensity;
  }

  /**
   * The light on the gravel and stones: the hour's own, except on the plan,
   * which is turned like a model on a table, so the light turns with the
   * eye and the stones keep their lit faces from every side (the drawn plan
   * is lit the same way).
   */
  function aimLight() {
    const at =
      board.view === "plan"
        ? planLight(hourLight, shownTurn, turnedLight)
        : hourLight;
    uniforms.uLightDir.value.set(at[0], at[1], at[2]);
  }

  function free() {
    if (!built) return;
    // The raking stays for the visit: the next plate of this garden takes it.
    if (built.field.kept()) keptRake.set(built.garden, built.field);
    root.remove(built.gravel);
    built.gravel.geometry.dispose();
    if (built.rocks) {
      root.remove(built.rocks);
      built.rocks.geometry.dispose();
    }
    built.texture.dispose();
    built = null;
    uniforms.uActive.value = -1;
  }

  function build(shape: Shape) {
    free();
    const { stones, frame, pattern } = gardenModel(
      board.sources,
      shape,
      board.view,
      board.focus
    );
    if (pattern === "waves") uniforms.uWave.value.set(WAVE_AMP, WAVE_LENGTH);
    else uniforms.uWave.value.set(0, 1);
    const isPlan = board.view === "plan";
    uniforms.uCavity.value = isPlan ? PLAN_CAVITY : 0;
    const area = visibleGround(frame);
    let plane: PlaneGeometry;
    if (isPlan) {
      // The plan turns under the eye: a square round it, out past the haze.
      const half = frame.fogFar * 1.1;
      plane = new PlaneGeometry(half * 2, half * 2, 200, 200);
      plane.rotateX(-Math.PI / 2);
    } else if (board.view === "garden") {
      plane = new PlaneGeometry(
        area.wide * 2,
        area.z1 + 1 - area.far,
        220,
        180
      );
      plane.rotateX(-Math.PI / 2);
      plane.translate(0, 0, (area.z1 + 1 + area.far) / 2);
    } else {
      // Kneeling or looking down, the eye may turn: a square round it, out
      // to where the haze has taken the gravel, whichever way it looks.
      const half = frame.fogFar * 1.1;
      plane = new PlaneGeometry(half * 2, half * 2, 240, 240);
      plane.rotateX(-Math.PI / 2);
      plane.translate(frame.eye[0], 0, frame.eye[2]);
    }
    const gravel = new Mesh(plane, gravelMaterial);
    gravel.frustumCulled = false;
    root.add(gravel);

    const geometry = stoneGeometry(stones);
    const rocks = geometry ? new Mesh(geometry, stoneMaterial) : null;
    if (rocks) {
      rocks.frustumCulled = false;
      root.add(rocks);
    }

    // The rake map covers the near ground, where a stroke reads; on the
    // plan, the whole sheet, whichever way it is turned.
    const sheet = PLAN_SIZE * 0.75;
    const rect = isPlan
      ? { x0: -sheet, x1: sheet, z0: -sheet, z1: sheet }
      : {
          x0: area.x0,
          x1: area.x1,
          z0: Math.max(area.z0, area.z1 - 9),
          z1: area.z1,
        };
    const field = createRakeField(
      rect,
      isPlan ? 160 : 192,
      isPlan ? 160 : 144,
      (x, z) => fieldDistance(stones, x, z) < 0
    );
    const garden = `${isPlan ? "plan" : shape}|${stones.map((s) => s.slug).join("|")}`;
    const kept = keptRake.get(garden);
    if (kept) {
      field.carry(kept);
      keptRake.delete(garden);
      // Fresh again on this plate: the clock runs until it settles.
      dirty = true;
      kick();
    }
    const texture = new DataTexture(
      field.data,
      field.width,
      field.height,
      RGBAFormat,
      FloatType
    );
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearFilter;
    texture.needsUpdate = true;
    uniforms.uRake.value = texture;
    uniforms.uRakeRect.value.set(
      rect.x0,
      rect.z0,
      1 / (rect.x1 - rect.x0),
      1 / (rect.z1 - rect.z0)
    );

    const count = Math.min(MAX_STONES, stones.length);
    uniforms.uCount.value = count;
    for (let i = 0; i < MAX_STONES; i++) {
      const s = stones[i];
      const a = uniforms.uA.value[i];
      const b = uniforms.uB.value[i];
      if (!a || !b) continue;
      if (s && i < count) {
        a.set(s.x, s.z, s.rx, s.rz);
        b.set(Math.cos(s.angle), Math.sin(s.angle), s.height, 0);
      } else {
        a.set(0, 0, 1, 1);
        b.set(1, 0, 0, 0);
      }
    }
    uniforms.uFog.value.set(frame.fogNear, frame.fogFar);
    if (isPlan) shownTurn = plan.turn;
    aimLight();
    built = {
      board: boardKey,
      shape,
      garden,
      frame: isPlan ? planFrame(shownTurn) : frame,
      planTurn: shownTurn,
      planReach: planReach(),
      stones,
      gravel,
      rocks,
      field,
      texture,
    };
  }

  function readStore() {
    const state = sceneStore.getState();
    hoveredStone = itemStone(state.hovered);
    const next = state.board ?? "";
    if (next !== boardKey) {
      boardKey = next;
      board = decodeBoard(state.board);
    }
  }

  function attach() {
    if (attached) return;
    attached = true;
    offStore = sceneStore.subscribe((s, prev) => {
      if (s.board !== prev.board || s.hovered !== prev.hovered) {
        readStore();
        kick();
      }
    });
    offTheme = watchTheme(colors);
    offHour = subscribeHour(() => {
      relight();
      kick();
    });
    offPlan = onPlan(kick);
    readStore();
    colors();
  }

  function detach() {
    if (!attached) return;
    attached = false;
    offStore();
    offTheme();
    offHour();
    offPlan();
    offStore = () => {};
    offTheme = () => {};
    offHour = () => {};
    offPlan = () => {};
    free();
    // Programs too: three compiles them again if this world is attached again.
    gravelMaterial.dispose();
    stoneMaterial.dispose();
    boardKey = "";
    hoveredStone = -1;
    hasLast = false;
    rakedAt = -Infinity;
    lastFrameAt = 0;
    setRaking(false);
    settle(false);
  }

  /** The stone the page or the pointer asks for: a hovered key row wins. */
  function wanted(): number {
    if (board.view === "plan") return plan.picked;
    if (hoveredStone >= 0) return hoveredStone;
    return board.focus;
  }

  function rakeTo(b: Built, turning: boolean): boolean {
    if (!rake.moved) return false;
    rake.moved = false;
    if (!motionOn()) return false;
    // On the plan a press turns it: only a passing mouse rakes, at rest.
    if (board.view === "plan" && (rake.pressed || turning)) {
      hasLast = false;
      return false;
    }
    const hit = groundAt(b.frame, rake.u, rake.v, ground);
    if (!hit) {
      hasLast = false;
      return false;
    }
    if (!hasLast || rake.lifted) {
      prevGround[0] = hit[0];
      prevGround[1] = hit[1];
      lastU = rake.u;
      lastV = rake.v;
      hasLast = true;
      rake.lifted = false;
      return false;
    }
    // A held button or a finger rakes for the visit; a passing mouse
    // only stirs the gravel, and it settles back.
    const changed = b.field.stroke(
      prevGround[0],
      prevGround[1],
      hit[0],
      hit[1],
      rake.pressed ? BITE_PRESS : BITE_HOVER,
      rake.pressed
    );
    prevGround[0] = hit[0];
    prevGround[1] = hit[1];
    lastU = rake.u;
    lastV = rake.v;
    return changed;
  }

  function frame(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    dt: number
  ) {
    if (!attached || !width || !height) return;
    // Compared by reference: no string is made per frame.
    const shape: Shape = width >= height ? "wide" : "tall";
    if (!built || built.board !== boardKey || built.shape !== shape)
      build(shape);
    const b = built;
    if (!b) return;

    // The plan's eye eases round to its turn by the wall clock, and the
    // frame the rake reads is made again once it rests there.
    let turning = false;
    if (board.view === "plan") {
      const gap = plan.turn - shownTurn;
      const at = performance.now();
      if (Math.abs(gap) > PLAN_REST) {
        // By the wall clock, so a slow device turns in the same time; the
        // first step after a rest is one ordinary frame.
        const step = planAt ? Math.min((at - planAt) / 1000, 0.1) : 1 / 60;
        planAt = at;
        shownTurn += gap * (1 - Math.exp(-step / PLAN_EASE));
        turning = true;
      } else {
        shownTurn = plan.turn;
        planAt = 0;
      }
      if (!turning && b.planTurn !== shownTurn) {
        b.frame = planFrame(shownTurn);
        b.planTurn = shownTurn;
      }
    }
    const f = b.frame;
    if (camera.fov !== f.fov) camera.fov = f.fov;
    if (board.view === "plan") {
      aimLight();
      planEye(shownTurn, b.planReach, eye);
      camera.position.set(eye[0], eye[1], eye[2]);
    } else camera.position.set(f.eye[0], f.eye[1], f.eye[2]);
    camera.lookAt(f.target[0], f.target[1], f.target[2]);
    camera.updateProjectionMatrix();

    const chosen = wanted();
    const shown = chosen < b.stones.length ? chosen : -1;
    if (shown !== uniforms.uActive.value) {
      uniforms.uActive.value = shown;
      sceneStore.setState({ active: shown >= 0 ? stoneItem(shown) : null });
    }

    const now = performance.now();
    const raked = rakeTo(b, turning);
    if (raked) rakedAt = now;
    // The gravel settles by the wall clock, not by frames: on a device
    // that draws slowly a stroke still clears in seconds, so its frames
    // end too. Capped, so a page coming back from the background does not
    // lose a fresh stroke at once.
    const wall = lastFrameAt ? (now - lastFrameAt) / 1000 : dt;
    lastFrameAt = now;
    const fresh = b.field.settle(Math.min(Math.max(dt, wall), 0.25));
    // One more upload after the map clears, so the last trace goes too.
    if (raked || fresh || dirty) b.texture.needsUpdate = true;
    dirty = raked || fresh;
    // The sampler is held only while the rake is moving: the stroke's own
    // burst of uploads is the gesture's cost, but a device too slow to
    // draw the settling gravel is stepped down as before (and its drawn
    // plate takes the rake from there).
    setRaking(rake.pressed || now - rakedAt < STROKE_HOLD_MS);

    if (!fresh) lastFrameAt = 0;
    settle(fresh || turning || dirty);
  }

  return {
    root,
    attach,
    detach,
    frame,
    inspect: () => ({
      built: built !== null,
      attached,
      children: root.children.length,
      pointer: [lastU, lastV],
    }),
    /** The rake map, for tests and the inspector. */
    field: () => built?.field ?? null,
    dispose: detach,
  };
}

export type GardenWorld = ReturnType<typeof createGardenWorld>;
