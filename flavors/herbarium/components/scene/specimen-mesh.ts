import type { SpecimenBuffers } from "@/flavors/herbarium/lib/specimen/buffers";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  LineSegments,
  Mesh,
  ShaderMaterial,
  Vector2,
} from "three";

import {
  createLampUniforms,
  RELIEF_FRAGMENT,
  RELIEF_VERTEX,
  type LampUniforms,
} from "./relief";

/**
 * The specimen's three draw calls (stems as inked tubes, every fine line,
 * the translucent blades) on three shader materials that share one set of
 * uniforms. Growth is `uGrow` alone: each vertex slides from its origin to
 * its place over its own span, so the geometry is built once and never
 * touched again; the pointer's stir is `uBend` and `uFlutter`.
 */

const GROW = /* glsl */ `
uniform float uGrow;
uniform vec2 uBend;
uniform float uFlutter;
uniform float uHeight;
attribute vec3 aOrigin;
attribute vec2 aSpan;
attribute float aTone;
varying float vTone;

// Tones carry +8 on the parts that flutter (see SWAY in buffers.ts).
float swayOf() { return step(7.5, aTone); }
float toneOf() { return aTone - 8.0 * swayOf(); }

vec3 grown(vec3 target) {
  float f = clamp((uGrow - aSpan.x) / max(aSpan.y - aSpan.x, 1e-4), 0.0, 1.0);
  f = f * f * (3.0 - 2.0 * f);
  vec3 p = mix(aOrigin, target, f);
  float h = clamp(p.y / uHeight, 0.0, 1.4);
  p.xz += uBend * h * h * uHeight;
  float lever = length(target - aOrigin) * f;
  float phase = aSpan.x * 97.0;
  p += vec3(sin(phase), 0.4 * cos(phase * 1.3), cos(phase * 0.7)) * lever * uFlutter * h * swayOf();
  return p;
}
`;

const LINE_VERTEX = /* glsl */ `
${GROW}
void main() {
  vTone = toneOf();
  gl_Position = projectionMatrix * modelViewMatrix * vec4(grown(position), 1.0);
}
`;

const LINE_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uAccent;
uniform float uGrow;
uniform float uOpacity;
varying float vTone;
void main() {
  vec3 color = vTone > 1.5 && vTone < 2.5 ? uAccent : uInk;
  float alpha = vTone > 0.5 && vTone < 1.5 ? 0.42 : 1.0;
  if (vTone > 2.5) alpha = 1.0 - smoothstep(0.18, 0.4, uGrow);
  gl_FragColor = vec4(color, alpha * uOpacity);
  #include <colorspace_fragment>
}
`;

const BLADE_VERTEX = /* glsl */ `
${GROW}
${RELIEF_VERTEX}
varying float vFacing;
void main() {
  vTone = toneOf();
  vLeaf = aLeaf;
  vFacing = abs(normalize(normalMatrix * normal).z);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(grown(position), 1.0);
}
`;

/**
 * What the hand lens finds past x3: the blade's finer venation, drawn in
 * ink on the lamina. Tertiary veins cross between the side veins, a net of
 * areoles fills the fields between them, and short hairs fringe the margin.
 * All of it in the blade's own coordinates (as the relief is), faded in by
 * the lens (`uZoom`), and skipped below it, so the whole plant at x1 is
 * the clean plate it was. Each line is a few pixels wide at any zoom.
 */
const DETAIL = /* glsl */ `
uniform float uZoom;

vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

float hash1(float n) {
  return fract(sin(n * 91.345) * 47453.5453);
}

/** Smooth value noise, about -1 to 1. */
vec2 wobble(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  vec2 a = hash2(i);
  vec2 b = hash2(i + vec2(1.0, 0.0));
  vec2 c = hash2(i + vec2(0.0, 1.0));
  vec2 d = hash2(i + vec2(1.0, 1.0));
  return 2.0 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y) - 1.0;
}

/**
 * Distance to the nearest edge of a jittered cell net, in cell units. The
 * net is warped by a slow wobble, so its walls bend and its cells differ in
 * size and shape, as a real areole net does.
 */
float areoles(vec2 p) {
  p += 0.42 * wobble(p * 0.33);
  vec2 cell = floor(p);
  vec2 f = fract(p);
  float d1 = 8.0;
  float d2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 o = vec2(float(i), float(j));
      vec2 r = o + 0.05 + 0.9 * hash2(cell + o) - f;
      float d = dot(r, r);
      if (d < d1) {
        d2 = d1;
        d1 = d;
      } else if (d < d2) {
        d2 = d;
      }
    }
  }
  return sqrt(d2) - sqrt(d1);
}

