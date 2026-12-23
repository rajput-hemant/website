import {
  BED_MAX,
  type BedBuffers,
} from "@/flavors/herbarium/lib/specimen/bed-layout";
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
 * The bed's three draw calls for the whole collection. Each vertex knows
 * its plant (`aPlant`); the plant's place in the row (`uX`), its height
 * (`uH`) and how far it has wilted (`uWilt`) are uniform arrays, so the key
 * wilting a plant, or the bed growing from seed, never touches geometry.
 * A wilting plant curls over from its base, sinks a little and dries to
 * the straw colour. A wilt below 0 is the plant the key determined being
 * lifted out of the bed (to be pressed on its sheet, beside the key): it
 * rises from the soil and fades.
 */

const N = String(BED_MAX);

const BED = /* glsl */ `
uniform float uGrow;
uniform vec2 uBend;
uniform float uX[${N}];
uniform float uH[${N}];
uniform float uWilt[${N}];
attribute vec3 aOrigin;
attribute vec2 aSpan;
attribute float aTone;
attribute float aPlant;
varying float vTone;
varying float vWilt;
varying float vLift;

float swayOf() { return step(7.5, aTone); }
float toneOf() { return aTone - 8.0 * swayOf(); }

vec3 bedPoint(vec3 target) {
  int i = int(aPlant + 0.5);
  float f = clamp((uGrow - aSpan.x) / max(aSpan.y - aSpan.x, 1e-4), 0.0, 1.0);
  f = f * f * (3.0 - 2.0 * f);
  vec3 p = mix(aOrigin, target, f);
  float height = max(uH[i], 0.2);
  float h = clamp(p.y / height, 0.0, 1.4);
  p.xz += uBend * h * h * height;
  float w = max(uWilt[i], 0.0);
  float lift = max(-uWilt[i], 0.0);
  float side = mod(aPlant, 2.0) < 0.5 ? 1.0 : -1.0;
  float a = side * w * 1.35 * h;
  float c = cos(a);
  float s = sin(a);
  p.xy = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  p.y *= 1.0 - 0.3 * w;
  p.y += lift * lift * 0.5 * height;
  p.x += uX[i];
  vWilt = w;
  vLift = lift;
  return p;
}
`;

const VERTEX = /* glsl */ `
${BED}
void main() {
  vTone = toneOf();
  gl_Position = projectionMatrix * modelViewMatrix * vec4(bedPoint(position), 1.0);
}
`;

const BLADE_VERTEX = /* glsl */ `
${BED}
${RELIEF_VERTEX}
void main() {
  vTone = toneOf();
  vLeaf = aLeaf;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(bedPoint(position), 1.0);
}
`;

const LINE_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uAccent;
uniform vec3 uDried;
uniform float uGrow;
varying float vTone;
varying float vWilt;
varying float vLift;
void main() {
  vec3 color = vTone > 1.5 && vTone < 2.5 ? uAccent : uInk;
  float alpha = vTone > 0.5 && vTone < 1.5 ? 0.42 : 1.0;
  if (vTone > 2.5) alpha = 1.0 - smoothstep(0.18, 0.4, uGrow);
  color = mix(color, uDried, 0.6 * vWilt);
  gl_FragColor = vec4(color, alpha * (1.0 - 0.6 * vWilt) * (1.0 - vLift));
  #include <colorspace_fragment>
}
`;

const BLADE_FRAGMENT = /* glsl */ `
uniform vec3 uLeaf;
uniform vec3 uDried;
uniform vec3 uBloom;
uniform float uLeafAlpha;
varying float vTone;
varying float vWilt;
varying float vLift;
${RELIEF_FRAGMENT}
void main() {
  vec3 color = vTone < 0.5 ? uLeaf : vTone < 1.5 ? uDried : uBloom;
  color = mix(color, uDried, vWilt);
  float alpha = uLeafAlpha * (vTone > 1.5 ? 1.5 : 1.0) * (1.0 - 0.55 * vWilt);
  float lit = raking();
  float shade = max(-lit, 0.0);
  float light = max(lit, 0.0);
  color = mix(color * (1.0 - 0.5 * shade), vec3(1.0), 0.35 * light);
  alpha *= 1.0 + 1.1 * shade + 0.5 * light;
  gl_FragColor = vec4(color, min(alpha, 1.0) * (1.0 - vLift));
  #include <colorspace_fragment>
}
`;

const TUBE_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uDried;
varying float vTone;
varying float vWilt;
varying float vLift;
void main() {
  gl_FragColor = vec4(
    mix(uInk, uDried, 0.6 * vWilt),
    (1.0 - 0.6 * vWilt) * (1.0 - vLift)
  );
  #include <colorspace_fragment>
}
`;

