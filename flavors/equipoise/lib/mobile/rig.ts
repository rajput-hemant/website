import { bend, ROD_WEIGHT, type Mobile } from "./balance";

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
/**
 * Swing damping ratio while the swing is wide, and near rest. Real steel
 * on wire rings for a long time; a page cannot, so the damping is light
 * while a swing is big enough to read and firm once it is too small to see,
 * and the whole mobile still comes to rest in a few seconds.
 */
const SWING_DAMPING = 0.075;
const SWING_SETTLE = 0.9;
/** Below this swing (radians, rate weighted in) damping turns firm. */
const SWING_QUIET = 0.05;
const MIN_SWING = 2.3;
/** Turn: spring and damping toward rest; the wire's twist is soft. */
const YAW_SPRING = 2.1;
const YAW_DAMPING = 1.0;
const YAW_SETTLE = 2.9;
/** Below this turn (radians, rate weighted in) damping turns firm. */
const YAW_QUIET = 0.3;
/** A selected sheet turns a little more firmly, the rest settle harder. */
const FACE_SPRING = 7;
const FACE_DAMPING = 3.6;
const SETTLE_BOOST = 1.25;
/** Pitch: balanced arms rock back to level, with a little ring. */
const PITCH_SPRING = 14;
const PITCH_DAMPING = 1.3;
const PITCH_SETTLE = 5.5;
const PITCH_QUIET = 0.04;
/** Below this, everything snaps to rest and the solver reports still. */
const REST = 3e-3;
/** Caps on velocity, so a wild stir stays a mobile and not a propeller. */
const MAX_YAW_V = 5;
const MAX_SWING_V = 1.5;
const MAX_PITCH_V = 1.4;
const MAX_SWING = 0.5;
/** Light while the motion reads, firm once it would not. */
const fade = (amount: number, quiet: number) => {
  const x = amount / quiet;
  return 1 / (1 + x * x);
};
/**
 * Coupling, so the mobile moves as one piece. A load hangs from a point
 * that moves with its parent: when the parent swings (or turns), the load
 * lags behind it, a counter-swing. And each load pulls back on the arm it
 * hangs from, in proportion to its share of the weight.
 */
const SWING_COUPLE = 0.55;
const YAW_COUPLE = 0.35;
const REACT = 0.3;
/** A held sheet follows the hand on this spring, critically damped. */
const HOLD_SPRING = 140;
const MAX_HOLD_V = 4;
/** How far the hand swings any one wire of the branch it holds, radians. */
const HOLD_SWING = 0.45;
/** A tipped arm never rests steeper than this, radians. */
export const MAX_TIP = 0.42;
/**
 * The height of an arm's centre of mass below its pivot, as a floor: a
 * bent arm is stable because its loads hang below the pivot.
 */
const TIP_KEEL = 0.18;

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
  /** The pitch each arm rests at: 0 when balanced, tipped when a load is gone. */
  readonly restPitch: Float64Array;
  /** Last step's accelerations, so loads can follow their parents. */
  readonly accX: Float64Array;
  readonly accZ: Float64Array;
  readonly accYaw: Float64Array;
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
  /**
   * The leaf held in the hand, or -1. While it is held, every node on its
   * branch marked in `holding` swings to `holdX`/`holdZ` on a stiff spring
   * and the arm it hangs from rocks to `holdPitch` past its rest, until it
   * is let go into the ordinary motion (see `grip`).
   */
  held: number;
  readonly holding: Uint8Array;
  readonly holdX: Float64Array;
  readonly holdZ: Float64Array;
  holdPitch: number;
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
    restPitch: new Float64Array(n),
    accX: new Float64Array(n),
    accZ: new Float64Array(n),
    accYaw: new Float64Array(n),
    hole: new Float64Array(n * 3),
    body: new Float64Array(n * 9),
    anchor: new Float64Array(n * 3),
    carry: 0,
    facing: -1,
    held: -1,
    holding: new Uint8Array(n),
    holdX: new Float64Array(n),
    holdZ: new Float64Array(n),
    holdPitch: 0,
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
    rig.pitch[i] = rig.restPitch[i] ?? 0;
    rig.pitchV[i] = 0;
    rig.accX[i] = 0;
    rig.accZ[i] = 0;
    rig.accYaw[i] = 0;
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
    // Facing the viewer with its painted front: the world turn is a whole
    // turn, the nearest one, so a sheet showing its back comes round.
    const world = parentYaw(rig, mobile, i);
    const want = -world;
    const own = rig.yaw[i] ?? 0;
    const turn = 2 * Math.PI;
    return want + Math.round((own - want) / turn) * turn;
  }
  return mobile.nodes[i]?.restYaw ?? 0;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** One fixed step; returns the largest deviation from rest, for settling. */
