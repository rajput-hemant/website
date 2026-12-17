import { bend, type Mobile } from "./balance";

/**
 * The mobile in motion: a small fixed-step damped solver over the tree.
 * Each node turns about its wire (yaw), swings on it like a pendulum (two
 * small angles) and, for arms, rocks about its pivot (pitch). Arms are
 * balanced, so every pitch rests at level. State lives in typed arrays and
 * a step allocates nothing.
 */

/** Solver step, seconds. */
export const STEP = 1 / 120;
/** At most this many steps a frame; a longer gap is dropped, not replayed. */
const MAX_STEPS = 8;

/** Gravity in sheet units: tuned for a slow, heavy sway (a two second swing). */
const GRAVITY = 11;
/** Swing damping ratio, and the slowest decay allowed (per second). */
const SWING_DAMPING = 0.42;
const MIN_DECAY = 1.9;
const MIN_SWING = 2.3;
/** Turn: spring and damping toward rest; the wire's twist is soft. */
const YAW_SPRING = 5.2;
const YAW_DAMPING = 3.6;
/** A selected sheet turns a little more firmly, the rest settle harder. */
const FACE_SPRING = 9;
const FACE_DAMPING = 5.2;
const SETTLE_BOOST = 1.9;
/** Pitch: balanced arms rock back to level quickly. */
const PITCH_SPRING = 16;
const PITCH_DAMPING = 5;
/** Below this, everything snaps to rest and the solver reports still. */
const REST = 1e-3;
/** Caps on velocity, so a wild stir stays a breath of air. */
const MAX_YAW_V = 1.6;
const MAX_SWING_V = 0.5;
const MAX_PITCH_V = 0.6;
const MAX_SWING = 0.22;

export type Rig = {
  readonly count: number;
  /** Current angles and rates, per node. */
  readonly yaw: Float64Array;
  readonly yawV: Float64Array;
  readonly swingX: Float64Array;
  readonly swingXV: Float64Array;
  readonly swingZ: Float64Array;
  readonly swingZV: Float64Array;
  readonly pitch: Float64Array;
  readonly pitchV: Float64Array;
  /** World position of each node's hole, xyz per node. */
  readonly hole: Float64Array;
  /** World rotation of each node's body, a column-major 3x3 per node. */
  readonly body: Float64Array;
  /** World position of each node's parent end (or the hook), xyz per node. */
  readonly anchor: Float64Array;
  /** Accumulated time not yet stepped. */
  carry: number;
  /** The leaf that should face the viewer, or -1. */
  facing: number;
};

export function createRig(mobile: Mobile): Rig {
  const n = mobile.nodes.length;
  const rig: Rig = {
    count: n,
    yaw: new Float64Array(n),
    yawV: new Float64Array(n),
    swingX: new Float64Array(n),
    swingXV: new Float64Array(n),
    swingZ: new Float64Array(n),
    swingZV: new Float64Array(n),
    pitch: new Float64Array(n),
    pitchV: new Float64Array(n),
    hole: new Float64Array(n * 3),
    body: new Float64Array(n * 9),
    anchor: new Float64Array(n * 3),
    carry: 0,
    facing: -1,
  };
  rest(rig, mobile);
  pose(rig, mobile);
  return rig;
}

/** Everything back at rest, at once. */
export function rest(rig: Rig, mobile: Mobile) {
  for (let i = 0; i < rig.count; i++) {
    rig.yaw[i] = mobile.nodes[i]?.restYaw ?? 0;
    rig.yawV[i] = 0;
    rig.swingX[i] = 0;
    rig.swingXV[i] = 0;
    rig.swingZ[i] = 0;
    rig.swingZV[i] = 0;
    rig.pitch[i] = 0;
    rig.pitchV[i] = 0;
  }
  rig.carry = 0;
}

/** Sum of turns from the hook down to `i`'s parent. */
function parentYaw(rig: Rig, mobile: Mobile, i: number): number {
  let sum = 0;
  let p = mobile.nodes[i]?.parent ?? -1;
  while (p >= 0) {
    sum += rig.yaw[p] ?? 0;
    p = mobile.nodes[p]?.parent ?? -1;
  }
  return sum;
}

