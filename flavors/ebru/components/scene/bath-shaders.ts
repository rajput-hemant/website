import { MARBLE_GLSL, MAX_INKS } from "@/flavors/ebru/lib/marbling/glsl";

/**
 * The live bath's passes. Every pass draws one full-screen triangle; the
 * simulation passes write data into render targets with no colour space,
 * so the closing `colorspace_fragment` leaves them as they are, and the
 * last pass, onto the canvas, encodes for the screen.
 */
export const FULLSCREEN = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** The sheet's exact pattern (or a clean bath) into the dye. */
export const PATTERN = /* glsl */ `
precision highp float;
precision highp int;
${MARBLE_GLSL}
uniform vec4 uCrop;
uniform vec2 uPx;
uniform float uClean;
varying vec2 vUv;
void main() {
  vec2 p = vec2(mix(uCrop.x, uCrop.z, vUv.x), mix(uCrop.w, uCrop.y, vUv.y));
  vec3 c = uClean > 0.5 ? uPaper : sheetColour(p, uPx);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}
`;

/**
 * Force from the stylus (or the comb's tines) into the velocity: along the
 * stroke, falling off with the distance to the stroke's segment; or, for a
 * drop, outward from its centre. Distances in the bath's own units (the
 * stage's height is 1), so a stroke is round at any aspect.
 */
export const SPLAT = /* glsl */ `
uniform sampler2D uVelocity;
uniform vec2 uFrom;
uniform vec2 uTo;
uniform vec2 uForce;
uniform float uRadius;
uniform float uTines;
uniform float uGap;
uniform float uRadial;
uniform float uAspect;
varying vec2 vUv;

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0);
  vec2 d = p - (a + ab * t);
  return dot(d, d);
}

void main() {
  vec2 s = vec2(uAspect, 1.0);
  vec2 p = vUv * s;
  vec2 a = uFrom * s;
  vec2 b = uTo * s;
  vec4 v = texture2D(uVelocity, vUv);
  if (uRadial > 0.0) {
    vec2 d = p - a;
    float r2 = dot(d, d);
    float k = exp(-r2 / (uRadius * uRadius));
    v.xy += normalize(d + 1e-6) * uRadial * k;
  } else {
    vec2 dir = b - a;
    float len = length(dir);
    vec2 side = len > 1e-6 ? vec2(-dir.y, dir.x) / len : vec2(0.0, 1.0);
    float k = 0.0;
    for (int i = 0; i < 9; i++) {
      if (float(i) >= uTines) break;
      vec2 o = side * (float(i) - (uTines - 1.0) * 0.5) * uGap;
      k += exp(-segment(p, a + o, b + o) / (uRadius * uRadius));
    }
    v.xy += uForce * min(k, 1.0);
  }
  gl_FragColor = v;
  #include <colorspace_fragment>
}
`;

/** Semi-Lagrangian advection; the velocity is in bath units a second. */
export const ADVECT = /* glsl */ `
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform float uDt;
uniform float uAspect;
uniform float uKeep;
varying vec2 vUv;
void main() {
  vec2 v = texture2D(uVelocity, vUv).xy;
  vec2 from = vUv - v * uDt / vec2(uAspect, 1.0);
  gl_FragColor = texture2D(uSource, from) * vec4(uKeep, uKeep, uKeep, 1.0);
  #include <colorspace_fragment>
}
`;

/**
 * The dye carried by the flow. A bilinear look-up at every step blurs the
 * ink a little each frame, and a worked bath soon loses its hairlines, so
 * the dye is read through a Catmull-Rom cubic (five bilinear taps, its
 * corners left out) and the result is held within the four texels round
 * the point it came from, so the cubic's sharpening never rings past the
 * inks that were there. At rest (no flow) it reads each texel exactly.
 *
 * Size keeps its colours apart: inks float side by side and never mix.
 * A texel the flow carried a good way is a blend of its neighbours, and a
 * heavy pass of the comb blends blends until the middle of the bath goes
 * to mud. So a moving texel is read as a blend of the ink nearest it and
 * the one of the sheet's other inks (its paper among them) it most nearly
 * lies between with it, and is drawn a little toward the nearer of the two (HOLD of the way each step, by how
 * far it moved: nothing under a third of a texel, all of it from one texel
 * up). A blend is unmixed into its own two inks, never pulled toward some
 * third colour that happens to sit near the average.
 * Only the stirred size is held: the slow drift after a stroke, and dye at
 * rest, keep their finest veins as they were.
 */