function stepOnce(rig: Rig, mobile: Mobile, h: number): number {
  let worst = 0;
  const settling = rig.facing >= 0;
  // Parents come before their children in the node list, so a load reads
  // this step's acceleration of what it hangs from; the pull a load puts
  // back on its arm reads last step's swing, which keeps the step explicit.
  for (let i = 0; i < rig.count; i++) {
    const node = mobile.nodes[i];
    if (!node) continue;
    const facing = i === rig.facing;
    const boost = settling && !facing ? SETTLE_BOOST : 1;
    const p = node.parent;
    const parent = p >= 0 ? mobile.nodes[p] : undefined;

    const target = targetYaw(rig, mobile, i);
    const k = facing ? FACE_SPRING : YAW_SPRING;
    const yaw = rig.yaw[i] ?? 0;
    let yawV = rig.yawV[i] ?? 0;
    const quietYaw = fade(
      Math.abs(yaw - target) + 0.35 * Math.abs(yawV),
      YAW_QUIET
    );
    const c =
      (facing
        ? FACE_DAMPING
        : YAW_DAMPING + (YAW_SETTLE - YAW_DAMPING) * quietYaw) * boost;
    let yawA = -k * (yaw - target) - c * yawV;
    // A turn of the parent leaves its loads behind for a moment.
    if (p >= 0 && !facing) yawA -= YAW_COUPLE * (rig.accYaw[p] ?? 0);
    rig.accYaw[i] = yawA;
    yawV += yawA * h;
    yawV = clamp(yawV, -MAX_YAW_V, MAX_YAW_V);
    const nextYaw = yaw + yawV * h;
    rig.yawV[i] = yawV;
    rig.yaw[i] = nextYaw;

    // A pendulum on its wire: length to its centre of mass, roughly.
    const length = node.drop + node.depth * 0.5;
    // Long wires swing slowly; a floor on the frequency keeps them from
    // creeping to rest, and the damping never passes critical.
    const w = Math.max(MIN_SWING, Math.sqrt(GRAVITY / Math.max(0.2, length)));
    const swingNow =
      Math.abs(rig.swingX[i] ?? 0) +
      Math.abs(rig.swingZ[i] ?? 0) +
      (0.3 * (Math.abs(rig.swingXV[i] ?? 0) + Math.abs(rig.swingZV[i] ?? 0))) /
        w;
    const ratio =
      SWING_DAMPING +
      (SWING_SETTLE - SWING_DAMPING) * fade(swingNow, SWING_QUIET);
    const damp = 2 * ratio * w * boost;
    // The pull of the loads below: each drags its end of the arm toward
    // where it has swung, in proportion to its share of the weight.
    let pullX = 0;
    let pullZ = 0;
    if (node.kind === "arm") {
      for (const child of [node.leftChild, node.rightChild]) {
        const share = (mobile.nodes[child]?.weight ?? 0) / node.weight;
        pullX += share * (rig.swingX[child] ?? 0);
        pullZ += share * (rig.swingZ[child] ?? 0);
      }
    }
    // The point it hangs from moves with its parent's swing.
    const lag =
      p >= 0 && parent
        ? SWING_COUPLE * Math.min(1, (parent.drop + 0.2) / length)
        : 0;
    // A held sheet follows the hand instead of its wire's swing.
    const held = rig.held >= 0 && rig.holding[i] === 1;
    const holdC = 2 * Math.sqrt(HOLD_SPRING);
    const maxV = held ? MAX_HOLD_V : MAX_SWING_V;
    let sx = rig.swingX[i] ?? 0;
    let sxV = rig.swingXV[i] ?? 0;
    let sxA = held
      ? -HOLD_SPRING * (sx - (rig.holdX[i] ?? 0)) - holdC * sxV
      : -w * w * sx - damp * sxV + REACT * w * w * pullX;
    if (p >= 0 && !held) sxA -= lag * (rig.accX[p] ?? 0);
    rig.accX[i] = sxA;
    sxV += sxA * h;
    sxV = clamp(sxV, -maxV, maxV);
    sx += sxV * h;
    // A wire swung to its stop gives the swing back, softened.
    if (Math.abs(sx) > MAX_SWING) {
      sx = clamp(sx, -MAX_SWING, MAX_SWING);
      sxV *= -0.3;
    }
    rig.swingX[i] = sx;
    rig.swingXV[i] = sxV;
    let sz = rig.swingZ[i] ?? 0;
    let szV = rig.swingZV[i] ?? 0;
    let szA = held
      ? -HOLD_SPRING * (sz - (rig.holdZ[i] ?? 0)) - holdC * szV
      : -w * w * sz - damp * szV + REACT * w * w * pullZ;
    if (p >= 0 && !held) szA -= lag * (rig.accZ[p] ?? 0);
    rig.accZ[i] = szA;
    szV += szA * h;
    szV = clamp(szV, -maxV, maxV);
    sz += szV * h;
    if (Math.abs(sz) > MAX_SWING) {
      sz = clamp(sz, -MAX_SWING, MAX_SWING);
      szV *= -0.3;
    }
    rig.swingZ[i] = sz;
    rig.swingZV[i] = szV;

    let pitchOff = 0;
    let pitchV = 0;
    if (node.kind === "arm") {
      // The arm a held sheet hangs from is rocked by the hand too.
      const heldHere = rig.held >= 0 && mobile.nodes[rig.held]?.parent === i;
      const restP = (rig.restPitch[i] ?? 0) + (heldHere ? rig.holdPitch : 0);
      let pitch = rig.pitch[i] ?? 0;
      pitchV = rig.pitchV[i] ?? 0;
      const quietPitch = fade(
        Math.abs(pitch - restP) + 0.25 * Math.abs(pitchV),
        PITCH_QUIET
      );
      const pc = PITCH_DAMPING + (PITCH_SETTLE - PITCH_DAMPING) * quietPitch;
      pitchV += (-PITCH_SPRING * (pitch - restP) - pc * boost * pitchV) * h;
      pitchV = clamp(pitchV, -MAX_PITCH_V, MAX_PITCH_V);
      pitch += pitchV * h;
      rig.pitch[i] = pitch;
      rig.pitchV[i] = pitchV;
      pitchOff = pitch - restP;
    }

    const dev =
      Math.abs(nextYaw - target) +
      Math.abs(yawV) +
      Math.abs(sx) +
      Math.abs(sxV) +
      Math.abs(sz) +
      Math.abs(szV) +
      Math.abs(pitchOff) +
      Math.abs(pitchV);
    if (dev > worst) worst = dev;
  }
  return worst;
}