/** The turn node `i` rests at: its own, or facing the viewer when selected. */
function targetYaw(rig: Rig, mobile: Mobile, i: number): number {
  if (i === rig.facing) {
    // Facing the viewer: the world turn is a whole half turn (either face).
    const world = parentYaw(rig, mobile, i);
    const want = -world;
    const own = rig.yaw[i] ?? 0;
    return want + Math.round((own - want) / Math.PI) * Math.PI;
  }
  return mobile.nodes[i]?.restYaw ?? 0;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** One fixed step; returns the largest deviation from rest, for settling. */
function stepOnce(rig: Rig, mobile: Mobile, h: number): number {
  let worst = 0;
  const settling = rig.facing >= 0;
  for (let i = 0; i < rig.count; i++) {
    const node = mobile.nodes[i];
    if (!node) continue;
    const facing = i === rig.facing;
    const boost = settling && !facing ? SETTLE_BOOST : 1;

    const target = targetYaw(rig, mobile, i);
    const k = facing ? FACE_SPRING : YAW_SPRING;
    const c = (facing ? FACE_DAMPING : YAW_DAMPING) * boost;
    const yaw = rig.yaw[i] ?? 0;
    let yawV = rig.yawV[i] ?? 0;
    yawV += (-k * (yaw - target) - c * yawV) * h;
    yawV = clamp(yawV, -MAX_YAW_V, MAX_YAW_V);
    const nextYaw = yaw + yawV * h;
    rig.yawV[i] = yawV;
    rig.yaw[i] = nextYaw;

    // A pendulum on its wire: length to its centre of mass, roughly.
    const length = node.drop + node.depth * 0.5;
    // Long wires swing slowly; a floor on the frequency keeps them from
    // creeping to rest, and the damping never passes critical.
    const w = Math.max(MIN_SWING, Math.sqrt(GRAVITY / Math.max(0.2, length)));
    const ratio = Math.min(1, Math.max(SWING_DAMPING, MIN_DECAY / w));
    const damp = 2 * ratio * w * boost;
    let sx = rig.swingX[i] ?? 0;
    let sxV = rig.swingXV[i] ?? 0;
    sxV += (-w * w * sx - damp * sxV) * h;
    sxV = clamp(sxV, -MAX_SWING_V, MAX_SWING_V);
    sx = clamp(sx + sxV * h, -MAX_SWING, MAX_SWING);
    rig.swingX[i] = sx;
    rig.swingXV[i] = sxV;
    let sz = rig.swingZ[i] ?? 0;
    let szV = rig.swingZV[i] ?? 0;
    szV += (-w * w * sz - damp * szV) * h;
    szV = clamp(szV, -MAX_SWING_V, MAX_SWING_V);
    sz = clamp(sz + szV * h, -MAX_SWING, MAX_SWING);
    rig.swingZ[i] = sz;
    rig.swingZV[i] = szV;

    let pitch = 0;
    let pitchV = 0;
    if (node.kind === "arm") {
      pitch = rig.pitch[i] ?? 0;
      pitchV = rig.pitchV[i] ?? 0;
      pitchV += (-PITCH_SPRING * pitch - PITCH_DAMPING * boost * pitchV) * h;
      pitchV = clamp(pitchV, -MAX_PITCH_V, MAX_PITCH_V);
      pitch += pitchV * h;
      rig.pitch[i] = pitch;
      rig.pitchV[i] = pitchV;
    }

    const dev =
      Math.abs(nextYaw - target) +
      Math.abs(yawV) +
      Math.abs(sx) +
      Math.abs(sxV) +
      Math.abs(sz) +
      Math.abs(szV) +
      Math.abs(pitch) +
      Math.abs(pitchV);
    if (dev > worst) worst = dev;
  }
  return worst;
}

/**
 * Advances the solver by `dt` seconds in fixed steps. Returns whether it is
 * still moving; once every deviation is below rest, it snaps to rest (the
 * selected sheet exactly facing) and returns false, so the clock can sleep.
 */
export function advance(rig: Rig, mobile: Mobile, dt: number): boolean {
  rig.carry = Math.min(rig.carry + Math.max(0, dt), STEP * MAX_STEPS);
  let worst = Number.POSITIVE_INFINITY;
  let steps = 0;
  while (rig.carry >= STEP) {
    worst = stepOnce(rig, mobile, STEP);
    rig.carry -= STEP;
    steps++;
  }
  if (steps === 0) return true;
  if (worst < REST) {
    for (let i = 0; i < rig.count; i++) {
      rig.yaw[i] = targetYaw(rig, mobile, i);
      rig.yawV[i] = 0;
      rig.swingX[i] = 0;
      rig.swingXV[i] = 0;
      rig.swingZ[i] = 0;
      rig.swingZV[i] = 0;
      rig.pitch[i] = 0;
      rig.pitchV[i] = 0;
    }
    rig.carry = 0;
    return false;
  }
  return true;
}

/** Snaps straight to the resting pose for the current selection (motion off). */
export function snap(rig: Rig, mobile: Mobile) {
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < rig.count; i++) {
      rig.yaw[i] = targetYaw(rig, mobile, i);
    }
  }
  for (let i = 0; i < rig.count; i++) {
    rig.yawV[i] = 0;
    rig.swingX[i] = 0;
    rig.swingXV[i] = 0;
    rig.swingZ[i] = 0;
    rig.swingZV[i] = 0;
    rig.pitch[i] = 0;
    rig.pitchV[i] = 0;
  }
  rig.carry = 0;
}