export type BedUniforms = LampUniforms & {
  uGrow: { value: number };
  uBend: { value: Vector2 };
  uX: { value: Float32Array };
  uH: { value: Float32Array };
  uWilt: { value: Float32Array };
  uInk: { value: Color };
  uAccent: { value: Color };
  uLeaf: { value: Color };
  uDried: { value: Color };
  uBloom: { value: Color };
  uLeafAlpha: { value: number };
};

export function createBedUniforms(): BedUniforms {
  return {
    ...createLampUniforms(),
    uGrow: { value: 0 },
    uBend: { value: new Vector2() },
    uX: { value: new Float32Array(BED_MAX) },
    uH: { value: new Float32Array(BED_MAX).fill(1) },
    uWilt: { value: new Float32Array(BED_MAX) },
    uInk: { value: new Color() },
    uAccent: { value: new Color() },
    uLeaf: { value: new Color() },
    uDried: { value: new Color() },
    uBloom: { value: new Color() },
    uLeafAlpha: { value: 0.36 },
  };
}

function geometry(
  data: {
    position: Float32Array;
    origin: Float32Array;
    span: Float32Array;
    tone: Float32Array;
    plant: Float32Array;
  },
  extra?: { normal: Float32Array; index: Uint32Array }
) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(data.position, 3));
  g.setAttribute("aOrigin", new BufferAttribute(data.origin, 3));
  g.setAttribute("aSpan", new BufferAttribute(data.span, 2));
  g.setAttribute("aTone", new BufferAttribute(data.tone, 1));
  g.setAttribute("aPlant", new BufferAttribute(data.plant, 1));
  if (extra) {
    g.setAttribute("normal", new BufferAttribute(extra.normal, 3));
    g.setIndex(new BufferAttribute(extra.index, 1));
  }
  return g;
}

export type BedObject = { group: Group; dispose: () => void };

/** The bed's GPU objects and materials, built once per bed board. */
export function createBedObject(
  buffers: BedBuffers,
  uniforms: BedUniforms
): BedObject {
  const lineMaterial = new ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: LINE_FRAGMENT,
    transparent: true,
    depthWrite: false,
  });
  const bladeMaterial = new ShaderMaterial({
    uniforms,
    vertexShader: BLADE_VERTEX,
    fragmentShader: BLADE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  const tubeMaterial = new ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: TUBE_FRAGMENT,
    transparent: true,
  });
  const tubeGeometry = geometry(buffers.tubes, buffers.tubes);
  const lineGeometry = geometry(buffers.lines);
  const bladeGeometry = geometry(buffers.blades, buffers.blades);
  bladeGeometry.setAttribute(
    "aLeaf",
    new BufferAttribute(buffers.blades.leaf, 3)
  );
  const tubes = new Mesh(tubeGeometry, tubeMaterial);
  const lines = new LineSegments(lineGeometry, lineMaterial);
  const blades = new Mesh(bladeGeometry, bladeMaterial);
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
      for (const g of [tubeGeometry, lineGeometry, bladeGeometry]) g.dispose();
      for (const m of [lineMaterial, bladeMaterial, tubeMaterial]) m.dispose();
    },
  };
}