/** Everything at rest for the current selection and tips, velocities zero. */
function still(rig: Rig, mobile: Mobile) {
  for (let i = 0; i < rig.count; i++) {
    rig.yawV[i] = 0;
    rig.swingX[i] = 0;
    rig.swingXV[i] = 0;
    rig.swingZ[i] = 0;
    rig.swingZV[i] = 0;
    rig.pitch[i] =
      mobile.nodes[i]?.kind === "arm" ? (rig.restPitch[i] ?? 0) : 0;
    rig.pitchV[i] = 0;
    rig.accX[i] = 0;
    rig.accZ[i] = 0;
    rig.accYaw[i] = 0;
  }
  rig.carry = 0;
}

/**
 * Advances the solver by `dt` seconds in fixed steps. Returns whether it is
 * still moving; once every deviation is below rest, it snaps to rest (the
 * selected sheet exactly facing, every arm at its tip) and returns false,
 * so the clock can sleep.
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
    }
    still(rig, mobile);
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
  still(rig, mobile);
}

/**
 * The pitch every arm rests at when only the leaves in `present` (1 per
 * leaf node, 0 for one taken off) still hang. A balanced arm rests level;
 * take a load off one end and the other end goes down until the drop of
 * its centre of mass below the pivot answers the torque:
 * tan(tip) = torque / (weight x keel). Written into `rig.restPitch`.
 */
