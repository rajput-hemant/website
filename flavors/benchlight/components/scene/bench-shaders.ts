/**
 * The bench's shaders. World units are x-heights; the paper is z = 0 and
 * the sign's face stands above it. Colours are linear; every fragment
 * shader ends with three's colour-space chunk, so the canvas is sRGB.
 */

const VARYINGS = /* glsl */ `
varying vec3 vPos;
varying vec3 vNormal;
`;

/** The bench under everything: steel, the paper on it, and its light. */
const BENCH = /* glsl */ `
uniform sampler2D uPaper;
uniform sampler2D uGlow;
uniform vec4 uSheet;
uniform vec3 uSteel;
uniform vec3 uAmbient;
uniform vec3 uLitA;
uniform vec3 uLitB;
uniform vec4 uLamp;
uniform vec3 uLampColour;
uniform float uShadow;
uniform vec2 uShadowShift;
/** The bend so far: the glass is laid from x = uBend.x to the front uBend.z. */
uniform vec3 uBend;
/** The halo's strength (0 while the sign is cold) and its plane's height. */
uniform float uHalo;
uniform float uHaloZ;
/** 1 by day: the halo is a tinted shade on the paper, not added light. */
uniform float uDay;

/** 1 where the glass is laid, falling to 0 past the burner's front. */
float laid(float x) {
  return 1.0 - smoothstep(uBend.z - 0.12, uBend.z + 0.12, x);
}

float bHash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float bNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = bHash(i);
  float b = bHash(i + vec2(1.0, 0.0));
  float c = bHash(i + vec2(0.0, 1.0));
  float d = bHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec2 sheetUv(vec2 xy) {
  return (xy - uSheet.xy) / (uSheet.zw - uSheet.xy);
}

float onSheet(vec2 uv) {
  vec2 e = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return e.x * e.y;
}

/** The light falling at a point of the bench: room, lamp, the tube's glow. */
vec3 lightAt(vec2 xy) {
  vec2 uv = sheetUv(xy);
  float inside = onSheet(uv);
  vec3 light = uAmbient;
  vec4 sg = texture2D(uGlow, clamp(uv + uShadowShift, 0.0, 1.0));
  float shade = min(1.0, (sg.r + sg.g) * 1.4) * inside;
  light *= 1.0 - uShadow * shade;
  vec4 g = texture2D(uGlow, clamp(uv, 0.0, 1.0)) * inside * laid(xy.x);
  light += uLitA * g.r * 1.6 + uLitB * g.g * 1.6;
  vec2 d = xy - uLamp.xy;
  light += uLampColour * uLamp.w * exp(-dot(d, d) / uLamp.z);
  return light;
}

/**
 * The halo over a lit sign: the glow map seen on a plane just above the
 * glass, as the eye finds it through this point. Drawn here rather than as
 * a pass of its own, so a strike costs no more pixels than the cold bench.
 */
vec3 haloAt(vec3 p) {
  if (uHalo <= 0.0 || p.z > uHaloZ) return vec3(0.0);
  float t = (uHaloZ - p.z) / max(cameraPosition.z - p.z, 1e-3);
  vec2 xy = p.xy + (cameraPosition.xy - p.xy) * t;
  vec2 uv = sheetUv(xy);
  vec4 g = texture2D(uGlow, clamp(uv, 0.0, 1.0)) * onSheet(uv) * laid(xy.x);
  vec3 hue = (uLitA * g.r + uLitB * g.g) / max(g.r + g.g, 0.02);
  return hue * (g.b * 1.6 + (g.r + g.g) * 0.35) * uHalo;
}

/**
 * Adds the halo as light added on screen: in the screen's encoding. By day
 * light added to cream paper only whitens it (a warm white sign went white
 * on cream), so there the glow is the gas's colour, deepened, laid over
 * the paper as a shade: the letters stand in a tinted bloom, as the drawn
 * bench draws them.
 */
vec3 withHalo(vec3 col, vec3 halo) {
  if (uHalo <= 0.0) return col;
  if (uDay > 0.5) {
    float m = max(halo.r, max(halo.g, halo.b));
    if (m <= 1e-4) return col;
    vec3 hue = halo / m;
    return col * mix(vec3(1.0), hue * hue, min(m * 0.9, 0.6));
  }
  vec3 s = min(sRGBTransferOETF(vec4(max(col, 0.0), 1.0)).rgb, 1.0);
  s += sRGBTransferOETF(vec4(halo, 1.0)).rgb;
  return sRGBTransferEOTF(vec4(min(s, 1.0), 1.0)).rgb;
}

/** What the bench is: brushed steel, and the pattern's paper on it. */
vec3 albedoAt(vec2 xy) {
  vec2 uv = sheetUv(xy);
  float inside = onSheet(uv);
  float streak = bNoise(vec2(xy.x * 0.7, xy.y * 46.0));
  float grain = bNoise(xy * 11.0);
  vec3 steel = uSteel * (0.8 + 0.26 * streak + 0.07 * grain);
  // The paper's edge lifts a hair off the steel: a soft line of shadow.
  vec2 edge = min(uv, 1.0 - uv) * (uSheet.zw - uSheet.xy);
  float rim = smoothstep(0.0, 0.06, min(edge.x, edge.y));
  vec3 paper = texture2D(uPaper, clamp(uv, 0.0, 1.0)).rgb;
  paper *= 0.965 + 0.05 * bNoise(xy * 34.0);
  paper *= 0.86 + 0.14 * rim;
  vec2 past = max(-min(uv, 1.0 - uv), 0.0) * (uSheet.zw - uSheet.xy);
  float under = 1.0 - 0.35 * exp(-length(past) * 22.0) * (1.0 - inside);
  return mix(steel * under, paper, inside);
}
`;

