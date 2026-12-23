import { Color, ShaderMaterial, Vector3, type Texture } from "three";

/**
 * The glass: a single pass that refracts a photograph of the plate behind
 * it. Each fragment bends the view ray through the surface (Snell, by GLSL
 * `refract`) and reads the plate where the bent ray lands, once per colour
 * band, so the colours part at the edges the way a real glass of that
 * Abbe number parts them, only a few times more. Over that: Fresnel reflection of a
 * small studio (floor, sky, one softbox), a key highlight, and the faint
 * tint of thick glass toward the rim. No render targets, no second pass:
 * the plate texture changes only when the plate does.
 *
 * `spectral` (the top tier) splits the light into seven bands instead of
 * three, which smooths the fringes from stepped to continuous.
 */

const vertexShader = /* glsl */ `
attribute vec3 position2;
attribute vec3 normal2;
uniform float uMorph;
varying vec3 vNormal;
varying vec3 vView;
varying vec4 vClip;
varying vec4 vCenter;

void main() {
  vec3 p = mix(position, position2, uMorph);
  vec3 n = normalize(mix(normal, normal2, uMorph));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vView = mv.xyz;
  vNormal = normalize(normalMatrix * n);
  vClip = projectionMatrix * mv;
  vCenter = projectionMatrix * modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  gl_Position = vClip;
}
`;

