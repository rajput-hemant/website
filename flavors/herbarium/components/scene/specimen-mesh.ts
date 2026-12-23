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

const BLADE_FRAGMENT = /* glsl */ `
uniform vec3 uLeaf;
uniform vec3 uDried;
uniform vec3 uBloom;
uniform float uLeafAlpha;
uniform float uOpacity;
varying float vTone;
varying float vFacing;
${RELIEF_FRAGMENT}
void main() {
  vec3 color = vTone < 0.5 ? uLeaf : vTone < 1.5 ? uDried : uBloom;
  float alpha = uLeafAlpha * (0.55 + 0.45 * vFacing) * (vTone > 1.5 ? 1.5 : 1.0);
  float lit = raking();
  float shade = max(-lit, 0.0);
  float light = max(lit, 0.0);
  color = mix(color * (1.0 - 0.5 * shade), vec3(1.0), 0.35 * light);
  alpha *= 1.0 + 1.1 * shade + 0.5 * light;
  gl_FragColor = vec4(color, min(alpha, 1.0) * uOpacity);
  #include <colorspace_fragment>
}
`;

const TUBE_VERTEX = /* glsl */ `
${GROW}
void main() {
  vTone = toneOf();
  gl_Position = projectionMatrix * modelViewMatrix * vec4(grown(position), 1.0);
}
`;

const TUBE_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
uniform float uOpacity;
varying float vTone;
void main() {
  gl_FragColor = vec4(uInk, uOpacity);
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
