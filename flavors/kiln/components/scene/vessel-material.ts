import type { VesselParams } from "@/flavors/kiln/lib/vessel/form";
import { clays, glazes } from "@/flavors/kiln/lib/vessel/glaze";
import { Color, DoubleSide, FrontSide, ShaderMaterial, Vector3 } from "three";

/**
 * The thrown pot's shader. The throw is one uniform: each vertex carries
 * where it sits on the lump and on the finished pot, and `uThrow` rises
 * from the foot to the rim, the inside opening last. The glaze is computed
 * per fragment from the same params the plate reads: the dipped edge (its
 * waves and drips), a maker's stamp on the back, thickness from the section (thin over edges, pooled in
 * recesses and on the floor, rolled just above the edge), speckle, crawl,
 * crackle and gloss. Light is a soft studio: a window key, a warm floor
 * bounce, a cool sky, and the window reflected in glossy glaze. Colours are
 * linear inside; the last two chunks tone map and convert to the output
 * colour space, so the live pot matches its sRGB plate.
 */

const vertexShader = /* glsl */ `
attribute vec4 aTarget;
attribute vec4 aLump;
attribute vec4 aGlaze;
attribute float aPhi;

uniform float uThrow;
uniform float uHeight;
uniform float uWobble;
uniform float uTime;

varying vec3 vObj;
varying vec3 vNormal;
varying vec3 vView;
varying vec4 vGlaze;
varying float vPhi;
varying float vRise;
varying float vDepth;

float smoother(float t) {
  t = clamp(t, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  float h = clamp(aTarget.y / uHeight, 0.0, 1.0);
  float lag = h * 0.55 + aGlaze.w * 0.12;
  float k = smoother((uThrow - lag * 0.6) / 0.6);
  float r = mix(aLump.x, aTarget.x, k);
  float y = mix(aLump.y, aTarget.y, k);
  // Off centre while it is still a lump; true once thrown.
  r *= 1.0 + uWobble * (1.0 - k) * 0.035 * sin(aPhi + uTime * 2.1);
  vec2 n = normalize(mix(aLump.zw, aTarget.zw, k));
  float s = sin(aPhi);
  float c = cos(aPhi);
  vec3 thrown = vec3(r * s, y, r * c);
  vec3 facing = vec3(n.x * s, n.y, n.x * c);
  vec4 world = modelMatrix * vec4(thrown, 1.0);
  vObj = thrown;
  vNormal = normalize(mat3(modelMatrix) * facing);
  vView = cameraPosition - world.xyz;
  vGlaze = aGlaze;
  vPhi = aPhi;
  vRise = k;
  vDepth = world.z;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const fragmentShader = /* glsl */ `
uniform vec3 uPool;
uniform vec3 uBase;
uniform vec3 uThin;
uniform vec3 uClay;
uniform vec3 uWet;
uniform vec3 uIron;
uniform vec3 uKey;
uniform vec3 uSky;
uniform vec3 uFloor;
uniform vec3 uKeyDir;
uniform float uGloss;
uniform float uSpeckle;
uniform float uCrawl;
uniform float uCrackle;
uniform float uDip;
uniform vec3 uWaves[3];
uniform vec3 uDrips[4];
uniform float uFire;
// 1 while the kiln fires the glaze; 0 while a pot is reclaimed, so it never glows backwards.
uniform float uGlow;
uniform float uRingPitch;
uniform float uRingDepth;
uniform float uHeight;
// The mouth's inside radius and the floor's height, mm: how much of the room
// reaches down into the pot, and where the glaze pools.
uniform float uMouth;
uniform float uFloorY;
uniform float uSeed;
// The section cut: a vertical plane at this depth (world units) toward the
// camera; everything nearer is cut away. Far in front when the pot is whole.
uniform float uCut;
// How fast the wheel turns, 0 to 1: wet throwing lines and a smeared
// window reflection follow it.
uniform float uSpin;
// How far the view looks down into the pot, 0 level to 1 at "Look inside":
// the eye over the rim lets the room's light follow it in, so the inside
// it came to see (the spiral, the pooled floor) reads.
uniform float uLook;