const fragmentShader = /* glsl */ `
uniform sampler2D uPlate;
/* The glass's indices at the C, d and F lines. */
uniform vec3 uIor;
/* How far colour bands spread past the glass's real dispersion. */
uniform float uSpread;
uniform float uStrength;
/* The magnification across the glass's face. */
uniform float uMag;
uniform vec3 uGround;
uniform vec3 uFloor;
uniform vec3 uSky;
uniform vec3 uKey;
uniform vec3 uTint;
varying vec3 vNormal;
varying vec3 vView;
varying vec4 vClip;
varying vec4 vCenter;

vec3 plate(vec2 uv) {
  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return mix(uGround, texture2D(uPlate, uv).rgb, inside.x * inside.y);
}

vec2 bend(vec3 v, vec3 n, float ior) {
  vec3 r = refract(v, n, 1.0 / ior);
  return r.xy - v.xy;
}

vec3 studio(vec3 d) {
  vec3 c = mix(uFloor, uSky, smoothstep(-0.55, 0.5, d.y));
  float box = smoothstep(0.3, 0.6, d.y) * smoothstep(0.95, 0.35, abs(d.x + 0.15));
  c = mix(c, uKey, box * 0.9);
  float strip = smoothstep(0.62, 0.86, d.x) * smoothstep(0.7, 0.15, abs(d.y));
  return mix(c, uKey, strip * 0.75);
}

void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vView);
  float facing = clamp(dot(n, -v), 0.0, 1.0);
  float nd = uIor.y;
  /* A reading glass: across its face it magnifies the plate evenly about
     its centre (by uMag, the drawn poster's own scale), so letters stay
     letters. Only toward the rim, where the surface turns away, does the
     light bend hard and part into colour. */
  float face = smoothstep(0.3, 0.78, facing);
  float edge = 1.0 - face;
  vec2 centre = vCenter.xy / vCenter.w * 0.5 + 0.5;
  vec2 uv = vClip.xy / vClip.w * 0.5 + 0.5;
  uv = centre + (uv - centre) / mix(1.0, uMag, face);
  float strength = uStrength * edge * edge;
  float spread = uSpread * edge;

#ifdef SPECTRAL
  vec3 color = vec3(0.0);
  vec3 total = vec3(0.0);
  for (int i = 0; i < 7; i++) {
    float t = float(i) / 6.0;
    float ior = nd + (mix(uIor.z, uIor.x, t) - nd) * spread;
    vec3 w = vec3(
      smoothstep(0.3, 0.9, t),
      1.0 - abs(t - 0.5) * 1.8,
      1.0 - smoothstep(0.1, 0.7, t)
    );
    w = max(w, vec3(0.0));
    color += plate(uv + bend(v, n, ior) * strength) * w;
    total += w;
  }
  color /= max(total, vec3(1e-3));
#else
  vec3 color = vec3(
    plate(uv + bend(v, n, nd + (uIor.x - nd) * spread) * strength).r,
    plate(uv + bend(v, n, nd) * strength).g,
    plate(uv + bend(v, n, nd + (uIor.z - nd) * spread) * strength).b
  );
#endif

  float rim = 1.0 - facing;
  color *= mix(vec3(1.0), uTint, rim * 0.7);
  /* The edge of thick glass goes dark where light leaves it sideways. */
  color *= 1.0 - smoothstep(0.72, 0.98, rim) * 0.28;

  vec3 rd = reflect(v, n);
  float f0 = pow((nd - 1.0) / (nd + 1.0), 2.0);
  float fresnel = f0 + (1.0 - f0) * pow(rim, 4.0);
  color = mix(color, studio(rd), clamp(fresnel, 0.0, 1.0));

  float key = pow(max(dot(rd, normalize(vec3(-0.35, 0.72, 0.6))), 0.0), 80.0);
  color += uKey * key * 0.85;

  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

export type GlassUniforms = {
  uPlate: { value: Texture | null };
  uMorph: { value: number };
  uIor: { value: Vector3 };
  uSpread: { value: number };
  uStrength: { value: number };
  uMag: { value: number };
  uGround: { value: Color };
  uFloor: { value: Color };
  uSky: { value: Color };
  uKey: { value: Color };
  uTint: { value: Color };
};

/** How much the glass magnifies across its face; the drawn loupe scales its copy the same. */
export const GLASS_MAG = 1.24;

export function createGlassMaterial(spectral: boolean) {
  const uniforms: GlassUniforms = {
    uPlate: { value: null },
    uMorph: { value: 0 },
    uIor: { value: new Vector3(1.615, 1.62, 1.632) },
    uSpread: { value: 4 },
    uStrength: { value: 0.32 },
    uMag: { value: GLASS_MAG },
    uGround: { value: new Color() },
    uFloor: { value: new Color() },
    uSky: { value: new Color() },
    uKey: { value: new Color() },
    uTint: { value: new Color() },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    defines: spectral ? { SPECTRAL: "" } : {},
  });
  return { material, uniforms };
}

/** Sets the band count after a tier change; the shader recompiles once. */
export function setSpectral(material: ShaderMaterial, spectral: boolean) {
  const has = "SPECTRAL" in material.defines;
  if (has === spectral) return;
  if (spectral) material.defines.SPECTRAL = "";
  else delete material.defines.SPECTRAL;
  material.needsUpdate = true;
}

const shadowVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const shadowFragment = /* glsl */ `
uniform vec3 uShadow;
uniform vec3 uCaustic;
uniform float uOpacity;
uniform float uGlow;
/* The glass's index at the d line: denser glass gathers the light tighter. */
uniform float uFocus;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * vec2(2.0, 2.6);
  float d = length(p);
  float shade = (1.0 - smoothstep(0.15, 1.0, d)) * uOpacity;
  /* The caustic: the light the glass gathers, a bright core inside its
     shadow with a red rim outside a violet one, as a real lens throws it.
     Its size follows the glass: f is about 1 / (n - 1). */
  float r = 0.07 / max(uFocus - 1.0, 0.2);
  vec2 c = p - vec2(0.45, -0.12);
  float core = exp(-dot(c, c) / (r * r * 0.18));
  float ring = length(c);
  float red = exp(-pow((ring - r * 0.95) / (r * 0.16), 2.0));
  float violet = exp(-pow((ring - r * 0.78) / (r * 0.14), 2.0));
  vec3 light = uCaustic * core + vec3(1.0, 0.35, 0.25) * red * 0.5
    + vec3(0.45, 0.35, 1.0) * violet * 0.5;
  float glow = clamp((core + (red + violet) * 0.35) * uGlow, 0.0, 1.0);
  vec3 color = mix(uShadow, light / max(core + (red + violet) * 0.5, 1e-3), glow);
  gl_FragColor = vec4(color, max(shade * (1.0 - glow), glow * 0.75));
  #include <colorspace_fragment>
}
`;

/**
 * What the glass lays on the plate, below and to the right of it: a soft
 * shadow, and inside it the caustic, the light it brings to a focus.
 */
export function createShadowMaterial() {
  const uniforms = {
    uShadow: { value: new Color() },
    uCaustic: { value: new Color() },
    uOpacity: { value: 0.12 },
    uGlow: { value: 0.5 },
    uFocus: { value: 1.62 },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: shadowVertex,
    fragmentShader: shadowFragment,
    transparent: true,
    depthWrite: false,
  });
  return { material, uniforms };
}
