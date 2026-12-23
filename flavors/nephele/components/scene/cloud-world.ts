import { CEILING, levelOf } from "@/flavors/nephele/lib/ascent";
import { cloudItem, decodeBoard } from "@/flavors/nephele/lib/atlas/board";
import { setCarry } from "@/flavors/nephele/lib/atlas/carry";
import { climb, onClimb } from "@/flavors/nephele/lib/atlas/climb";
import {
  cloudFor,
  flatBase,
  latestYear,
  type Cloud,
} from "@/flavors/nephele/lib/atlas/cloud";
import {
  fitCloud,
  FRAME_H,
  toU,
  toV,
  type Shape,
} from "@/flavors/nephele/lib/atlas/frame";
import { onGust, takeGust } from "@/flavors/nephele/lib/atlas/gust";
import { onPageHover, pageHover } from "@/flavors/nephele/lib/atlas/hover";
import type { Light } from "@/flavors/nephele/lib/atlas/light";
import { lightNow } from "@/flavors/nephele/lib/atlas/observer";
import {
  bakeVolume,
  GRID,
  NOISE,
  noiseVolume,
  SIGMA,
  VOXELS,
} from "@/flavors/nephele/lib/atlas/volume";
import {
  Color,
  Data3DTexture,
  Group,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RedFormat,
  RepeatWrapping,
  RGFormat,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { sceneStore } from "@/lib/scene/store";

import { look, wind as pointerWind } from "./pointer";

/**
 * A storm is lit from across and from upwind, never from overhead or from
 * behind its anvil: whatever the hour, its sun stands well off to the
 * left, the side the plate draws it lit from, so the tower's upwind flank
 * is brilliant and its lee is in shadow. (A sun on the anvil's side would
 * put the whole tower in the anvil's shadow and light it flat.)
 */
function acrossLight(light: Light): Light {
  const x = -Math.max(Math.abs(light.x), 0.66);
  const len = Math.hypot(x, light.y, light.z) || 1;
  return { ...light, x: x / len, y: light.y / len, z: light.z / len };
}

/**
 * Seconds for a cloud to condense when the page's cloud changes, and to
 * clear when it goes. The first cloud on a page is not condensed: the
 * drawn plate already showed it, so the live one takes over fully formed
 * and the sky is never empty between the two.
 */
const FORM = 1.5;
const CLEAR = 0.5;
/** How fast the wind dies, per second. */
const CALM = 2.4;
/** The wind's springs: the drift and the shear and how they are damped. */
const DRIFT_K = 9;
const DRIFT_C = 5.2;
const SHEAR_K = 7;
const SHEAR_C = 4.2;
/** How far the wind may carry or shear a cloud, in stage widths. */
const MOST_DRIFT = 0.055;
const MOST_SHEAR = 0.07;
/** How hard a breath of wind drives the drift (and the shear). */
const BLOW = 1.5;
/**
 * The eye: how far the rays may lean through the cloud's depth (a slope,
 * km across per km deep), toward a hovering pointer and, on the ascent,
 * up or down with the climb, and the spring that turns it.
 */
const MOST_LOOK = 0.42;
const LOOK_K = 16;
const LOOK_C = 8;
/** Per km the reader is above (or below) a cloud on the ascent: the slope the eye takes. */
const CLIMB_LOOK = 0.16;
/** The stir: the most it turns the billows (radians at its heart), its reach and how fast it dies. */
const MOST_STIR = 1.3;
const STIR_REACH = 0.22;
const STIR_CALM = 1.4;
/** Below this everything is still and the clock may sleep. */
const STILL = 0.0004;
/** Ray steps through a cloud at each tier. */
const STEPS: Record<1 | 2, number> = { 1: 24, 2: 36 };
const MAX_STEPS = 48;
/**
 * The march runs into its own buffer at this many pixels per CSS pixel,
 * under the canvas's own density, and is softened on the way up: the
 * jitter between neighbouring rays averages out instead of reading as
 * grain, and fewer rays pay for the extra steps.
 */
const MARCH_DPR: Record<1 | 2, number> = { 1: 0.6, 2: 0.85 };

/*
 * The quad over the cloud's fit rect. On the ascent the whole cloud moves
 * down the window by `uSink` (frame units) as the reader climbs past it:
 * the quad moves, the frame coordinates it marches in do not.
 */
const VERTEX = /* glsl */ `
uniform vec4 uRect;
uniform vec2 uFrame;
uniform float uSink;
varying vec2 vFrame;
void main() {
  vec2 uv = position.xy * 0.5 + 0.5;
  vec2 f = vec2(mix(uRect.x, uRect.z, uv.x), mix(uRect.w, uRect.y, uv.y));
  vFrame = f;
  float y = f.y + uSink;
  gl_Position = vec4(f.x / uFrame.x * 2.0 - 1.0, 1.0 - y / uFrame.y * 2.0, 0.0, 1.0);
}
`;

/*
 * A short march front to back through the baked volume: density and the
 * sunlight reaching each cell come from one texture read, the billows
 * from two reads of a tiling noise that the wind carries along. Lit by
 * the baked sun (with a powder term, so the edges facing the light are
 * darker and the masses read as heaps) and an ambient from the sky above
 * to the shadowed base.
 */
const FRAGMENT = /* glsl */ `
precision highp sampler3D;
uniform sampler3D uVolume;
uniform sampler3D uNoise;
uniform vec4 uFit;
uniform vec3 uBoxMin;
uniform vec3 uBoxSize;
uniform float uSteps;
uniform float uCover;
uniform float uDrift;
uniform float uShear;
uniform float uLift;
uniform float uTop;
uniform float uErode;
uniform float uSigma;
uniform float uOpacity;
uniform float uFlat;
uniform vec3 uAdvect;
uniform vec2 uFibre;
uniform vec3 uBase;
uniform float uFloor;
uniform vec2 uLook;
uniform vec4 uStir;
uniform vec3 uSun;
uniform vec3 uSky;
uniform vec3 uShade;
uniform vec3 uDeep;
varying vec2 vFrame;

void main() {
  float x = (vFrame.x - uFit.x) / uFit.z;
  float y = (uFit.y - vFrame.y) / uFit.z;
  float h = clamp((y - uFit.w) / max(uTop - uFit.w, 0.1), 0.0, 1.0);
  // The wind carries the whole cloud and leans its upper parts further.
  x -= uDrift + uShear * h * h;
  y -= uLift * h;
  // The stir: a slow eddy round where the pointer moved, turning the air
  // (and the cloud in it) most at its heart and not at all past its reach.
  vec2 sd = vec2(x, y) - uStir.xy;
  float eddy = uStir.z * exp(-dot(sd, sd) / (uStir.w * uStir.w));
  float ec = cos(eddy);
  float es = sin(eddy);
  vec2 xy = uStir.xy + vec2(ec * sd.x - es * sd.y, es * sd.x + ec * sd.y);
  vec2 q2 = (xy - uBoxMin.xy) / uBoxSize.xy;
  // The eye leans the rays through the depth: a ray's footprint shifts by
  // the slope across the box, so the near and far masses part.
  vec2 lean = uLook * uBoxSize.z / uBoxSize.xy;
  vec2 reach = abs(lean) * 0.5;
  if (q2.x < -reach.x || q2.y < -reach.y || q2.x > 1.0 + reach.x || q2.y > 1.0 + reach.y) discard;
  float dz = 1.0 / uSteps;
  // Interleaved gradient noise: neighbouring rays start at well-spread
  // depths, so the soft upsample averages them into a smooth tone.
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float T = 1.0;
  vec3 col = vec3(0.0);
  float threshold = 1.0 - uCover;
  for (int i = 0; i < ${MAX_STEPS}; i++) {
    if (float(i) >= uSteps) break;
    float qz = 1.0 - (float(i) + jitter) * dz;
    vec3 q = vec3(q2 + lean * (qz - 0.5), qz);
    if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) continue;
    vec2 s = texture(uVolume, q).rg;
    if (s.r < 0.004) continue;
    vec3 p = uBoxMin + q * uBoxSize;
    // Past the tower, an anvil's edge is torn into fibres along the wind:
    // its billows are stretched across and squeezed up and down.
    float fib = smoothstep(uFibre.x, uFibre.x + 1.6, p.x) * smoothstep(uFibre.y - 0.2, uFibre.y + 0.4, p.y);
    vec3 pn = p * vec3(1.0 - 0.55 * fib, 1.0 + 0.9 * fib, 1.0);
    pn.z += eddy * 0.6;
    float n1 = texture(uNoise, pn * 0.32 + uAdvect).r;
    float n2 = texture(uNoise, pn * 1.1 - uAdvect * 1.6).r;
    float billow = n1 * 0.7 + n2 * 0.3;
    // A heaped cloud keeps its flat base: little erosion where it forms.
    float floorline = mix(1.0, smoothstep(0.0, 0.1, h), uFlat);
    float d = (s.r - threshold) - (1.0 - billow) * uErode * (1.0 + 0.35 * fib) * (1.0 - s.r * 0.4) * (0.3 + 0.7 * floorline);
    d = clamp(d * 2.6, 0.0, 1.0);
    if (d <= 0.0) continue;
    float a = 1.0 - exp(-d * uSigma * uBoxSize.z * dz);
    // The sun's share falls off steeply into the cloud: brilliant on the
    // faces turned to it, grey in the folds and on the far side.
    float sun = pow(s.g, 1.6) * (1.0 - uBase.z + uBase.z * billow);
    float powder = 1.0 - exp(-d * 5.0);
    float up = smoothstep(0.05, 0.95, q.y);
    vec3 ambient = mix(uDeep, mix(uShade, uSky, up), 0.35 + 0.65 * up);
    // Deep inside a mass the sky's light is hidden: the crevices darken.
    // Light scattered round inside a big cloud keeps its folds grey-white,
    // not charcoal: uFloor lifts the shadowed share and opens the folds.
    float open = mix(1.0 - s.r * 0.55, 1.0, uFloor * 0.6);
    vec3 c = uSun * (sun + uFloor * 0.5 * (1.0 - sun)) * (1.1 + 0.9 * powder) + ambient * 0.64 * open * open;
    // The base sits in its own shadow: cooler and darker toward where it forms.
    // A storm's is rain-dark but low: its tower stands lit above it.
    c = mix(uDeep * 0.9 + c * 0.3, c, uBase.y + (1.0 - uBase.y) * smoothstep(0.0, uBase.x, h));
    col += T * a * c;
    T *= 1.0 - a;
    if (T < 0.012) break;
  }
  float alpha = (1.0 - T) * uOpacity;
  if (alpha < 0.003) discard;
  gl_FragColor = vec4(col / max(1.0 - T, 1e-4), alpha);
  #include <colorspace_fragment>
}
`;

/** Laid over the shown clouds' rects only (their union), not the whole canvas. */
const COMPOSITE_VERTEX = /* glsl */ `
uniform vec4 uRect;
uniform vec2 uFrame;
varying vec2 vUv;
void main() {
  vec2 uv = position.xy * 0.5 + 0.5;
  vec2 f = vec2(mix(uRect.x, uRect.z, uv.x), mix(uRect.w, uRect.y, uv.y));
  vec2 clip = vec2(f.x / uFrame.x * 2.0 - 1.0, 1.0 - f.y / uFrame.y * 2.0);
  vUv = clip * 0.5 + 0.5;
  gl_Position = vec4(clip, 0.0, 1.0);
}
`;

/*
 * The march's buffer laid over the canvas: four bilinear taps a little
 * under a texel apart, a tent over the nine nearest rays, so the jittered
 * starts average out. The buffer holds premultiplied light; it is
 * unpremultiplied for the blend and the output encoding.
 */
const COMPOSITE_FRAGMENT = /* glsl */ `
uniform sampler2D uImage;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec2 o = uTexel * 0.75;
  vec4 c = texture(uImage, vUv + vec2(-o.x, -o.y))
    + texture(uImage, vUv + vec2(o.x, -o.y))
    + texture(uImage, vUv + vec2(-o.x, o.y))
    + texture(uImage, vUv + vec2(o.x, o.y));
  c *= 0.25;
  if (c.a < 0.003) discard;
  gl_FragColor = vec4(c.rgb / c.a, c.a);
  #include <colorspace_fragment>
}
`;

/** What the march needs of the renderer (a WebGLRenderer). */
export type Marcher = Pick<
  WebGLRenderer,
  | "autoClear"
  | "clear"
  | "getClearAlpha"
  | "getClearColor"
  | "getRenderTarget"
  | "render"
  | "setClearColor"
  | "setRenderTarget"
>;

type Layer = {
  mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  volume: Data3DTexture;
  uniforms: ReturnType<typeof layerUniforms>;
  /** The cloud on this layer, its index on the board, or -1. */
  cloud: Cloud | null;
  index: number;
  /** How condensed it is, 0..1, and where it is going. */
  cover: number;
  target: number;
  /** Seconds a full condensation (or clearing) takes. */
  pace: number;
  /** The frame its placement was fitted for. */
  fitted: Shape | null;
};

function layerUniforms() {
  const uVolume: { value: Data3DTexture | null } = { value: null };
  const uNoise: { value: Data3DTexture | null } = { value: null };
  return {
    uVolume,
    uNoise,
    uRect: { value: new Vector4() },
    uFrame: { value: new Vector2(2000, FRAME_H) },
    /** How far the ascent has sunk the cloud down the window, frame units. */
    uSink: { value: 0 },
    uFit: { value: new Vector4() },
    uBoxMin: { value: new Vector3() },
    uBoxSize: { value: new Vector3(1, 1, 1) },
    uSteps: { value: STEPS[2] },
    uCover: { value: 0 },
    uDrift: { value: 0 },
    uShear: { value: 0 },
    uLift: { value: 0 },
    uTop: { value: 1 },
    uErode: { value: 0.42 },
    uSigma: { value: SIGMA * 1.6 },
    uOpacity: { value: 1 },
    uFlat: { value: 0 },
    uAdvect: { value: new Vector3() },
    /** Where an anvil's fibres begin, km across and up; far away if none. */
    uFibre: { value: new Vector2(1e4, 1e4) },
    /**
     * The base's shadow: how far up it reaches (0..1 of the height), how
     * much light it leaves at the foot, and how much the billows mottle the
     * sunlit faces.
     */
    uBase: { value: new Vector3(0.45, 0.3, 0.55) },
    /** How far scattered light lifts the shadowed parts, 0..1. */
    uFloor: { value: 0.3 },
    /** The eye's lean through the depth, km across and up per km deep. */
    uLook: { value: new Vector2() },
    /** The stir's heart (km across and up), its turn (radians) and reach (km). */
    uStir: { value: new Vector4(0, 0, 0, 1) },
    uSun: { value: new Color(1, 1, 1) },
    uSky: { value: new Color(0.6, 0.7, 0.85) },
    uShade: { value: new Color(0.5, 0.55, 0.62) },
    uDeep: { value: new Color(0.3, 0.34, 0.4) },
  };
}

/**
 * The sky as plain three.js under the shared R3F root: the page's cloud,
 * raymarched through a small baked volume and laid exactly where the plate
 * draws it, and the one it replaces clearing behind it. The page's hover
 * chooses the cloud; the pointer (or the page's gust) is a wind that
 * carries and shears it, then lets it settle. When it is still the world
 * says so and the clock sleeps. `attach` builds and subscribes; `detach`
 * unsubscribes and frees every geometry, program and texture, so a later
 * `attach` starts clean.
 */
export function createCloudWorld() {
  const root = new Group();
  /** The clouds are marched into `target` from this scene; root shows it. */
  const offscreen = new Scene();
  const eye = new OrthographicCamera();
  let built: {
    geometry: PlaneGeometry;
    noise: Data3DTexture;
    front: Layer;
    back: Layer;
    target: WebGLRenderTarget;
    composite: Mesh<PlaneGeometry, ShaderMaterial>;
    texel: Vector2;
    /** The union of the shown layers' rects, in frame units, and the frame. */
    cover: { rect: Vector4; frame: Vector2 };
  } | null = null;
  let attached = false;
  let boardKey = "";
  let board = decodeBoard(null);
  let latest: number | null = null;
  let hovered = -1;
  let shape: Shape | null = null;
  let light: Light | null = null;
  let offStore = () => {};
  let offTheme = () => {};
  let offHover = () => {};
  let offGust = () => {};
  let offClimb = () => {};

  /** Baked volumes by board index, for the current light. */
  const cache = new Map<number, Uint8Array>();
  let scratch: Float32Array | null = null;
  let first = true;
  let frames = 0;
  /**
   * The monitor stepped the scene down a tier: this device cannot keep up,
   * so whatever is condensing or clearing finishes on the next frame and
   * the page is freed, instead of crawling on at a few frames a second.
   */
  let hurry = false;
  let bakes = 0;
  let published: string | null = null;
  let publishedIndex = -2;

  /* The wind: velocity, and the drift and shear it drives (stage widths). */
  let windX = 0;
  let windY = 0;
  let drift = 0;
  let driftV = 0;
  let shear = 0;
  let shearV = 0;
  let lift = 0;
  let liftV = 0;
  /* The eye's lean (slopes) and its spring, and the stir and its heart. */
  let lookX = 0;
  let lookXV = 0;
  let lookY = 0;
  let lookYV = 0;
  let stir = 0;
  let stirU = 0.5;
  let stirV = 0.5;
  const advect = new Vector3();
  /** The two layers in drawing order, refilled in place each frame. */
  const order: Layer[] = [];
  const gust: [number, number] = [0, 0];

  const sun = new Color();
  const sky = new Color();
  const shade = new Color();
  const deep = new Color();
  /** A low sun is a warm one: mixed into the sunlight by its elevation. */
  const low = new Color("#ffcf9a");
  /**
   * On the ascent the light changes as the reader climbs: hazy and warm
   * near the ground, hard and clear above the weather, the sky's light
   * deepening toward the blue of the upper air. Mixed per frame into these.
   */
  const haze = new Color("#e9d2b8");
  const aloft = new Color("#fffdf8");
  const upper = new Color("#7f9fd0");
  const climbSun = new Color();
  const climbSky = new Color();
  let night = false;

  function makeLayer(geometry: PlaneGeometry, noise: Data3DTexture): Layer {
    const uniforms = layerUniforms();
    const volume = new Data3DTexture(
      new Uint8Array(VOXELS * 2),
      GRID.x,
      GRID.y,
      GRID.z
    );
    volume.format = RGFormat;
    volume.type = UnsignedByteType;
    volume.minFilter = LinearFilter;
    volume.magFilter = LinearFilter;
    volume.unpackAlignment = 1;
    uniforms.uVolume.value = volume;
    uniforms.uNoise.value = noise;
    const material = new ShaderMaterial({
      uniforms,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.visible = false;
    offscreen.add(mesh);
    return {
      mesh,
      volume,
      uniforms,
      cloud: null,
      index: -1,
      cover: 0,
      target: 0,
      pace: FORM,
      fitted: null,
    };
  }

  function build() {
    const geometry = new PlaneGeometry(2, 2);
    const noise = new Data3DTexture(noiseVolume(), NOISE, NOISE, NOISE);
    noise.format = RedFormat;
    noise.type = UnsignedByteType;
    noise.minFilter = LinearFilter;
    noise.magFilter = LinearFilter;
    noise.wrapS = RepeatWrapping;
    noise.wrapT = RepeatWrapping;
    noise.wrapR = RepeatWrapping;
    noise.unpackAlignment = 1;
    noise.needsUpdate = true;
    const back = makeLayer(geometry, noise);
    const front = makeLayer(geometry, noise);
    back.mesh.renderOrder = 1;
    front.mesh.renderOrder = 2;
    // Stored as sRGB so the faint edges keep their steps; read back linear.
    const target = new WebGLRenderTarget(1, 1, {
      depthBuffer: false,
      colorSpace: SRGBColorSpace,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
    });
    const texel = new Vector2(1, 1);
    const cover = { rect: new Vector4(), frame: new Vector2(2000, FRAME_H) };
    const composite = new Mesh(
      geometry,
      new ShaderMaterial({
        uniforms: {
          uImage: { value: target.texture },
          uTexel: { value: texel },
          uRect: { value: cover.rect },
          uFrame: { value: cover.frame },
        },
        vertexShader: COMPOSITE_VERTEX,
        fragmentShader: COMPOSITE_FRAGMENT,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      })
    );
    composite.frustumCulled = false;
    composite.visible = false;
    root.add(composite);
    built = { geometry, noise, front, back, target, composite, texel, cover };
    scratch = new Float32Array(VOXELS);
  }

  function free() {
    if (!built) return;
    for (const layer of [built.front, built.back]) {
      layer.mesh.removeFromParent();
      layer.mesh.material.dispose();
      layer.volume.dispose();
    }
    built.composite.removeFromParent();
    built.composite.material.dispose();
    built.target.dispose();
    built.geometry.dispose();
    built.noise.dispose();
    built = null;
    scratch = null;
    cache.clear();
  }

  function colors() {
    sun.setStyle(tokenColor("--color-sun", "#fff6e6"));
    sky.setStyle(tokenColor("--color-cloud-sky", "#a9bdd4"));
    shade.setStyle(tokenColor("--color-cloud-shade", "#8f99a8"));
    deep.setStyle(tokenColor("--color-cloud-deep", "#5e6878"));
    const next = lightNow();
    if (
      !light ||
      next.x !== light.x ||
      next.y !== light.y ||
      next.z !== light.z
    ) {
      light = next;
      // A new light: every cloud is baked again as it is shown.
      cache.clear();
      if (built) {
        for (const layer of [built.front, built.back]) {
          if (layer.cloud) load(layer, layer.cloud, layer.index);
        }
      }
    }
    night = document.documentElement.dataset.theme === "dark";
    if (light && !night) {
      sun.lerp(
        low,
        Math.min(1, Math.max(0, (32 - light.elevation) / 22)) * 0.55
      );
    }
    if (built) {
      for (const layer of [built.front, built.back]) {
        layer.uniforms.uSun.value.copy(sun);
        layer.uniforms.uSky.value.copy(sky);
        layer.uniforms.uShade.value.copy(shade);
        layer.uniforms.uDeep.value.copy(deep);
      }
    }
    kick();
  }

  /** Puts a cloud's baked volume on a layer (baking it on first sight). */
  function load(layer: Layer, cloud: Cloud, index: number) {
    if (!light || !scratch) return;
    let data = cache.get(index);
    if (!data) {
      data = new Uint8Array(VOXELS * 2);
      bakeVolume(
        cloud,
        cloud.genus === "cumulonimbus" ? acrossLight(light) : light,
        data,
        scratch
      );
      bakes++;
      cache.set(index, data);
    }
    layer.volume.image.data = data;
    layer.volume.needsUpdate = true;
    layer.cloud = cloud;
    layer.index = index;
    layer.fitted = null;
    const u = layer.uniforms;
    u.uBoxMin.value.set(cloud.box.x0, cloud.box.y0, cloud.box.z0);
    u.uBoxSize.value.set(
      cloud.box.x1 - cloud.box.x0,
      cloud.box.y1 - cloud.box.y0,
      cloud.box.z1 - cloud.box.z0
    );
    u.uTop.value = cloud.top;
    let fx = 1e4;
    let fy = 1e4;
    for (const p of cloud.puffs) {
      if (!p.fibrous) continue;
      fx = Math.min(fx, p.x - p.rx * 0.4);
      fy = Math.min(fy, p.y - p.ry);
    }
    u.uFibre.value.set(fx, fy);
    // Thin genera are fainter and more eroded; heaps are dense.
    const thin = cloud.genus === "cirrus" || cloud.genus === "stratus";
    u.uErode.value = thin ? 0.7 : 0.62;
    u.uFlat.value = flatBase(cloud.genus) ? 1 : 0;
    // A storm: a flat, rain-dark base under a tower lit on its sunward
    // flank and shadowed on its lee, as the plate draws it.
    const storm = cloud.genus === "cumulonimbus";
    u.uBase.value.set(storm ? 0.2 : 0.45, storm ? 0.12 : 0.3, 0.55);
    u.uSigma.value = SIGMA * (thin ? 1.2 : 2.6);
    // A storm's lee is in deep shadow: little light scattered round to it.
    u.uFloor.value = storm ? 0.08 : 0.2;
  }

  /** Lays a layer's quad over its cloud in the current frame. */
  function place(layer: Layer, frame: Shape) {
    if (!layer.cloud || layer.fitted === frame) return;
    layer.fitted = frame;
    const fit = fitCloud(layer.cloud, frame);
    const u = layer.uniforms;
    const box = layer.cloud.box;
    // Room for the wind on either side, for the lean aloft, and for the
    // eye leaning through the cloud's depth.
    const deep = (box.z1 - box.z0) * MOST_LOOK * 0.5 * fit.scale;
    const pad = fit.w * (MOST_DRIFT + MOST_SHEAR) * 1.1 + deep;
    u.uRect.value.set(
      toU(fit, box.x0) - pad,
      toV(fit, box.y1) - fit.h * 0.03 - deep,
      toU(fit, box.x1) + pad,
      toV(fit, box.y0) + fit.h * 0.01 + deep
    );
    u.uFrame.value.set(fit.w, fit.h);
    u.uFit.value.set(fit.ox, fit.oy, fit.scale, layer.cloud.base);
  }

  function readStore() {
    const next = sceneStore.getState().board ?? "";
    if (next !== boardKey) {
      boardKey = next;
      board = decodeBoard(sceneStore.getState().board);
      latest = latestYear(board.sources);
      cache.clear();
      // A new page's plate has drawn its cloud: the live one takes over formed.
      first = true;
      if (built) {
        for (const layer of [built.front, built.back]) {
          layer.cloud = null;
          layer.index = -1;
          layer.cover = 0;
          layer.target = 0;
          layer.mesh.visible = false;
        }
      }
    }
  }

  function onResize() {
    kick(3);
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
      if (s.tier > 0 && s.tier < prev.tier) {
        hurry = true;
        kick();
      }
    });
    offHover = onPageHover(() => {
      hovered = pageHover();
      kick();
    });
    offGust = onGust(() => kick());
    offClimb = onClimb(() => kick());
    // A resized canvas is cleared: draw again once its new size has landed.
    addEventListener("resize", onResize, { passive: true });
    offTheme = watchTheme(colors);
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
    offGust();
    offClimb();
    removeEventListener("resize", onResize);
    offStore = () => {};
    offTheme = () => {};
    offHover = () => {};
    offGust = () => {};
    offClimb = () => {};
    free();
    boardKey = "";
    board = decodeBoard(null);
    hovered = -1;
    shape = null;
    light = null;
    first = true;
    frames = 0;
    hurry = false;
    published = null;
    publishedIndex = -2;
    windX = windY = drift = driftV = shear = shearV = lift = liftV = 0;
    lookX = lookXV = lookY = lookYV = stir = 0;
    advect.set(0, 0, 0);
    setCarry(0, 0, 0);
    settle(false);
  }

  /** The cloud the page asks for: a pointed-at plate wins over the page's own. */
  function wanted(): number {
    if (hovered >= 0 && hovered < board.sources.length) return hovered;
    if (board.focus >= 0) return board.focus;
    return board.sources.length > 0 ? 0 : -1;
  }

  /** Brings cloud `index` forward, clearing the one before behind it. */
  function choose(index: number) {
    if (!built) return;
    const { front, back } = built;
    if (front.index === index) return;
    if (back.index === index && back.cloud) {
      // Coming back to the one still clearing: it condenses again from there.
      built.front = back;
      built.back = front;
    } else {
      // The front clears behind; the back takes the new cloud.
      built.front = back;
      built.back = front;
      const source = board.sources[index];
      const incoming = built.front;
      incoming.cover = 0;
      if (source) {
        load(incoming, cloudFor(source, index, latest), index);
      } else {
        incoming.cloud = null;
        incoming.index = -1;
      }
    }
    built.front.target = built.front.cloud ? 1 : 0;
    built.front.pace = FORM;
    // The plate drew this cloud already: the live one takes over formed.
    if (first) built.front.cover = built.front.target;
    built.back.target = 0;
    built.back.pace = CLEAR;
    built.front.mesh.renderOrder = 2;
    built.back.mesh.renderOrder = 1;
    first = false;
  }

  /** The renderer's clear state, kept across the march into the buffer. */
  const keepClear = new Color();

  /** Marches the shown clouds into the buffer, at the tier's density. */
  function march(gl: Marcher, width: number, height: number, tier: 1 | 2) {
    if (!built) return;
    const { target, texel } = built;
    const w = Math.max(1, Math.round(width * MARCH_DPR[tier]));
    const h = Math.max(1, Math.round(height * MARCH_DPR[tier]));
    if (target.width !== w || target.height !== h) {
      target.setSize(w, h);
      texel.set(1 / w, 1 / h);
    }
    const before = gl.getRenderTarget();
    const autoClear = gl.autoClear;
    const alpha = gl.getClearAlpha();
    gl.getClearColor(keepClear);
    gl.autoClear = false;
    gl.setRenderTarget(target);
    gl.setClearColor(0x000000, 0);
    gl.clear(true, false, false);
    gl.render(offscreen, eye);
    gl.setRenderTarget(before);
    gl.setClearColor(keepClear, alpha);
    gl.autoClear = autoClear;
  }

  function tick(width: number, height: number, dt: number, gl?: Marcher) {
    if (!attached || !built || !width || !height) return;
    frames++;
    const frame: Shape = width / height > 1.25 ? "wide" : "tall";
    if (frame !== shape) shape = frame;

    const chosen = wanted();
    if (chosen !== built.front.index) choose(chosen);
    if (chosen !== publishedIndex) {
      // Made only when the cloud changes: no string per frame.
      published = chosen >= 0 ? cloudItem(chosen) : null;
      publishedIndex = chosen;
      sceneStore.setState({ active: published });
    } else if (sceneStore.getState().active !== published) {
      sceneStore.setState({ active: published });
    }

    const step = Math.min(dt, 1 / 20);
    const live = motionOn();
    const hurried = hurry;
    hurry = false;
    let raised = false;
    const pending = takeGustInto(gust) || pointerWind.take(gust);
    if (pending && live) {
      windX = Math.max(-2, Math.min(2, windX + gust[0]));
      windY = Math.max(-1, Math.min(1, windY + gust[1]));
      raised = true;
    }

    // The wind dies away; the cloud is carried, leans, and springs back.
    const calm = Math.exp(-step * CALM);
    windX *= calm;
    windY *= calm;
    driftV += (windX * 0.5 * BLOW - DRIFT_K * drift - DRIFT_C * driftV) * step;
    drift += driftV * step;
    shearV += (windX * 0.6 * BLOW - SHEAR_K * shear - SHEAR_C * shearV) * step;
    shear += shearV * step;
    liftV += (windY * 0.3 - DRIFT_K * lift - DRIFT_C * liftV) * step;
    lift += liftV * step;
    drift = Math.max(-MOST_DRIFT, Math.min(MOST_DRIFT, drift));
    shear = Math.max(-MOST_SHEAR, Math.min(MOST_SHEAR, shear));
    lift = Math.max(-MOST_DRIFT, Math.min(MOST_DRIFT, lift));
    const gusting = Math.abs(windX) + Math.abs(windY);
    advect.x -= windX * step * 0.06;
    advect.y -= windY * step * 0.03;

    // The eye turns toward a hovering pointer, to look round the cloud,
    // and springs back square when it leaves. With motion off it stays square.
    const wantX = live && look.over ? (look.u - 0.5) * 2 * MOST_LOOK : 0;
    const wantY = live && look.over ? (0.5 - look.v) * 2 * MOST_LOOK : 0;
    lookXV += (LOOK_K * (wantX - lookX) - LOOK_C * lookXV) * step;
    lookX += lookXV * step;
    lookYV += (LOOK_K * (wantY - lookY) - LOOK_C * lookYV) * step;
    lookY += lookYV * step;
    if (!live) lookX = lookXV = lookY = lookYV = 0;
    const turning =
      Math.abs(wantX - lookX) + Math.abs(lookXV) > STILL ||
      Math.abs(wantY - lookY) + Math.abs(lookYV) > STILL;

    // The stir gathers with the pointer's moves and dies away.
    const stirred = look.takeStir();
    if (stirred > 0 && live) {
      stir = Math.min(MOST_STIR, stir + stirred * 2.2);
      stirU = look.u;
      stirV = look.v;
    }
    stir *= Math.exp(-step * STIR_CALM);
    if (!live || stir < 0.002) stir = 0;

    // Climbing, the light changes with the altimeter: warm haze below,
    // clear hard light above, the sky's own light bluer aloft.
    const aloftBy = climb.active
      ? Math.min(1, Math.max(0, climb.alt / (CEILING * 0.8)))
      : -1;
    if (aloftBy >= 0) {
      climbSun.copy(sun);
      climbSky.copy(sky);
      // By night the moon's light only brightens with the climb.
      if (!night) {
        climbSun.lerp(haze, 0.35 * (1 - aloftBy)).lerp(aloft, 0.4 * aloftBy);
        climbSky.lerp(upper, 0.45 * aloftBy);
      }
      climbSun.multiplyScalar(0.9 + 0.22 * aloftBy);
    }

    let forming = false;
    const tier = sceneStore.getState().tier === 2 ? 2 : 1;
    const steps = STEPS[tier];
    // Back then front, without a new array each frame.
    order[0] = built.back;
    order[1] = built.front;
    for (let i = 0; i < order.length; i++) {
      const layer = order[i];
      if (!layer) continue;
      if (layer.cover !== layer.target) {
        const rate = step / layer.pace;
        layer.cover =
          layer.target > layer.cover
            ? Math.min(layer.target, layer.cover + rate)
            : Math.max(layer.target, layer.cover - rate);
        if (!live || hurried) layer.cover = layer.target;
        forming = forming || layer.cover !== layer.target;
      }
      const shown = layer.cloud !== null && layer.cover > 0.001;
      layer.mesh.visible = shown;
      if (!shown) continue;
      // On the ascent every cloud is drawn at the altimeter's scale.
      place(layer, climb.active ? "ascent" : frame);
      const u = layer.uniforms;
      const eased = layer.cover * layer.cover * (3 - 2 * layer.cover);
      u.uCover.value = eased;
      u.uOpacity.value = Math.min(1, layer.cover * 1.6);
      u.uSteps.value = steps;
      const fit = u.uFit.value;
      const kmPerWidth = u.uFrame.value.x / Math.max(fit.z, 1e-6);
      u.uDrift.value = drift * kmPerWidth;
      u.uShear.value = shear * kmPerWidth;
      u.uLift.value = lift * kmPerWidth;
      u.uAdvect.value.copy(advect);
      // On the ascent each cloud stands at its height against the reading,
      // and the eye looks down on the clouds below and up at those above.
      const below =
        climb.active && layer.cloud ? climb.alt - levelOf(layer.cloud) : 0;
      // At the cloud's own scale, which the tape takes on with it in hand.
      u.uSink.value = below * fit.z;
      const climbLook = Math.max(
        -MOST_LOOK,
        Math.min(MOST_LOOK, below * CLIMB_LOOK)
      );
      u.uLook.value.set(
        Math.max(-MOST_LOOK, Math.min(MOST_LOOK, lookX)),
        Math.max(-MOST_LOOK, Math.min(MOST_LOOK, lookY + climbLook))
      );
      // The stir's heart, from the stage's share into the cloud's km.
      const sx = stirU * u.uFrame.value.x;
      const sy = stirV * u.uFrame.value.y - u.uSink.value;
      u.uStir.value.set(
        (sx - fit.x) / Math.max(fit.z, 1e-6),
        (fit.y - sy) / Math.max(fit.z, 1e-6),
        stir,
        STIR_REACH * (u.uBoxSize.value.x + u.uBoxSize.value.y) * 0.5
      );
      u.uSun.value.copy(aloftBy >= 0 ? climbSun : sun);
      u.uSky.value.copy(aloftBy >= 0 ? climbSky : sky);
      if (forming) u.uAdvect.value.y += (1 - layer.cover) * 0.08;
    }

    const moving =
      raised ||
      forming ||
      turning ||
      stir > 0 ||
      gusting > STILL ||
      Math.abs(drift) + Math.abs(driftV) > STILL ||
      Math.abs(shear) + Math.abs(shearV) > STILL ||
      Math.abs(lift) + Math.abs(liftV) > STILL;
    if (!moving) {
      // Still: snap the last fraction so the cloud rests exactly in place.
      windX = windY = drift = driftV = shear = shearV = lift = liftV = 0;
      lookX = wantX;
      lookY = wantY;
      lookXV = lookYV = 0;
    }
    // The lettered parts ride with the cloud (and rest with it).
    setCarry(drift, shear, lift);
    const drawn = built.front.mesh.visible || built.back.mesh.visible;
    if (drawn) {
      const { rect, frame: size } = built.cover;
      rect.set(Infinity, Infinity, -Infinity, -Infinity);
      for (let i = 0; i < order.length; i++) {
        const layer = order[i];
        if (!layer || !layer.mesh.visible) continue;
        const r = layer.uniforms.uRect.value;
        const sink = layer.uniforms.uSink.value;
        rect.set(
          Math.min(rect.x, r.x),
          Math.min(rect.y, r.y + sink),
          Math.max(rect.z, r.z),
          Math.max(rect.w, r.w + sink)
        );
        size.copy(layer.uniforms.uFrame.value);
      }
    }
    built.composite.visible = drawn;
    if (drawn && gl) march(gl, width, height, tier);
    // A climb step is the one frame its kick asked for, not motion: the
    // clock sleeps after it.
    settle(moving);
  }

  /** The page's gust, if any, into `out`. */
  function takeGustInto(out: [number, number]): boolean {
    const g = takeGust();
    if (!g) return false;
    out[0] = g[0];
    out[1] = g[1];
    return true;
  }

  return {
    root,
    /** The scene the clouds are marched from, into the buffer root shows. */
    offscreen,
    attach,
    detach,
    frame: tick,
    inspect: () => ({
      built: built !== null,
      attached,
      children: root.children.length + offscreen.children.length,
      marching: built?.composite.visible ?? false,
      buffer: built ? [built.target.width, built.target.height] : null,
      shown: built?.front.index ?? -1,
      clearing: built?.back.cover ?? 0,
      cover: built?.front.cover ?? 0,
      wind: windX,
      drift,
      shear,
      look: [lookX, lookY],
      stir,
      frames,
      bakes,
      cached: cache.size,
    }),
    dispose: detach,
  };
}

export type CloudWorld = ReturnType<typeof createCloudWorld>;
