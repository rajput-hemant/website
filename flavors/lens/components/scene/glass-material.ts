import { GLASS_MAG } from "@/flavors/lens/lib/scene/aperture";
import {
  Color,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  type Texture,
} from "three";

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
varying vec3 vLocal;
varying vec3 vRadial;

void main() {
  vec3 p = mix(position, position2, uMorph);
  vec3 n = normalize(mix(normal, normal2, uMorph));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vView = mv.xyz;
  vNormal = normalize(normalMatrix * n);
  vLocal = p;
  vRadial = normalMatrix * vec3(p.xy, 0.0);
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
/* The title's box on the plate (min x, min y, max x, max y, in plate uv),
   padded: inside it the glass only magnifies, evenly. */
uniform vec4 uText;
/* How far past the box, in plate uv, the clear zone fades into the rim. */
uniform vec2 uTextFade;
/* The optic's kind: 0 singlet, 1 doublet, 2 Fresnel, 3 meniscus. */
uniform float uKind;
/* 0 at the glass's home, 1 once a hand has carried it off: the title is
   then matter like the rest, and bends at the rim with it. */
uniform float uCarry;
varying vec3 vNormal;
varying vec3 vView;
varying vec4 vClip;
varying vec4 vCenter;
varying vec3 vLocal;
varying vec3 vRadial;

vec3 plate(vec2 uv) {
  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return mix(uGround, texture2D(uPlate, uv).rgb, inside.x * inside.y);
}

/* Off the clear zone the glass never shows a piece of the title: a bent
   ray that lands on the title's box reads the bare ground instead, so no
   letter is ever split, doubled or dropped at the rim. */
float gOpen;
vec3 lens(vec2 uv) {
  vec2 o = max(uText.xy - uv, uv - uText.zw);
  float on = 1.0 - step(0.0, max(o.x, o.y));
  return mix(plate(uv), uGround, on * gOpen * (1.0 - uCarry));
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
  vec2 centre = vCenter.xy / vCenter.w * 0.5 + 0.5;
  vec2 uv = vClip.xy / vClip.w * 0.5 + 0.5;
  /* The title is never bent: where the evenly magnified view lands on the
     title's box, the glass is all face, no rim, no colour split, so every
     letter is shown whole. The bench sizes the glass so that box always
     sits inside it (aperture.ts). */
  vec2 even = centre + (uv - centre) / uMag;
  vec2 out2 = max(uText.xy - even, even - uText.zw);
  vec2 past = max(out2, vec2(0.0)) / max(uTextFade, vec2(1e-4));
  float clear = (1.0 - smoothstep(0.0, 1.0, length(past))) * (1.0 - uCarry);
  float face = max(smoothstep(0.3, 0.78, facing), clear);
  float edge = 1.0 - face;
  uv = centre + (uv - centre) / mix(1.0, uMag, face);
  float strength = uStrength * edge * edge;
  float spread = uSpread * edge;

  /* Each kind of optic shows itself off the title, never over it. */
  float open = 1.0 - clear;
  gOpen = smoothstep(0.0, 0.35, open);
  float rho = length(vLocal.xy);
  vec3 radial = length(vRadial) > 1e-4 ? normalize(vRadial) : vec3(0.0);
  float outer = 0.0;
  float seam = 0.0;
  float groove = 0.0;
  if (uKind > 0.5 && uKind < 1.5) {
    /* Doublet: a crown core cemented in a flint ring, which parts colour more. */
    outer = smoothstep(0.57, 0.63, rho) * open;
    seam = exp(-pow((rho - 0.6) / 0.014, 2.0)) * open;
    spread *= 1.0 + outer * 1.2;
    strength += uStrength * 0.35 * outer;
  } else if (uKind > 1.5 && uKind < 2.5) {
    /* Fresnel: the lens folded flat into rings, each a slice of the curve. */
    float ring = fract(rho * 7.0);
    float zone = smoothstep(0.12, 0.2, rho) * open;
    n = normalize(n + radial * (ring - 0.5) * 0.9 * zone);
    groove = smoothstep(0.9, 1.0, ring) * zone;
    strength += uStrength * 0.6 * zone;
  } else if (uKind > 2.5) {
    /* Meniscus: the inner face is hollow, so its middle turns light outward. */
    float zone = (1.0 - smoothstep(0.55, 0.75, rho)) * open;
    n = normalize(n - radial * 0.45 * zone);
    strength += uStrength * 0.5 * zone;
  }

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
    color += lens(uv + bend(v, n, ior) * strength) * w;
    total += w;
  }
  color /= max(total, vec3(1e-3));
#else
  vec3 color = vec3(
    lens(uv + bend(v, n, nd + (uIor.x - nd) * spread) * strength).r,
    lens(uv + bend(v, n, nd) * strength).g,
    lens(uv + bend(v, n, nd + (uIor.z - nd) * spread) * strength).b
  );
#endif

  color *= 1.0 - groove * 0.22;
  color = mix(color, color * uTint * 0.9, outer * 0.3);
  color = mix(color, uFloor, seam * 0.35);

  float rim = 1.0 - facing;
  /* Carried, the glass lets a little more through and its rim catches
     the light, so in hand it reads as glass, never a dark slab. */
  color *= mix(vec3(1.0), uTint, rim * 0.7 * (1.0 - 0.4 * uCarry));
  /* The edge of thick glass goes dark where light leaves it sideways
     (held back over the title, so it stays legible). */
  color *= 1.0 - smoothstep(0.72, 0.98, rim) * 0.28 * (1.0 - clear) * (1.0 - 0.5 * uCarry);
  color += uKey * smoothstep(0.7, 0.97, rim) * 0.14 * uCarry;

  vec3 rd = reflect(v, n);
  float f0 = pow((nd - 1.0) / (nd + 1.0), 2.0);
  float fresnel = f0 + (1.0 - f0) * pow(rim, 4.0);
  color = mix(color, studio(rd), clamp(fresnel, 0.0, 1.0));

  float key = pow(max(dot(rd, normalize(vec3(-0.35, 0.72, 0.6))), 0.0), 80.0);
  color += uKey * key * 0.85 * (1.0 - clear * 0.7);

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
  uText: { value: Vector4 };
  uTextFade: { value: Vector2 };
  uKind: { value: number };
  uCarry: { value: number };
};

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
    /* Nothing protected until the plate is photographed. */
    uText: { value: new Vector4(2, 2, -2, -2) },
    uTextFade: { value: new Vector2(0.02, 0.03) },
    uKind: { value: 0 },
    uCarry: { value: 0 },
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