export function tipArms(
  rig: Rig,
  mobile: Mobile,
  present: (leaf: number) => boolean
) {
  const n = mobile.nodes.length;
  const weight = new Float64Array(n);
  // Children come after their parents, so walk up from the end.
  for (let i = n - 1; i >= 0; i--) {
    const node = mobile.nodes[i];
    if (!node) continue;
    if (node.kind === "leaf") {
      weight[i] = present(i) ? node.weight : 0;
      continue;
    }
    const length = node.left + node.right;
    const rod = ROD_WEIGHT * length;
    const l = weight[node.leftChild] ?? 0;
    const r = weight[node.rightChild] ?? 0;
    const total = l + r + rod;
    weight[i] = total;
    const torque =
      l * node.left - r * node.right - (rod * (node.right - node.left)) / 2;
    const keel =
      (l * bend(node.left) + r * bend(node.right)) / Math.max(1e-6, total) +
      TIP_KEEL;
    const tip = Math.atan(torque / Math.max(1e-6, total * keel));
    rig.restPitch[i] = Math.abs(tip) < 1e-9 ? 0 : clamp(tip, -MAX_TIP, MAX_TIP);
  }
}

/**
 * A push on a sheet, as a finger gives one: across (vx) swings it and its
 * whole branch, down (vy, positive down) rocks the arm it hangs from, and
 * every arm above it takes a little of both. Rates in radians per second
 * per frame-width per second.
 */
export function push(
  rig: Rig,
  mobile: Mobile,
  leaf: number,
  vx: number,
  vy: number
) {
  let i = leaf;
  let share = 1;
  while (i >= 0) {
    const node = mobile.nodes[i];
    if (!node) break;
    nudge(rig, i, vx * 1.0 * share, vy * 0.12 * share, vx * 0.42 * share);
    const p = node.parent;
    if (p >= 0) {
      // Down on the left end tips the arm's left down: positive pitch.
      rock(rig, mobile, p, -node.side * vy * 0.7 * share);
    }
    share *= 0.7;
    i = p;
  }
}

/**
 * Holds leaf `leaf` in the hand, its middle carried (dx, dy) world units
 * across and down from where it hangs at rest. Across is taken up the
 * branch: the sheet swings on its own wire as far as it will, and what is
 * left swings the wires above it, each about its own anchor, so the sheet
 * follows the hand however short its wire. Down rocks the arm it hangs
 * from, as far as an arm may tip. The rest of the mobile answers through
 * the usual coupling, and `letGo` hands the branch back to the swing with
 * whatever speed the hand gave it, which is the throw. Reads the last
 * `pose`; allocates nothing.
 */
export function grip(
  rig: Rig,
  mobile: Mobile,
  leaf: number,
  dx: number,
  dy: number
) {
  const node = mobile.nodes[leaf];
  if (!node || node.kind !== "leaf") return;
  rig.held = leaf;
  rig.holding.fill(0);
  rig.holdX.fill(0);
  rig.holdZ.fill(0);
  // The sheet's middle, the point in the hand.
  const middle = (rig.hole[leaf * 3 + 1] ?? 0) - node.depth * 0.5;
  let left = dx;
  let i = leaf;
  while (i >= 0 && Math.abs(left) > 1e-4) {
    const at = mobile.nodes[i];
    if (!at) break;
    const lever = Math.max(0.2, (rig.anchor[i * 3 + 1] ?? 0) - middle);
    const angle = clamp(left / lever, -HOLD_SWING, HOLD_SWING);
    // The swing's frame is turned with the parent: undo the turn, so
    // across the screen stays across the screen.
    const turn = at.parent >= 0 ? worldTurn(rig, mobile, at.parent) : 0;
    rig.holding[i] = 1;
    rig.holdZ[i] = Math.cos(turn) * angle;
    rig.holdX[i] = -Math.sin(turn) * angle;
    left -= angle * lever;
    i = at.parent;
  }
  // Every node of the branch is held, even past where the hand reaches,
  // so the wires above stay still while the sheet is carried.
  for (let k = i; k >= 0; k = mobile.nodes[k]?.parent ?? -1) {
    rig.holding[k] = 1;
  }
  const parent = mobile.nodes[node.parent];
  const arm =
    parent?.kind === "arm" ? (node.side < 0 ? parent.left : parent.right) : 0;
  // Down on the left end tips the arm's left down: positive pitch.
  rig.holdPitch =
    arm > 0 ? clamp((-node.side * dy) / arm, -MAX_TIP, MAX_TIP) : 0;
}

/** Lets the held sheet go into the motion, at the speed it has. */
export function letGo(rig: Rig) {
  rig.held = -1;
  rig.holding.fill(0);
  rig.holdPitch = 0;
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