varying vec3 vObj;
varying vec3 vNormal;
varying vec3 vView;
varying vec4 vGlaze;
varying float vPhi;
varying float vRise;
varying float vDepth;

const float PI = 3.141592653589793;
// Where the maker's stamp sits round the pot: on the back, out of the
// plate's view, so the drawn poster and the resting pot still agree.
const float STAMP_PHI = 2.15;
const float MM_PER_WORLD = 100.0;

float hash3(vec3 p) {
  p = fract(p * 0.1031 + uSeed);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x),
        mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x),
        mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

float fbm(vec3 p) {
  float v = 0.5 * noise(p);
  v += 0.25 * noise(p * 2.03 + 7.1);
#ifdef HQ
  v += 0.125 * noise(p * 4.01 + 3.7);
  return v / 0.875;
#else
  return v / 0.75;
#endif
}

#ifdef HQ
// Distance to the nearest crackle line: the gap between the two nearest cells.
float crackle(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  float d1 = 8.0;
  float d2 = 8.0;
  for (int z = -1; z <= 1; z++)
  for (int y = -1; y <= 1; y++)
  for (int x = -1; x <= 1; x++) {
    vec3 g = vec3(float(x), float(y), float(z));
    vec3 o = vec3(hash3(i + g), hash3(i + g + 17.0), hash3(i + g + 41.0));
    float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
  }
  return d2 - d1;
}
#endif

float edgeAt(float phi) {
  float y = uDip;
  for (int i = 0; i < 3; i++) {
    y += uWaves[i].x * sin(uWaves[i].y * phi + uWaves[i].z);
  }
  for (int i = 0; i < 4; i++) {
    float d = atan(sin(phi - uDrips[i].x), cos(phi - uDrips[i].x)) / uDrips[i].z;
    y -= uDrips[i].y * exp(-d * d);
  }
  return y;
}

vec3 tone(float t) {
  return t < 0.5 ? mix(uThin, uBase, t * 2.0) : mix(uBase, uPool, (t - 0.5) * 2.0);
}