/** A push on one node: a turn and a swing, in radians per second. */
export function nudge(
  rig: Rig,
  i: number,
  yawV: number,
  swingXV: number,
  swingZV: number
) {
  if (i < 0 || i >= rig.count) return;
  rig.yawV[i] = clamp((rig.yawV[i] ?? 0) + yawV, -MAX_YAW_V, MAX_YAW_V);
  rig.swingXV[i] = clamp(
    (rig.swingXV[i] ?? 0) + swingXV,
    -MAX_SWING_V,
    MAX_SWING_V
  );
  rig.swingZV[i] = clamp(
    (rig.swingZV[i] ?? 0) + swingZV,
    -MAX_SWING_V,
    MAX_SWING_V
  );
}

/** Rocks an arm on its pivot, radians per second; leaves ignore it. */
export function rock(rig: Rig, mobile: Mobile, i: number, pitchV: number) {
  if (mobile.nodes[i]?.kind !== "arm") return;
  rig.pitchV[i] = clamp(
    (rig.pitchV[i] ?? 0) + pitchV,
    -MAX_PITCH_V,
    MAX_PITCH_V
  );
}

/**
 * World frames for every node, top down: the anchor it hangs from, its
 * hole, and its body's rotation. Children hang plumb from their parent's
 * ends (a wire hangs by gravity, not by its parent's tilt) and inherit the
 * parent's turn.
 */
