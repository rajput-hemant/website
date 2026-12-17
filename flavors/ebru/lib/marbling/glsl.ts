/**
 * The walk of `marble.ts` in GLSL ES 3.0, for the plate painter and the
 * live bath. The operations arrive packed (`compile`) in a float texture,
 * two RGBA texels each, in a row; inks and the paper as uniforms. Kept in
 * step with `undo` and `inkAt` by the tests in `lib/__tests__`.
 */
export const MAX_OPS = 512;
export const MAX_INKS = 6;

export const MARBLE_GLSL = /* glsl */ `
uniform highp sampler2D uOps;
uniform int uCount;
uniform int uDone;
uniform float uPartial;
uniform vec3 uInks[${MAX_INKS}];
uniform vec3 uPaper;

float rakeAt(float across, float z, float lambda, float pitch, float offset, bool alt) {
  float u = (across - offset) / pitch;
  float k = floor(u);
  float fr = u - k;
  float s0 = (alt && mod(k, 2.0) > 0.5) ? -1.0 : 1.0;
  float s1 = alt ? -s0 : s0;
  return z * (s0 * exp(-fr * pitch / lambda) + s1 * exp(-(1.0 - fr) * pitch / lambda));
}

// Undoes op i at amount; returns the ink index of a drop that holds p, or -2.
int undoOp(int i, float amount, inout vec2 p) {
  vec4 a = texelFetch(uOps, ivec2(i * 2, 0), 0);
  vec4 b = texelFetch(uOps, ivec2(i * 2 + 1, 0), 0);
  int kind = int(a.x + 0.5);
  if (kind == 0) {
    float r2 = a.w * a.w * amount;
    vec2 d = p - a.yz;
    float d2 = dot(d, d);
    if (d2 < r2) return int(floor(b.x + 0.5));
    p = a.yz + d * sqrt(1.0 - r2 / d2);
  } else if (kind == 1) {
    bool alt = b.z > 0.5;
    if (a.y < 0.5) p.x -= rakeAt(p.y, a.z * amount, a.w, b.x, b.y, alt);
    else p.y -= rakeAt(p.x, a.z * amount, a.w, b.x, b.y, alt);
  } else if (kind == 2) {
    float tau = 6.283185307 / a.w;
    if (a.y < 0.5) p.x -= a.z * amount * sin(p.y * tau + b.x);
    else p.y -= a.z * amount * sin(p.x * tau + b.x);
  } else if (kind == 3) {
    vec2 d = p - a.yz;
    float t = -a.w * amount * exp(-length(d) / b.x);
    float c = cos(t);
    float s = sin(t);
    p = a.yz + vec2(d.x * c - d.y * s, d.x * s + d.y * c);
  } else if (kind == 4) {
    float tau = 6.283185307 / b.w;
    float z = a.z * amount;
    if (a.y < 0.5) {
      float xs = p.x;
      for (int k = 0; k < 8; k++) xs = p.x - rakeAt(p.y - b.z * sin(xs * tau), z, a.w, b.x, b.y, false);
      p.x = xs;
    } else {
      float ys = p.y;
      for (int k = 0; k < 8; k++) ys = p.y - rakeAt(p.x - b.z * sin(ys * tau), z, a.w, b.x, b.y, false);
      p.y = ys;
    }
  }
  return -2;
}

// The ink at bath point p: uDone ops in full, the next at uPartial.
int inkAt(vec2 p) {
  int last = min(uDone, uCount);
  if (uPartial > 0.0 && last < uCount) {
    int hit = undoOp(last, uPartial, p);
    if (hit != -2) return hit;
  }
  for (int j = 0; j < ${MAX_OPS}; j++) {
    int i = last - 1 - j;
    if (i < 0) break;
    int hit = undoOp(i, 1.0, p);
    if (hit != -2) return hit;
  }
  return -2;
}

vec3 inkColour(int ink) {
  for (int i = 0; i < ${MAX_INKS}; i++) {
    if (i == ink) return uInks[i];
  }
  return uPaper;
}

// Three samples (centre and the two diagonals) where an edge is near,
// one elsewhere: px is one pixel in bath units. A zero px asks for the
// centre alone (a rough frame, redrawn the next). The samples are taken
// in one loop, so the walk is compiled once, not once a sample (a software
// GL takes seconds to compile each copy).
vec3 sheetColour(vec2 p, vec2 px) {
  vec2 offsets[4] = vec2[4](vec2(0.0), vec2(0.28, 0.28), vec2(0.28, -0.28), vec2(-0.28, -0.28));
  int c = -3;
  vec3 sum = vec3(0.0);
  for (int k = 0; k < 4; k++) {
    int ink = inkAt(p + px * offsets[k]);
    if (k == 0) {
      c = ink;
      sum = inkColour(ink);
      if (px.x <= 0.0) return sum;
    } else if (k == 1 && ink == c) {
      return sum;
    } else {
      sum += inkColour(ink);
    }
  }
  return sum * 0.25;
}
`;