void main() {
  if (vDepth > uCut) discard;
  float inner = vGlaze.w;
  float y = vObj.y;
  float edge = edgeAt(vPhi);
  float above = y - edge;

  // Glazed: all the inside, and the outside down to the dipped edge.
  float glazed = max(inner, smoothstep(-0.6, 0.6, above));

  float crawl = 0.0;
  if (uCrawl > 0.0) {
    float c = fbm(vObj * 0.07 + 11.0);
    // Islands, as the plate draws them: a few bare patches, not a stain.
    float t = 1.0 - uCrawl * 0.3;
    crawl = smoothstep(t, t + 0.035, c) * (1.0 - inner * 0.6);
    glazed *= 1.0 - crawl;
  }

  float thick = vGlaze.y;
  thick += (1.0 - inner) * 0.38 * exp(-max(above, 0.0) / 4.5);
  // A little unevenness from the dip; more read as mottling the plate lacks.
  thick += (fbm(vObj * 0.045) - 0.5) * 0.2;
  thick = clamp(thick, 0.0, 1.0);
  vec3 glaze = tone(thick);

  float spot = noise(vObj * 0.55 + 3.0);
  // Sparse iron dots; a wider band reads as a dusting of dashes.
  float speck = smoothstep(0.895 - uSpeckle * 0.07, 0.925 - uSpeckle * 0.07, spot);
  glaze = mix(glaze, uIron, speck * mix(0.75, 0.45, thick));

#ifdef HQ
  if (uCrackle > 0.0) {
    // Hairlines, as crazing is: fine and stained, not a paving of cells.
    float line = 1.0 - smoothstep(0.01, 0.045, crackle(vObj / uCrackle));
    glaze = mix(glaze, uPool * 0.7, line * 0.45);
  }
#endif

  // Throwing lines: outside, rings; inside, where the fingers pulled the
  // wall up as the wheel turned, one rising spiral.
  float lines = y / uRingPitch * 2.0 * PI + vPhi * inner;
  float ring = sin(lines + fbm(vObj * 0.03) * 2.0);
  vec3 clay = uClay * (1.0 - 0.06 * uRingDepth * ring);
  clay = mix(clay, uIron, smoothstep(0.9, 0.94, spot) * 0.6);

  vec3 fired = mix(clay, glaze, glazed);

  // The maker's stamp, pressed into the wall low on the back: a ring with
  // a bar through it. Glaze pools in the impression and bare clay darkens,
  // so it reads on any finish, and a turn of the pot carries it round.
  // Only the fragments facing the stamp's side do any of the work.
  if (cos(vPhi - STAMP_PHI) > 0.7 && inner < 0.5) {
    float stampR = clamp(uHeight * 0.085, 7.0, 13.0);
    float around = sin(vPhi - STAMP_PHI) * length(vObj.xz);
    vec2 sd = vec2(around, y - max(uHeight * 0.3, stampR + 8.0)) / stampR;
    float sr = length(sd);
    if (sr < 1.0) {
      float seal = (1.0 - smoothstep(0.08, 0.16, abs(sr - 0.82)))
        + (1.0 - smoothstep(0.1, 0.18, abs(sd.y))) * step(abs(sd.x), 0.55);
      seal = clamp(seal, 0.0, 1.0);
      fired = mix(fired, mix(clay * 0.62, uPool * 0.75, glazed), seal * 0.9);
    }
  }
  vec3 wet = uWet * (1.0 - 0.1 * ring);
  float fire = smoothstep(0.35, 0.95, uFire);
  vec3 albedo = mix(wet, fired, fire);
  float gloss = mix(0.55, mix(0.06, uGloss, glazed), fire);

  // Throwing rings read in the light, strongest on bare wet clay.
  vec3 n = normalize(vNormal);
  float relief = uRingDepth * mix(0.16 + 0.22 * uSpin, mix(0.1, 0.03, glazed), fire);
  // The inside spiral is cut deeper than the outside rings and the glaze
  // only softens it, so it reads when the pot is looked into.
  relief *= 1.0 + 1.6 * inner;
  n = normalize(n + vec3(0.0, cos(lines) * relief, 0.0));
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(vView);
  vec3 l = normalize(uKeyDir);

  float wrap = max(0.0, (dot(n, l) + 0.4) / 1.4);
  vec3 hemi = mix(uFloor, uSky, n.y * 0.5 + 0.5);
  // The inside and the foot sit in their own shade.
  float h = clamp(y / uHeight, 0.0, 1.0);
  float occlusion = mix(1.0, mix(0.45, 0.6, uLook * step(100.0, uCut)) + 0.4 * h, inner);
  occlusion *= mix(0.7, 1.0, smoothstep(0.0, 10.0, y));
  // The well: deep in a closed pot less of the room reaches down, the
  // sooner the narrower the mouth, so the inside falls into the dark below
  // the depth the catalogue's angle shows (about a quarter of the mouth's
  // width; the plate is drawn to that). A cut opens the side to the light.
  float below = max(0.0, uHeight - y) / max(uMouth, 6.0);
  float closed = step(100.0, uCut);
  occlusion *= mix(1.0, mix(1.0, mix(0.42, 0.78, uLook), smoothstep(0.3, 2.2, below)), inner * closed);
  vec3 color = albedo * (uKey * wrap * 0.85 + hemi * 0.5) * occlusion;

  vec3 hv = normalize(l + v);
  float shine = mix(6.0, 140.0, gloss);
  float spec = pow(max(dot(n, hv), 0.0), shine) * mix(0.02, 0.5, gloss);
  float fresnel = 0.04 + 0.96 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
  vec3 r = reflect(-v, n);
  // The studio window, a tall soft rectangle up and to the left.
  // Its edge wavers with the glaze's own unevenness, so it never reads as chrome.
  float waver = (fbm(vObj * 0.03) - 0.5) * 0.12;
  // A spinning pot smears the window round it, along the throwing lines.
  float smear = uSpin * 0.55;
  float window = smoothstep(0.4 + smear, 0.06, abs(r.x + 0.5 + waver)) * smoothstep(-0.2, 0.45, r.y);
  window *= 1.0 - smear * 0.6;
  // Wet slip catches the light in rings while the wheel runs.
  float slick = uSpin * (1.0 - fire) * smoothstep(0.55, 1.0, ring * 0.5 + 0.5);
  // Inside, the window is the room's dark and the wall's own shade: no
  // streak, as the plate's hollow and mouth have none. Looked into, the
  // spiral's ridges catch it, a thread of light up the inside wall.
  color += uKey * (spec + window * gloss * mix(0.07, 0.32, fresnel)) * occlusion * (1.0 - mix(0.85, 0.35, uLook * closed) * inner);
  if (inner > 0.5 && uLook > 0.0) {
    float ridge = smoothstep(0.55, 0.95, sin(lines + fbm(vObj * 0.03) * 2.0));
    float wall = smoothstep(uFloorY + 6.0, uFloorY + 18.0, y);
    // A cut lights the whole inside already: there the thread stays faint.
    color += uKey * ridge * wall * uLook * fire * mix(0.35, 1.0, closed) * mix(0.05, 0.16, gloss) * occlusion;
  }
  color += uKey * slick * 0.18 * occlusion;

  // Glaze pooled on the floor is a small dark mirror: it shows the mouth,
  // the lit room above the pot, where a reflected ray climbs out through
  // the opening, and the inside wall's dark everywhere else.
  if (inner > 0.5 && y < uFloorY + 14.0 && r.y > 0.05) {
    // In the world's frame, where the reflected ray is (turned with the
    // pot, so the object's own xz would not do); the pot is in mm, the
    // world in decimetres.
    vec2 at = (cameraPosition - vView).xz * MM_PER_WORLD;
    float rise = (uHeight - y) / r.y;
    float exitR = length(at + r.xz * rise) / max(uMouth, 1.0);
    float mouth = 1.0 - smoothstep(0.5, 1.0, exitR);
    float pool = smoothstep(uFloorY + 14.0, uFloorY + 3.0, y) * glazed * fire;
    // Only a whole pot's flat floor: on the fillet, and in a cut, one thin
    // arc sent its ray straight up and printed a hard grey dash.
    float level = smoothstep(0.9, 0.99, n.y);
    color += hemi * mouth * pool * level * closed * gloss * mix(0.18, 0.6, fresnel);
  }

  // The pool itself, looked down on: the glaze run thick on the floor in
  // its own pooled colour (the darkest, glassiest of the glaze's three),
  // with a soft sheen across it, so a celadon pools green and a tenmoku
  // pools black rather than every floor reading as the same dark hole.
  if (inner > 0.5 && uLook > 0.0) {
    float floorPool = smoothstep(uFloorY + 10.0, uFloorY + 2.0, y) * glazed * fire;
    float sheen = pow(max(dot(n, hv), 0.0), mix(8.0, 60.0, gloss));
    vec3 pooled = uPool * (uKey * 0.55 + hemi * 0.6) + uKey * sheen * gloss * 0.35;
    color = mix(color, pooled, floorPool * uLook * 0.7);
  }

  // Firing: the pot glows from inside the kiln, then cools to its glaze.
  float glow = uGlow * smoothstep(0.02, 0.2, uFire) * (1.0 - smoothstep(0.2, 0.85, uFire));
  // A kiln's heat, not paint: the glaze still reads through, warmest where it is thick.
  color = mix(color, color * 0.55, glow * 0.5);
  color += vec3(1.0, 0.36, 0.1) * glow * (0.35 + 0.4 * fbm(vObj * 0.04) + 0.25 * thick) * 0.8;

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** Studio light, set from the theme's tokens. */
export type StudioLight = { key: string; sky: string; floor: string };

const linear = (hex: string) => new Color(hex);

/**
 * The shader's quality: tier 2 adds Voronoi crackle and a third octave of
 * noise. A fresh object each time, so a material never shares its defines.
 */
export const definesFor = (quality: 1 | 2): Record<string, string> =>
  quality === 2 ? { HQ: "" } : {};

/**
 * Moves a pot's material to another quality. Three recompiles the program
 * on the next draw; the uniforms (the throw, the firing, the light) carry
 * over untouched.
 */
export function qualityMaterial(material: ShaderMaterial, quality: 1 | 2) {
  material.defines = definesFor(quality);
  material.needsUpdate = true;
}

/** Where a pot's inside is: its mouth's inside radius and its floor, mm. */
export type Hollow = { mouth: number; floor: number };

/** A material for one pot; its uniforms are the only thing a frame writes. */
export function vesselMaterial(
  params: VesselParams,
  quality: 1 | 2,
  hollow: Hollow = { mouth: 40, floor: 8 }
) {
  const glaze = glazes[params.glaze];
  const clay = clays[params.clay];
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    side: FrontSide,
    defines: definesFor(quality),
    uniforms: {
      uThrow: { value: 1 },
      uFire: { value: 1 },
      uGlow: { value: 1 },
      uWobble: { value: 0 },
      uTime: { value: 0 },
      uHeight: { value: params.height },
      uMouth: { value: hollow.mouth },
      uFloorY: { value: hollow.floor },
      uPool: { value: linear(glaze.pool) },
      uBase: { value: linear(glaze.base) },
      uThin: { value: linear(glaze.thin) },
      uClay: { value: linear(clay.fired) },
      uWet: { value: linear(clay.wet) },
      uIron: { value: linear(clay.iron) },
      uKey: { value: new Color("#fff4e6") },
      uSky: { value: new Color("#f2efe9") },
      uFloor: { value: new Color("#cdb79a") },
      uKeyDir: { value: new Vector3(-0.62, 0.62, 0.48) },
      uGloss: { value: glaze.gloss },
      uSpeckle: { value: params.speckle },
      uCrawl: { value: params.crawl },
      uCrackle: { value: params.crackle },
      uDip: { value: params.dip },
      uWaves: { value: params.waves.map(([a, b, c]) => new Vector3(a, b, c)) },
      uDrips: { value: params.drips.map(([a, b, c]) => new Vector3(a, b, c)) },
      uRingPitch: { value: params.rings.pitch },
      uRingDepth: { value: params.rings.depth },
      uSeed: { value: (params.seed % 1000) / 1000 },
      uCut: { value: 1e3 },
      uSpin: { value: 0 },
      uLook: { value: 0 },
    },
  });
  return material;
}