export const ADVECT_DYE = /* glsl */ `
const float HOLD = 0.1;
uniform vec3 uInks[${MAX_INKS}];
uniform vec3 uPaper;
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uDt;
uniform float uAspect;
varying vec2 vUv;
vec4 cubic(vec2 uv) {
  vec2 pos = uv / uTexel;
  vec2 c = floor(pos - 0.5) + 0.5;
  vec2 f = pos - c;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2;
  vec2 t0 = (c - 1.0) * uTexel;
  vec2 t3 = (c + 2.0) * uTexel;
  vec2 t12 = (c + w2 / w12) * uTexel;
  float a = w12.x * w0.y;
  float b = w0.x * w12.y;
  float m = w12.x * w12.y;
  float d = w3.x * w12.y;
  float e = w12.x * w3.y;
  vec4 s = texture2D(uSource, vec2(t12.x, t0.y)) * a
    + texture2D(uSource, vec2(t0.x, t12.y)) * b
    + texture2D(uSource, t12) * m
    + texture2D(uSource, vec2(t3.x, t12.y)) * d
    + texture2D(uSource, vec2(t12.x, t3.y)) * e;
  return s / (a + b + m + d + e);
}
void main() {
  vec2 v = texture2D(uVelocity, vUv).xy;
  vec2 from = vUv - v * uDt / vec2(uAspect, 1.0);
  vec2 base = (floor(from / uTexel - 0.5) + 0.5) * uTexel;
  vec4 p = texture2D(uSource, base);
  vec4 q = texture2D(uSource, base + vec2(uTexel.x, 0.0));
  vec4 r = texture2D(uSource, base + vec2(0.0, uTexel.y));
  vec4 t = texture2D(uSource, base + uTexel);
  vec4 lo = min(min(p, q), min(r, t));
  vec4 hi = max(max(p, q), max(r, t));
  vec4 c = clamp(cubic(from), lo, hi);
  float moved = length((vUv - from) / uTexel);
  float hold = HOLD * smoothstep(0.3, 1.0, moved);
  if (hold > 0.0) {
    // The ink nearest the texel, then the one it is most nearly a blend
    // of with it, and how far along between them it lies.
    vec3 pal[${MAX_INKS + 1}];
    for (int i = 0; i < ${MAX_INKS}; i++) pal[i] = uInks[i];
    pal[${MAX_INKS}] = uPaper;
    int ni = 0;
    float dn = 1e9;
    for (int i = 0; i < ${MAX_INKS + 1}; i++) {
      float e = dot(c.rgb - pal[i], c.rgb - pal[i]);
      if (e < dn) { dn = e; ni = i; }
    }
    vec3 a = pal[0];
    for (int i = 1; i < ${MAX_INKS + 1}; i++) if (i == ni) a = pal[i];
    float best = dn;
    vec3 shift = vec3(0.0);
    for (int j = 0; j < ${MAX_INKS + 1}; j++) {
      vec3 d = pal[j] - a;
      float len2 = dot(d, d);
      if (j == ni || len2 < 1e-6) continue;
      float along = clamp(dot(c.rgb - a, d) / len2, 0.0, 1.0);
      vec3 on = a + d * along;
      float e = dot(c.rgb - on, c.rgb - on);
      if (e < best) {
        best = e;
        shift = d * (step(0.5, along) - along);
      }
    }
    c.rgb += shift * hold;
  }
  gl_FragColor = c;
  #include <colorspace_fragment>
}
`;

export const DIVERGENCE = /* glsl */ `
uniform sampler2D uVelocity;
uniform vec2 uTexel;
uniform float uDx;
varying vec2 vUv;
void main() {
  float l = texture2D(uVelocity, vUv - vec2(uTexel.x, 0.0)).x;
  float r = texture2D(uVelocity, vUv + vec2(uTexel.x, 0.0)).x;
  float b = texture2D(uVelocity, vUv - vec2(0.0, uTexel.y)).y;
  float t = texture2D(uVelocity, vUv + vec2(0.0, uTexel.y)).y;
  gl_FragColor = vec4((r - l + t - b) / (2.0 * uDx), 0.0, 0.0, 1.0);
  #include <colorspace_fragment>
}
`;