/** An anti-aliased line where d is 0, about px pixels wide. */
float inkLine(float d, float px) {
  float w = fwidth(d) * px;
  return 1.0 - smoothstep(0.0, max(w, 1e-5), abs(d));
}

/** Ink coverage of the fine detail at this point of the blade, 0 to 1. */
float leafDetail(vec3 leaf) {
  float show = smoothstep(2.4, 4.2, uZoom);
  if (show <= 0.0 || leaf.z < 0.5) return 0.0;
  float y = leaf.y;
  float s = abs(y);
  float n = leaf.z;
  float k = (n + 1.0) / 0.82;
  float t = (leaf.x - 0.06 - 0.195 * s) * k;
  float lamina = (1.0 - smoothstep(0.9, 0.97, s)) * smoothstep(0.05, 0.1, s);
  float between = step(0.5, t) * step(t, n + 0.5);
  // Tertiaries: rungs across each field, from one side vein to the next.
  float rung = inkLine(fract(s * 6.0 + 0.5 * floor(t)) - 0.5, 1.1);
  float rungs = rung * (1.0 - inkLine(fract(t + 0.5) - 0.5, 6.0)) * between;
  // Areoles: the finest net, smaller than a field, finer toward the
  // midrib and opening out toward the margin, its walls of uneven weight.
  vec2 at = vec2(leaf.x * 34.0, y * 7.0) * mix(1.35, 0.8, s);
  float weight = 0.65 + 0.5 * (0.5 + 0.5 * wobble(at * 0.5).x);
  float net = inkLine(areoles(at), weight);
  // Marginal hairs: one in five missing, each its own length, curling
  // toward the tip as it leaves the edge.
  float q = leaf.x * 90.0;
  float id = floor(q);
  float h = hash1(id + 17.0 * floor(y + 2.0));
  float len = 0.05 + 0.07 * hash1(id + 3.1);
  float inward = (1.0 - s) / len;
  float curl = (h - 0.35) * 0.7 * inward * inward;
  float fringe = smoothstep(1.0 - len, 1.0 - len * 0.7, s) *
    (1.0 - smoothstep(0.985, 1.0, s)) * step(0.2, h);
  float hairs = inkLine(fract(q - curl) - 0.5, 0.6 + 0.5 * h) * fringe;
  float ink = max(max(0.4 * rungs, 0.32 * net) * lamina, 0.6 * hairs);
  return ink * show;
}
`;

const BLADE_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uLeaf;
uniform vec3 uDried;
uniform vec3 uBloom;
uniform float uLeafAlpha;
uniform float uOpacity;
varying float vTone;
varying float vFacing;
${RELIEF_FRAGMENT}
${DETAIL}
void main() {
  vec3 color = vTone < 0.5 ? uLeaf : vTone < 1.5 ? uDried : uBloom;
  float alpha = uLeafAlpha * (0.55 + 0.45 * vFacing) * (vTone > 1.5 ? 1.5 : 1.0);
  float lit = raking();
  float shade = max(-lit, 0.0);
  float light = max(lit, 0.0);
  color = mix(color * (1.0 - 0.5 * shade), vec3(1.0), 0.35 * light);
  alpha *= 1.0 + 1.1 * shade + 0.5 * light;
  float ink = leafDetail(vLeaf);
  color = mix(color, uInk, ink);
  alpha = mix(alpha, 0.9, ink);
  gl_FragColor = vec4(color, min(alpha, 1.0) * uOpacity);
  #include <colorspace_fragment>
}
`;

const TUBE_VERTEX = /* glsl */ `
${GROW}
varying float vFacing;
void main() {
  vTone = toneOf();
  vFacing = abs(normalize(normalMatrix * normal).z);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(grown(position), 1.0);
}
`;

/**
 * The stem: an inked line at x1. Under the lens it opens into a pressed
 * stem, a green-brown body inside its ink outline with the fibres running
 * down it, so a close look finds a stem and not a black bar.
 */
