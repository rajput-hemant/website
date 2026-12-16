import { RECORD } from "@/flavors/runout/lib/release";
import { Color, ShaderMaterial, Vector3, type Texture } from "three";

/**
 * The record's face as one shader: no groove geometry. Bands come from a
 * uniform array (inner, outer, level, phase), the grooves are a filtered
 * line pattern that fades to its average before it can alias, and the
 * sheen is an anisotropic (Kajiya-Kay) highlight along each groove's
 * tangent, so the light reads as one radial streak. The label and the
 * run-out etching are a texture. Output goes through three's colour space
 * chunk, so it lands in sRGB like the SVG poster.
 */
const recordVertex = /* glsl */ `
varying vec2 vP;
varying vec3 vWorld;
varying vec3 vAxisX;
varying vec3 vAxisY;
varying vec3 vNormalW;
uniform float uRadius;

void main() {
  vP = position.xy / uRadius;
  mat3 m = mat3(modelMatrix);
  vAxisX = normalize(m * vec3(1.0, 0.0, 0.0));
  vAxisY = normalize(m * vec3(0.0, 1.0, 0.0));
  vNormalW = normalize(m * vec3(0.0, 0.0, 1.0));
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const recordFragment = /* glsl */ `
#define MAX_BANDS ${RECORD.maxBands}
uniform vec4 uBands[MAX_BANDS];
uniform float uCount;
uniform float uHi;
uniform sampler2D uLabel;
uniform float uSide;
uniform vec3 uLightDir;
uniform vec3 uLight;
uniform vec3 uAccent;
varying vec2 vP;
varying vec3 vWorld;
varying vec3 vAxisX;
varying vec3 vAxisY;
varying vec3 vNormalW;

float srgbToLinear(float c) {
  return c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4);
}

// A line pattern of n lines per unit of x, faded to its mean where a pixel
// spans more than a line, so fine grooves never shimmer.
float grooves(float x, float n) {
  float w = fwidth(x * n);
  float lines = 0.5 + 0.5 * cos(6.2831853 * x * n);
  return mix(lines, 0.5, smoothstep(0.35, 0.9, w));
}

void main() {
  float r = length(vP);
  float theta = atan(vP.y, vP.x);
  vec3 base = vec3(srgbToLinear(11.0 / 255.0));

  // Label and run-out: the texture spans out to the run-out's edge.
  if (r < ${RECORD.runout.toFixed(4)}) {
    vec2 uv = vP / ${RECORD.runout.toFixed(4)} * 0.5 + 0.5;
    uv.x = uv.x * 0.5 + uSide * 0.5;
    vec4 label = texture2D(uLabel, uv);
    vec3 color;
    if (r < ${RECORD.label.toFixed(4)}) {
      color = label.rgb;
    } else {
      float spiral = fract((r - ${RECORD.label.toFixed(4)}) / 0.013 + theta / 6.2831853);
      float line = 1.0 - smoothstep(0.0, max(fwidth(spiral) * 1.5, 0.04), abs(spiral - 0.5) * 2.0 - 0.9);
      color = base + vec3(0.004) * line;
      color = mix(color, label.rgb, label.a);
    }
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }

  // Which band, if any.
  float level = -1.0;
  float phase = 0.0;
  float hi = 0.0;
  for (int i = 0; i < MAX_BANDS; i++) {
    if (float(i) >= uCount) break;
    vec4 b = uBands[i];
    if (r >= b.x && r <= b.y) {
      level = b.z;
      phase = b.w;
      hi = float(i) == uHi ? 1.0 : 0.0;
    }
  }

  vec3 T = normalize(-vP.y * vAxisX + vP.x * vAxisY + vec3(1e-6));
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 H = normalize(uLightDir + V);
  float th = dot(T, H);
  float s = sqrt(max(0.0, 1.0 - th * th));
  float facing = max(dot(vNormalW, uLightDir), 0.0);

  vec3 color = base;
  float spec;
  if (level >= 0.0) {
    // The band's own tone, as the poster draws it.
    float tone = srgbToLinear((18.0 + level * 12.0) / 255.0);
    // A louder cut scatters the light a little wider; the slow swell
    // round the band is kept small so the streak stays one clean line.
    float loud = level * (0.9 + 0.1 * sin(theta * 2.0 + phase));
    float g = grooves(r, 520.0);
    // Coarser rings that the eye reads inside the streak, filtered the
    // same way, so they show at desktop sizes and fade out on a phone.
    float rings = grooves(r + phase * 0.01, 170.0);
    color = vec3(tone) + vec3(0.006) * g * level;
    spec = pow(s, mix(900.0, 320.0, loud)) * (0.4 + 0.6 * loud) * (0.7 + 0.6 * rings);
  } else {
    // Lands, the lead-in and the edge: smooth and glossy, a finer streak.
    color = vec3(srgbToLinear(8.0 / 255.0));
    spec = pow(s, 2400.0) * 1.1;
  }
  color += uLight * spec * facing;
  color = mix(color, uAccent, hi * 0.22);
  // The rim catches a little light all the way round.
  color += vec3(0.1) * smoothstep(0.993, 0.999, r);

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const noTexture = (): Texture | null => null;

/** The record's material and its typed uniforms, kept by reference so a frame writes them in place. */
export function recordMaterial(radius: number) {
  const u = {
    uRadius: { value: radius },
    uBands: { value: new Float32Array(RECORD.maxBands * 4) },
    uCount: { value: 0 },
    uHi: { value: -1 },
    uLabel: { value: noTexture() },
    uSide: { value: 0 },
    uLightDir: { value: new Vector3(0, 1, 0) },
    uLight: { value: new Color(1, 0.97, 0.92) },
    uAccent: { value: new Color(0.004, 0.14, 0.1) },
  };
  const material = new ShaderMaterial({
    vertexShader: recordVertex,
    fragmentShader: recordFragment,
    uniforms: u,
  });
  return { material, u };
}

const sleeveVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/** The sleeve's front: two pressed sleeves crossfaded while one replaces the other. */
const sleeveFragment = /* glsl */ `
uniform sampler2D uFrom;
uniform sampler2D uTo;
uniform float uMix;
varying vec2 vUv;
void main() {
  vec4 a = texture2D(uFrom, vUv);
  vec4 b = texture2D(uTo, vUv);
  gl_FragColor = vec4(mix(a.rgb, b.rgb, uMix), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function sleeveMaterial() {
  const u = {
    uFrom: { value: noTexture() },
    uTo: { value: noTexture() },
    uMix: { value: 1 },
  };
  const material = new ShaderMaterial({
    vertexShader: sleeveVertex,
    fragmentShader: sleeveFragment,
    uniforms: u,
  });
  return { material, u };
}