export const JACOBI = /* glsl */ `
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
uniform vec2 uTexel;
uniform float uDx;
varying vec2 vUv;
void main() {
  float l = texture2D(uPressure, vUv - vec2(uTexel.x, 0.0)).x;
  float r = texture2D(uPressure, vUv + vec2(uTexel.x, 0.0)).x;
  float b = texture2D(uPressure, vUv - vec2(0.0, uTexel.y)).x;
  float t = texture2D(uPressure, vUv + vec2(0.0, uTexel.y)).x;
  float d = texture2D(uDivergence, vUv).x;
  gl_FragColor = vec4((l + r + b + t - d * uDx * uDx) * 0.25, 0.0, 0.0, 1.0);
  #include <colorspace_fragment>
}
`;

export const GRADIENT = /* glsl */ `
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
uniform vec2 uTexel;
uniform float uDx;
varying vec2 vUv;
void main() {
  float l = texture2D(uPressure, vUv - vec2(uTexel.x, 0.0)).x;
  float r = texture2D(uPressure, vUv + vec2(uTexel.x, 0.0)).x;
  float b = texture2D(uPressure, vUv - vec2(0.0, uTexel.y)).x;
  float t = texture2D(uPressure, vUv + vec2(0.0, uTexel.y)).x;
  vec2 v = texture2D(uVelocity, vUv).xy - vec2(r - l, t - b) / (2.0 * uDx);
  // The walls of the tray: nothing flows through them.
  vec2 edge = step(uTexel, vUv) * step(vUv, 1.0 - uTexel);
  gl_FragColor = vec4(v * edge, 0.0, 1.0);
  #include <colorspace_fragment>
}
`;

/**
 * A drop growing by a ring of area into the dye, exactly: inside the new
 * ring's radius the drop's ink, outside it the dye from where the drop has
 * pushed it (the same map as the sheets, in the stage's units).
 */
export const DROP = /* glsl */ `
uniform sampler2D uSource;
uniform vec2 uCenter;
uniform float uGrow;
uniform vec3 uInk;
uniform float uAspect;
varying vec2 vUv;
void main() {
  vec2 s = vec2(uAspect, 1.0);
  vec2 q = (vUv - uCenter) * s;
  float d2 = dot(q, q);
  vec4 c;
  if (d2 < uGrow) {
    c = vec4(uInk, 1.0);
  } else {
    vec2 from = uCenter + q * sqrt(1.0 - uGrow / d2) / s;
    c = texture2D(uSource, from);
  }
  gl_FragColor = c;
  #include <colorspace_fragment>
}
`;

/**
 * The bath under the room's light, onto the canvas. The surface's height
 * is the pressure of the flow (a moving stylus heaps the size ahead of it
 * and draws it down behind), the meniscus climbing the tray's walls, and a
 * dimple where the stylus rests; its normal bends the dye a little (the
 * size is clear) and turns the reflection of a window across it. Fresnel
 * keeps the reflection faint where the surface faces up, as water's does.
 * While a sheet is laid or lifted, it is rolled out over the bath (or
 * peeled back) along a slant from one corner: the roll a lit cylinder of
 * paper with its shadow on the size.
 */