export function pose(rig: Rig, mobile: Mobile, hookY = 0) {
  const { hole, body, anchor } = rig;
  for (let i = 0; i < rig.count; i++) {
    const node = mobile.nodes[i];
    if (!node) continue;
    let ax = 0;
    let ay = hookY;
    let az = 0;
    let turn = 0;
    const p = node.parent;
    if (p >= 0) {
      const parent = mobile.nodes[p];
      const reach = node.side < 0 ? -(parent?.left ?? 0) : (parent?.right ?? 0);
      // The parent's end: along its body's x axis, bent down its y axis.
      const sag = bend(reach);
      ax =
        (hole[p * 3] ?? 0) +
        (body[p * 9] ?? 0) * reach -
        (body[p * 9 + 3] ?? 0) * sag;
      ay =
        (hole[p * 3 + 1] ?? 0) +
        (body[p * 9 + 1] ?? 0) * reach -
        (body[p * 9 + 4] ?? 0) * sag;
      az =
        (hole[p * 3 + 2] ?? 0) +
        (body[p * 9 + 2] ?? 0) * reach -
        (body[p * 9 + 5] ?? 0) * sag;
      turn = worldTurn(rig, mobile, p);
    }
    anchor[i * 3] = ax;
    anchor[i * 3 + 1] = ay;
    anchor[i * 3 + 2] = az;

    // swing = Ry(turn) Rx(sx) Rz(sz); body = swing Ry(yaw) Rz(pitch).
    const sx = rig.swingX[i] ?? 0;
    const sz = rig.swingZ[i] ?? 0;
    const yaw = rig.yaw[i] ?? 0;
    const pitch = rig.pitch[i] ?? 0;
    const cT = Math.cos(turn);
    const sT = Math.sin(turn);
    const cX = Math.cos(sx);
    const sX = Math.sin(sx);
    const cZ = Math.cos(sz);
    const sZ = Math.sin(sz);
    // Rx * Rz, column-major.
    const m00 = cZ;
    const m10 = cX * sZ;
    const m20 = sX * sZ;
    const m01 = -sZ;
    const m11 = cX * cZ;
    const m21 = sX * cZ;
    const m02 = 0;
    const m12 = -sX;
    const m22 = cX;
    // Ry(turn) * (Rx Rz)
    const s00 = cT * m00 + sT * m20;
    const s10 = m10;
    const s20 = -sT * m00 + cT * m20;
    const s01 = cT * m01 + sT * m21;
    const s11 = m11;
    const s21 = -sT * m01 + cT * m21;
    const s02 = cT * m02 + sT * m22;
    const s12 = m12;
    const s22 = -sT * m02 + cT * m22;

    // The wire hangs down the swing's -y axis.
    const hx = ax - s01 * node.drop;
    const hy = ay - s11 * node.drop;
    const hz = az - s21 * node.drop;
    hole[i * 3] = hx;
    hole[i * 3 + 1] = hy;
    hole[i * 3 + 2] = hz;

    // Ry(yaw) * Rz(pitch)
    const cY = Math.cos(yaw);
    const sY = Math.sin(yaw);
    const cP = Math.cos(pitch);
    const sP = Math.sin(pitch);
    const r00 = cY * cP;
    const r10 = sP;
    const r20 = -sY * cP;
    const r01 = -cY * sP;
    const r11 = cP;
    const r21 = sY * sP;
    const r02 = sY;
    const r12 = 0;
    const r22 = cY;

    const o = i * 9;
    body[o] = s00 * r00 + s01 * r10 + s02 * r20;
    body[o + 1] = s10 * r00 + s11 * r10 + s12 * r20;
    body[o + 2] = s20 * r00 + s21 * r10 + s22 * r20;
    body[o + 3] = s00 * r01 + s01 * r11 + s02 * r21;
    body[o + 4] = s10 * r01 + s11 * r11 + s12 * r21;
    body[o + 5] = s20 * r01 + s21 * r11 + s22 * r21;
    body[o + 6] = s00 * r02 + s01 * r12 + s02 * r22;
    body[o + 7] = s10 * r02 + s11 * r12 + s12 * r22;
    body[o + 8] = s20 * r02 + s21 * r12 + s22 * r22;
  }
}

/** The world turn of node `i`: its own plus every ancestor's. */
export function worldTurn(rig: Rig, mobile: Mobile, i: number): number {
  return parentYaw(rig, mobile, i) + (rig.yaw[i] ?? 0);
}

/**
 * A point along arm `i` at signed distance x from its pivot (bent), into
 * `out`. For drawing the arm as a curve.
 */
export function armPoint(
  rig: Rig,
  i: number,
  x: number,
  out: { x: number; y: number; z: number }
) {
  const o = i * 9;
  const sag = bend(x);
  out.x =
    (rig.hole[i * 3] ?? 0) +
    (rig.body[o] ?? 1) * x -
    (rig.body[o + 3] ?? 0) * sag;
  out.y =
    (rig.hole[i * 3 + 1] ?? 0) +
    (rig.body[o + 1] ?? 0) * x -
    (rig.body[o + 4] ?? 1) * sag;
  out.z =
    (rig.hole[i * 3 + 2] ?? 0) +
    (rig.body[o + 2] ?? 0) * x -
    (rig.body[o + 5] ?? 0) * sag;
}

/** Total motion left in the rig, for tests and for deciding to wake. */
export function energy(rig: Rig): number {
  let e = 0;
  for (let i = 0; i < rig.count; i++) {
    e +=
      (rig.yawV[i] ?? 0) ** 2 +
      (rig.swingXV[i] ?? 0) ** 2 +
      (rig.swingZV[i] ?? 0) ** 2 +
      (rig.pitchV[i] ?? 0) ** 2;
  }
  return e;
}