const TUBE_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uLeaf;
uniform vec3 uDried;
uniform float uOpacity;
uniform float uZoom;
varying float vTone;
varying float vFacing;
void main() {
  float show = smoothstep(2.0, 3.6, uZoom);
  vec3 color = uInk;
  if (show > 0.0) {
    float across = sqrt(max(1.0 - vFacing * vFacing, 0.0));
    vec3 body = mix(mix(uLeaf, uDried, 0.35), uInk, 0.38);
    float edge = smoothstep(0.62, 0.86, across);
    float d = fract(across * 4.0) - 0.5;
    float fibre = 1.0 - smoothstep(0.0, max(fwidth(d) * 0.9, 1e-5), abs(d));
    vec3 open = mix(mix(body, uInk, 0.45 * fibre * (1.0 - edge)), uInk, edge);
    color = mix(uInk, open, show);
  }
  gl_FragColor = vec4(color, uOpacity);
  #include <colorspace_fragment>
}
`;

export type SpecimenUniforms = LampUniforms & {
  uGrow: { value: number };
  uBend: { value: Vector2 };
  uFlutter: { value: number };
  uHeight: { value: number };
  uOpacity: { value: number };
  uInk: { value: Color };
  uAccent: { value: Color };
  uLeaf: { value: Color };
  uDried: { value: Color };
  uBloom: { value: Color };
  uLeafAlpha: { value: number };
  /** The hand lens's magnification: fine detail fades in past x3. */
  uZoom: { value: number };
};

export function createUniforms(): SpecimenUniforms {
  return {
    ...createLampUniforms(),
    uGrow: { value: 0 },
    uBend: { value: new Vector2() },
    uFlutter: { value: 0 },
    uHeight: { value: 1 },
    uOpacity: { value: 1 },
    uInk: { value: new Color() },
    uAccent: { value: new Color() },
    uLeaf: { value: new Color() },
    uDried: { value: new Color() },
    uBloom: { value: new Color() },
    uLeafAlpha: { value: 0.32 },
    uZoom: { value: 1 },
  };
}

export type SpecimenMaterials = {
  lines: ShaderMaterial;
  blades: ShaderMaterial;
  tubes: ShaderMaterial;
  dispose: () => void;
};

export function createMaterials(uniforms: SpecimenUniforms): SpecimenMaterials {
  const lines = new ShaderMaterial({
    uniforms,
    vertexShader: LINE_VERTEX,
    fragmentShader: LINE_FRAGMENT,
    transparent: true,
    depthWrite: false,
  });
  const blades = new ShaderMaterial({
    uniforms,
    vertexShader: BLADE_VERTEX,
    fragmentShader: BLADE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  const tubes = new ShaderMaterial({
    uniforms,
    vertexShader: TUBE_VERTEX,
    fragmentShader: TUBE_FRAGMENT,
    transparent: true,
  });
  return {
    lines,
    blades,
    tubes,
    dispose() {
      lines.dispose();
      blades.dispose();
      tubes.dispose();
    },
  };
}

function geometry(
  data: {
    position: Float32Array;
    origin: Float32Array;
    span: Float32Array;
    tone: Float32Array;
  },
  extra?: { normal: Float32Array; index: Uint32Array }
) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(data.position, 3));
  g.setAttribute("aOrigin", new BufferAttribute(data.origin, 3));
  g.setAttribute("aSpan", new BufferAttribute(data.span, 2));
  g.setAttribute("aTone", new BufferAttribute(data.tone, 1));
  if (extra) {
    g.setAttribute("normal", new BufferAttribute(extra.normal, 3));
    g.setIndex(new BufferAttribute(extra.index, 1));
  }
  return g;
}

export type SpecimenObject = { group: Group; dispose: () => void };

/** One specimen's GPU objects, built once from its buffers. */
export function createSpecimenObject(
  buffers: SpecimenBuffers,
  materials: SpecimenMaterials
): SpecimenObject {
  const tubeGeometry = geometry(buffers.tubes, buffers.tubes);
  const lineGeometry = geometry(buffers.lines);
  const bladeGeometry = geometry(buffers.blades, buffers.blades);
  bladeGeometry.setAttribute(
    "aLeaf",
    new BufferAttribute(buffers.blades.leaf, 3)
  );
  const tubes = new Mesh(tubeGeometry, materials.tubes);
  const lines = new LineSegments(lineGeometry, materials.lines);
  const blades = new Mesh(bladeGeometry, materials.blades);
  // Vertices travel in the shader, so the CPU bounds would cull wrongly.
  for (const object of [tubes, lines, blades]) object.frustumCulled = false;
  tubes.renderOrder = 0;
  lines.renderOrder = 1;
  blades.renderOrder = 2;
  const group = new Group();
  group.add(tubes, lines, blades);
  return {
    group,
    dispose() {
      group.removeFromParent();
      tubeGeometry.dispose();
      lineGeometry.dispose();
      bladeGeometry.dispose();
    },
  };
}