export const COMPOSITE = /* glsl */ `
uniform sampler2D uDye;
uniform sampler2D uPressure;
uniform vec2 uDyeTexel;
uniform vec2 uPTexel;
uniform float uAspect;
uniform float uHeight;
uniform vec3 uStylus;
uniform float uLay;
uniform float uPeel;
uniform vec3 uSheetPaper;
uniform vec3 uRoom;
uniform vec3 uWindow;
uniform float uMeniscus;
varying vec2 vUv;

vec3 toLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}

float height(vec2 uv) {
  float h = texture2D(uPressure, uv).x * uHeight;
  // The meniscus: the size climbs each wall of the tray.
  vec2 w = min(uv, 1.0 - uv) * vec2(uAspect, 1.0);
  float e = min(w.x, w.y);
  h += uMeniscus * exp(-e / 0.012);
  // The stylus, resting in the size, draws a small dimple.
  vec2 d = (uv - uStylus.xy) * vec2(uAspect, 1.0);
  h -= uStylus.z * 0.0035 * exp(-dot(d, d) / 0.00012);
  return h;
}

float pane(vec2 p) {
  // A tall window of four panes off to the upper left, seen out of focus
  // in the size: its edges melt, it brightens toward its head (the sky)
  // and its bars are only a shade, so at rest it is a sheen, not a shape.
  vec2 q = (p - vec2(0.2, 0.78)) / vec2(0.34, 0.5);
  float box = smoothstep(0.5, 0.16, abs(q.x)) * smoothstep(0.5, 0.08, abs(q.y));
  float sky = 0.35 + 0.65 * smoothstep(-0.5, 0.45, q.y);
  float bars = smoothstep(0.01, 0.05, abs(q.x)) * smoothstep(0.01, 0.05, abs(q.y));
  return box * sky * (0.7 + 0.3 * bars);
}

void main() {
  vec2 e = uPTexel;
  float hl = height(vUv - vec2(e.x, 0.0));
  float hr = height(vUv + vec2(e.x, 0.0));
  float hb = height(vUv - vec2(0.0, e.y));
  float ht = height(vUv + vec2(0.0, e.y));
  vec3 n = normalize(vec3((hl - hr) / (2.0 * e.x * uAspect), (hb - ht) / (2.0 * e.y), 1.0));
  // The dye seen through the clear size, bent by its slope.
  vec2 uv = clamp(vUv + n.xy * 0.006, uDyeTexel, 1.0 - uDyeTexel);
  vec3 ink = toLinear(texture2D(uDye, uv).rgb);
  // Floating colour reads a touch deeper than the dried sheet.
  ink = pow(ink, vec3(1.06));
  float light = 0.9 + 0.1 * dot(n, normalize(vec3(-0.45, 0.6, 0.66)));
  vec3 col = ink * uRoom * light;
  // The tray's walls shade the size near them.
  vec2 w = min(vUv, 1.0 - vUv) * vec2(uAspect, 1.0);
  float wall = min(w.x, w.y);
  col *= 0.86 + 0.14 * smoothstep(0.0, 0.05, wall);
  // A window reflected in the surface, moved by its slope; Fresnel.
  vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
  float cosT = clamp(n.z, 0.0, 1.0);
  float fresnel = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);
  float glint = pane(vUv + r.xy * 2.4);
  // Faint where the size lies flat; the ripples catch it.
  col += uWindow * glint * (0.02 + fresnel * 3.0);
  // A bright thread where the meniscus meets the wall.
  col += uWindow * 0.18 * exp(-wall / 0.0025);
  // A sheet laid and lifted from one corner as paper is: rolled out over
  // the size along a slant, and peeled back the same way. The unlaid (or
  // lifted) part is a roll of paper lying on the size, a cylinder of radius
  // R seen from above, lit across its curve and casting a soft shadow on the
  // bath ahead of it; the peeled roll shows the paper's back.
  if (uLay > 0.0) {
    vec2 q = vec2(vUv.x * uAspect, vUv.y);
    vec2 dir = normalize(vec2(1.0, 0.42));
    float along = dot(q, dir);
    const float R = 0.075;
    float span = dot(vec2(uAspect, 1.0), dir) + 2.0 * R;
    bool peeling = uPeel > 0.0;
    float edge = (peeling ? uPeel : uLay) / 1.05 * span - R;
    // Distance from the roll's axis, positive toward the bare size.
    float off = peeling ? edge - along : along - edge;
    vec3 paper = uSheetPaper * uRoom;
    if (off < -R) {
      // Flat paper on the size, a crease of shade where it meets the roll.
      col = paper * (1.0 - 0.07 * exp((off + R) / 0.012));
    } else if (off < R) {
      float u = off / R;
      float nz = sqrt(max(0.0, 1.0 - u * u));
      // The light comes from the upper left: the roll's near side catches it.
      float lit = 0.62 + 0.3 * nz - 0.12 * u + 0.12 * pow(nz, 24.0);
      vec3 face = peeling ? paper * vec3(0.93, 0.91, 0.88) : paper;
      col = face * lit;
    } else {
      // The roll's shadow on the size ahead of it.
      col *= 1.0 - 0.42 * exp(-(off - R) / 0.045);
    }
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;