/** Writes the theme's studio light into a pot's uniforms (no allocation). */
export function lightMaterial(material: ShaderMaterial, light: StudioLight) {
  const u = material.uniforms;
  if (u.uKey?.value instanceof Color) u.uKey.value.set(light.key);
  if (u.uSky?.value instanceof Color) u.uSky.value.set(light.sky);
  if (u.uFloor?.value instanceof Color) u.uFloor.value.set(light.floor);
}

const capVertex = /* glsl */ `
varying vec3 vObj;
void main() {
  vObj = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const capFragment = /* glsl */ `
uniform vec3 uClay;
uniform vec3 uKey;
uniform vec3 uSky;
uniform float uHeight;
uniform float uOpacity;
varying vec3 vObj;

float hash2(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}

void main() {
  // The cut face of fired clay: flat to the camera, lit by the window and
  // the room, with a fine grog that catches the light.
  float grog = hash2(floor(vObj.xy * 1.6));
  float h = clamp(vObj.y / uHeight, 0.0, 1.0);
  vec3 color = uClay * (uKey * 0.62 + uSky * 0.36) * (0.94 + 0.06 * h);
  color *= 0.95 + 0.08 * grog;
  gl_FragColor = vec4(color, uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** The face a section cut leaves: the pot's clay body, cut clean. */
export function capMaterial() {
  return new ShaderMaterial({
    vertexShader: capVertex,
    fragmentShader: capFragment,
    side: DoubleSide,
    transparent: true,
    uniforms: {
      uClay: { value: new Color("#b9a58b") },
      uKey: { value: new Color("#fff4e6") },
      uSky: { value: new Color("#f2efe9") },
      uHeight: { value: 200 },
      uOpacity: { value: 1 },
    },
  });
}
