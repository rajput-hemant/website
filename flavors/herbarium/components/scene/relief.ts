import { Vector2 } from "three";

/**
 * Raking light: how a conservator reads a pressed specimen, a lamp held low
 * across the sheet so every vein throws a shadow. Each blade's fill carries
 * where on the blade a point is (`aLeaf`: along the midrib, across it, and
 * its count of side veins); the fragment shader raises the midrib, the side
 * veins and the lamina between them from that, and shades the slope against
 * the lamp. The lamp's direction (`uLamp`, on screen, towards the light)
 * follows the pointer while it is over the sheet and goes back to the upper
 * left when it leaves, so moving over the plant rakes the light across it.
 * The slope is measured against the blade's own width on screen, so the
 * relief reads the same at any zoom of the hand lens.
 */

export const RELIEF_VERTEX = /* glsl */ `
attribute vec3 aLeaf;
varying vec3 vLeaf;
`;

export const RELIEF_FRAGMENT = /* glsl */ `
uniform vec2 uLamp;
uniform float uRelief;
varying vec3 vLeaf;

/**
 * The slope of the blade's surface, as d(height)/d(along) and d(height)/d(across):
 * a raised midrib, the side veins running out and up from it, and the
 * lamina puffed a little between the margins. Worked out in closed form, so
 * it is smooth however the blade is cut into triangles.
 */
vec2 leafSlope(vec3 leaf) {
  float y = leaf.y;
  float s = abs(y);
  float n = leaf.z;
  float midrib = exp(-pow(y / 0.12, 2.0));
  float dMid = midrib * (-2.0 * y / 0.0144);
  float k = (n + 1.0) / 0.82;
  float t = (leaf.x - 0.06 - 0.195 * s) * k;
  float f = t - floor(t + 0.5);
  float inside = step(0.5, t) * step(t, n + 0.5) * (1.0 - smoothstep(0.66, 0.86, s)) * step(0.5, n);
  float vein = exp(-pow(f * 4.0, 2.0)) * inside;
  float dVein = vein * (-32.0 * f);
  float side = y < 0.0 ? -1.0 : 1.0;
  return vec2(
    0.8 * dVein * k,
    0.9 * dMid - 0.8 * dVein * k * 0.195 * side - 0.7 * y
  );
}

/** The light falling on this point of the blade: below 0 in shade, above 0 lit. */
float raking() {
  vec2 slope = leafSlope(vLeaf);
  vec2 gu = vec2(dFdx(vLeaf.x), dFdy(vLeaf.x));
  vec2 gs = vec2(dFdx(vLeaf.y), dFdy(vLeaf.y));
  // On screen, per blade-width: the same relief at any zoom of the lens.
  vec2 g = (slope.x * gu + slope.y * gs) / max(length(gs), 1e-6);
  return clamp(dot(g, uLamp) * 0.1, -1.0, 1.0) * uRelief;
}
`;

/** Rest: the lamp low at the upper left, as a plate is lit. */
const REST_X = -0.74;
const REST_Y = 0.67;
const W = 6;
const EPS = 1e-4;

export type LampUniforms = {
  uLamp: { value: Vector2 };
  uRelief: { value: number };
};

export const createLampUniforms = (): LampUniforms => ({
  uLamp: { value: new Vector2(REST_X, REST_Y) },
  uRelief: { value: 1 },
});

/**
 * The lamp's angle, eased towards where the pointer is (critically damped,
 * no overshoot) and written into `uLamp`. Allocates nothing per frame.
 */
export class Lamp {
  private angle = Math.atan2(REST_Y, REST_X);
  private vel = 0;

  constructor(private readonly uniform: { value: Vector2 }) {}

  /** One step; reports whether the lamp is still moving. */
  step(
    dt: number,
    pointer: { x: number; y: number; inside: boolean }
  ): boolean {
    const target = pointer.inside
      ? Math.atan2(pointer.y + 0.35, pointer.x)
      : Math.atan2(REST_Y, REST_X);
    // The short way round.
    let gap = target - this.angle;
    gap -= Math.round(gap / (Math.PI * 2)) * Math.PI * 2;
    this.vel += (W * W * gap - 2 * W * this.vel) * dt;
    this.angle += this.vel * dt;
    this.uniform.value.set(Math.cos(this.angle), Math.sin(this.angle));
    return Math.abs(gap) > EPS || Math.abs(this.vel) > EPS;
  }
}