export const BENCH_VERTEX = /* glsl */ `
${VARYINGS}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPos = w.xyz;
  vNormal = vec3(0.0, 0.0, 1.0);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const BENCH_FRAGMENT = /* glsl */ `
${VARYINGS}
${BENCH}
void main() {
  vec3 col = albedoAt(vPos.xy) * lightAt(vPos.xy);
  gl_FragColor = vec4(withHalo(col, haloAt(vPos)), 1.0);
  #include <colorspace_fragment>
}
`;

export const TUBE_VERTEX = /* glsl */ `
${VARYINGS}
attribute float aKind;
attribute float aFill;
varying float vKind;
varying float vFill;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPos = w.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vKind = aKind;
  vFill = aFill;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

/**
 * The glass. Thin-walled: what lies behind is seen nearly straight
 * through, bent a little where the wall curves away, and the wall reads
 * darker toward the edges where the eye crosses more glass. Fresnel
 * reflects the room (two battens overhead by day) and the lamp. Inside,
 * the gas: a column brightest on the axis; through a phosphor coat it glows
 * evenly across. Painted runs are satin black; the electrode housings
 * frosted; the leads copper.
 */
export const TUBE_FRAGMENT = /* glsl */ `
${VARYINGS}
${BENCH}
varying float vKind;
varying float vFill;
uniform vec3 uLit0;
uniform vec3 uLit1;
uniform vec3 uCore0;
uniform vec3 uCore1;
uniform vec3 uCold0;
uniform vec3 uCold1;
uniform vec3 uLilac;
uniform vec2 uLevel;
uniform vec2 uHue;
uniform vec2 uCoat;
uniform vec3 uRoom;
uniform vec3 uBatten;
/** The lit gas held down by day, so a tube on cream paper keeps its colour. */
uniform float uGain;
/** The blockout drawn lighter on a small stage, as a draughtsman draws it. */
uniform float uPaint;
/** The room's light caught on the glass's edges at night, so a cold sign reads. */
uniform vec3 uRim;

/**
 * Light compressed by its brightest channel, the hue kept: a lit tube by
 * day reads as coloured glass, not as a white burn-out.
 */
vec3 toned(vec3 c) {
  float m = max(c.r, max(c.g, c.b));
  if (m <= 0.72) return c;
  return c * (0.72 + 0.28 * (1.0 - exp(-(m - 0.72) / 0.28))) / m;
}

vec3 room(vec3 r) {
  float up = smoothstep(-0.1, 0.4, r.z);
  vec3 c = uRoom * (0.35 + 0.65 * up);
  float a = exp(-pow((r.y - 0.34) / 0.035, 2.0));
  float b = exp(-pow((r.y + 0.1) / 0.025, 2.0));
  c += uBatten * (a + 0.5 * b) * up * smoothstep(0.75, 0.3, abs(r.x));
  return c;
}

void main() {
  // Glass not yet bent is not on the bench.
  if (vPos.x > uBend.z) discard;
  vec3 n = normalize(vNormal);
  vec3 v = normalize(cameraPosition - vPos);
  if (dot(n, v) < 0.0) n = -n;
  float ndv = clamp(dot(n, v), 0.0, 1.0);
  float fres = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
  vec3 r = reflect(-v, n);
  vec3 env = room(r);
  vec3 lampAt = vec3(uLamp.xy, 2.4);
  vec3 h = normalize(normalize(lampAt - vPos) + v);
  float spec = pow(max(dot(n, h), 0.0), 160.0) * uLamp.w * 2.2;
  // A window to the far left: a fixed glint along every tube by day.
  vec3 hk = normalize(normalize(vec3(-0.45, 0.55, 0.7)) + v);
  spec += pow(max(dot(n, hk), 0.0), 220.0) * uBatten.x * 0.6;

  float level = mix(uLevel.x, uLevel.y, vFill) * uGain;
  float hue = mix(uHue.x, uHue.y, vFill);
  vec3 lit = mix(uLilac, mix(uLit0, uLit1, vFill), hue);
  // By day the core is the gas's own colour: the energy goes to the halo.
  vec3 core = mix(mix(uCore0, uCore1, vFill), lit, uDay);
  vec3 cold = mix(uCold0, uCold1, vFill);
  float coat = mix(uCoat.x, uCoat.y, vFill);
  vec3 light = lightAt(vPos.xy);
  float edge = pow(1.0 - ndv, 2.0);

  vec3 col;
  if (vKind < 0.5) {
    // Through the glass to the paper, bent a little by the wall.
    vec3 through = normalize(mix(-v, refract(-v, n, 0.67), 0.4));
    float t = -vPos.z / min(through.z, -0.08);
    vec2 hit = vPos.xy + through.xy * t;
    vec3 behind = albedoAt(hit) * lightAt(hit);
    float across = sqrt(max(0.0, 1.0 - ndv * ndv));
    vec3 tint = mix(vec3(1.0), cold, 0.55);
    // Lit by day, the gas outshines the paper seen through it.
    float through0 = 1.0 - 0.95 * min(level * 1.4, 1.0) * uDay;
    col = behind * tint * mix(1.0, 0.5, smoothstep(0.5, 1.0, across)) * through0;
    // Lit by day the gas shows through the coat, not the milky glass.
    float milk = 1.0 - 0.8 * min(level, 1.0) * uDay;
    col = mix(col, cold * (light * 0.92 + uRim * 1.6), coat * 0.88 * milk);
    // A cold tube at night: the room's light along its walls.
    col += (uRim * (0.35 + 2.2 * edge) + cold * uRim * 0.8) * (1.0 - min(level, 1.0));
    float column = 1.0 - smoothstep(0.28, 0.82, across);
    float profile = mix(column, 0.8 + 0.2 * (1.0 - across), coat);
    col += lit * level * (0.28 + 1.7 * profile);
    col += core * level * pow(column, 3.0) * (1.0 - coat) * 1.1;
    col = mix(col, env, fres) + spec + lit * level * fres * 0.4;
    col = mix(col, toned(col), uDay);
    // By day a phosphor tube's wall turns away into a deeper warm edge, so
    // a pale gas still draws its letters on cream paper.
    col *= mix(vec3(1.0), vec3(0.62, 0.46, 0.3), uDay * coat * min(level * 1.6, 1.0) * smoothstep(0.35, 0.95, across));
  } else if (vKind < 1.5) {
    // Blockout: satin black paint on the glass.
    col = vec3(0.018) * light + env * fres * 0.5 + spec * 0.35;
    col += uRim * (0.25 + 1.6 * edge);
    col = mix(albedoAt(vPos.xy) * light, col, uPaint);
  } else if (vKind < 2.5) {
    // The electrode's housing: frosted glass over its shell.
    col = vec3(0.32, 0.33, 0.34) * light * (0.6 + 0.4 * ndv);
    col = mix(col, env, fres * 0.8) + spec * 0.6 + lit * level * 0.05;
    col += uRim * (1.0 + edge);
  } else {
    col = vec3(0.62, 0.36, 0.2) * light * (0.4 + 0.6 * ndv) + spec * 0.5;
  }
  // At the burner's front the glass is soft and glows orange with heat.
  float front = uBend.z - vPos.x;
  float heat = exp(-front * front / 0.012) * step(uBend.z, uBend.y - 0.02);
  col += vec3(1.0, 0.42, 0.1) * heat * 2.2;
  // By day the halo lies on the paper round the glass, not over the gas,
  // where adding it on screen would clip the letters to white.
  gl_FragColor = vec4(withHalo(col, haloAt(vPos) * (1.0 - uDay)), 1.0);
  #include <colorspace_fragment>
}
`;
