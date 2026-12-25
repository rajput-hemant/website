/**
 * The About page's tuning pendulum as a form, in rem (the stage's CSS is
 * set in rem, so the drawn pendulum sits on the page's notches): the live
 * scene builds its geometry from these numbers, and the drawn poster
 * projects the same parts with the same view, so the hand-over between
 * them changes the engraving's texture and nothing else.
 *
 * A brass cock screwed to the card with a steel pin, the suspension block,
 * the steel rod, and the turned brass bob (a collar, a cone, a bead, the
 * drum, a bead, a cone) with its knurled rating nut under it on the rod's
 * threaded tail. The pivot is the origin; y is up, z towards the reader.
 */
export const PENDULUM = {
  /** The pivot below the stage's top edge. */
  pivot: 2,
  bracket: { width: 7, height: 0.75, depth: 1.75 },
  /** The two screw heads holding the cock, either side of the pivot. */
  screw: { x: 2.7, r: 0.26 },
  pin: { r: 0.3125, length: 2.25 },
  /** The suspension block the rod hangs from, under the pin. */
  block: { width: 0.6, height: 0.95, depth: 0.55 },
  rod: { r: 0.11, reach: 0.96 },
  /** The drum's radius and height; its beads stand a little proud. */
  bob: { r: 2, height: 3.3, bead: 2.125, beadHeight: 0.3, cone: 0.55 },
  /** The cones' narrow end. */
  neck: 1.3,
  collar: { r: 0.38, height: 0.45 },
  nut: { r: 0.62, height: 0.5 },
  tail: { r: 0.13, length: 0.55 },
  /** The card the shadow falls on, behind the pivot, and the lamp. */
  ground: -2.4,
  lamp: { x: 0.22, y: -0.3, z: -1 },
  /** The camera's lean: a little from above and from the right. */
  pitch: (12 * Math.PI) / 180,
  yaw: (20 * Math.PI) / 180,
  fov: 12,
};

type V3 = readonly [number, number, number];
export type Pt = { x: number; y: number };

const cy = Math.cos(PENDULUM.yaw);
const sy = Math.sin(PENDULUM.yaw);
const cp = Math.cos(PENDULUM.pitch);
const sp = Math.sin(PENDULUM.pitch);
/** The view's right and up, as the live camera has them (its fov is narrow enough to draw flat). */
const RIGHT: V3 = [cy, 0, -sy];
const UP: V3 = [-sy * sp, cp, -cy * sp];

const r3 = (n: number) => Math.round(n * 1000) / 1000;

/**
 * A point of the pendulum on the stage, in rem from the pivot, x right and
 * y down. The live rod is stretched by 1 / cos(pitch) so a bob `d` rem
 * down the page is drawn `d` rem down; `stretch` does the same here.
 */
export function onStage([x, y, z]: V3): Pt {
  return {
    x: r3(x * RIGHT[0] + y * RIGHT[1] + z * RIGHT[2]),
    y: r3(-(x * UP[0] + y * UP[1] + z * UP[2])),
  };
}

export const STRETCH = 1 / cp;

/** Where a point falls on the card behind, along the lamp (the scene's shadow matrix). */
export function onCard([x, y, z]: V3): V3 {
  const { lamp, ground } = PENDULUM;
  return [
    x - (lamp.x / lamp.z) * (z - ground),
    y - (lamp.y / lamp.z) * (z - ground),
    ground,
  ];
}

const f = (n: number) => r3(n).toString();

/** One turned band of the bob: its outline, its top, and its engraved lines. */
export type Band = {
  /** The band's outline: sides, front arc below, front arc above. */
  outline: string;
  /** The face on top, seen a little from above, when it shows. */
  top: string | null;
  /** Lines along the turning, on the shaded side. */
  lines: string;
  steel: boolean;
};

/**
 * A frustum of radius `rTop` over `rBottom`, `height` tall, centred `y0`
 * rem above the drawing's origin, seen from the view's pitch (a turning
 * looks the same from any bearing, so the yaw is not needed).
 */
function band(
  rTop: number,
  rBottom: number,
  height: number,
  y0: number,
  steel: boolean,
  lines: number,
  showTop: boolean
): Band {
  const yTop = -(y0 + height / 2) * cp;
  const yBottom = -(y0 - height / 2) * cp;
  const eTop = rTop * sp;
  const eBottom = rBottom * sp;
  const outline =
    `M${f(-rTop)} ${f(yTop)}L${f(-rBottom)} ${f(yBottom)}` +
    `A${f(rBottom)} ${f(eBottom)} 0 0 0 ${f(rBottom)} ${f(yBottom)}` +
    `L${f(rTop)} ${f(yTop)}` +
    `A${f(rTop)} ${f(eTop)} 0 0 1 ${f(-rTop)} ${f(yTop)}Z`;
  const top = showTop
    ? `M${f(-rTop)} ${f(yTop)}A${f(rTop)} ${f(eTop)} 0 1 0 ${f(rTop)} ${f(yTop)}A${f(rTop)} ${f(eTop)} 0 1 0 ${f(-rTop)} ${f(yTop)}Z`
    : null;
  // A line every so far round the turning, on the side away from the key
  // light (upper left), as the live metal is cut.
  let d = "";
  for (let k = 1; k < lines; k++) {
    const a = (k / lines) * Math.PI;
    const c = -Math.cos(a);
    if (c < -0.15) continue;
    const s = Math.sin(a);
    d += `M${f(c * rTop)} ${f(yTop + s * eTop)}L${f(c * rBottom)} ${f(yBottom + s * eBottom)}`;
  }
  return { outline, top, lines: d, steel };
}

/**
 * The turned bob and its nut, centred on the bob: bands drawn lowest
 * first, so each one above stands over the face of the one below.
 */
export function bobBands(): Band[] {
  const { bob, neck, collar, nut, tail } = PENDULUM;
  const half = bob.height / 2;
  const beadY = half + bob.beadHeight / 2;
  const coneY = half + bob.beadHeight + bob.cone / 2;
  const top = half + bob.beadHeight + bob.cone;
  const lines = (r: number) => Math.max(3, Math.round((Math.PI * r) / 0.3));
  return [
    band(
      tail.r,
      tail.r,
      tail.length,
      -top - nut.height - tail.length / 2,
      true,
      3,
      false
    ),
    band(nut.r, nut.r, nut.height, -top - nut.height / 2, true, 13, false),
    band(bob.r, neck, bob.cone, -coneY, false, lines(bob.r), false),
    band(
      bob.bead,
      bob.bead,
      bob.beadHeight,
      -beadY,
      false,
      lines(bob.bead),
      false
    ),
    band(bob.r, bob.r, bob.height, 0, false, lines(bob.r), false),
    band(
      bob.bead,
      bob.bead,
      bob.beadHeight,
      beadY,
      false,
      lines(bob.bead),
      true
    ),
    band(neck, bob.r, bob.cone, coneY, false, lines(bob.r), true),
    band(
      collar.r,
      collar.r,
      collar.height,
      top + collar.height / 2,
      false,
      4,
      true
    ),
  ];
}

const poly = (pts: readonly Pt[]) =>
  `M${pts.map((p) => `${f(p.x)} ${f(p.y)}`).join("L")}Z`;

/** A box's faces the view sees (front, right side, top), as closed paths. */
function boxFaces(
  w: number,
  h: number,
  d: number,
  [ox, oy, oz]: V3,
  to: (p: V3) => Pt = onStage
): { front: string; side: string; top: string } {
  const x0 = ox - w / 2;
  const x1 = ox + w / 2;
  const y0 = oy - h / 2;
  const y1 = oy + h / 2;
  const z0 = oz - d / 2;
  const z1 = oz + d / 2;
  const at = (x: number, y: number, z: number) => to([x, y, z]);
  return {
    front: poly([
      at(x0, y1, z1),
      at(x1, y1, z1),
      at(x1, y0, z1),
      at(x0, y0, z1),
    ]),
    side: poly([
      at(x1, y1, z1),
      at(x1, y1, z0),
      at(x1, y0, z0),
      at(x1, y0, z1),
    ]),
    top: poly([at(x0, y1, z0), at(x1, y1, z0), at(x1, y1, z1), at(x0, y1, z1)]),
  };
}

/** The still parts at the pivot: the cock and its shadow, its screws and the pin. */
export function bracketDrawing() {
  const { bracket, screw, pin } = PENDULUM;
  const centre: V3 = [0, bracket.height / 2, 0];
  const faces = boxFaces(bracket.width, bracket.height, bracket.depth, centre);
  const shade = boxFaces(
    bracket.width,
    bracket.height,
    bracket.depth,
    centre,
    (p) => onStage(onCard(p))
  );
  // A screw head is a disc on the cock's face: seen turned by the yaw.
  const screws = [-1, 1].map((side) => {
    const c = onStage([
      side * screw.x,
      bracket.height / 2,
      bracket.depth / 2 + 0.06,
    ]);
    return { ...c, rx: r3(screw.r * cy), ry: r3(screw.r * cp) };
  });
  const near = onStage([0, 0, pin.length / 2]);
  const far = onStage([0, 0, bracket.depth / 2]);
  return {
    ...faces,
    shadow: [shade.front, shade.side, shade.top],
    screws,
    pin: {
      x: near.x,
      y: near.y,
      rx: r3(pin.r * cy),
      ry: r3(pin.r * cp),
      body: `M${f(far.x)} ${f(far.y - pin.r)}L${f(near.x)} ${f(near.y - pin.r)}L${f(near.x)} ${f(near.y + pin.r)}L${f(far.x)} ${f(far.y + pin.r)}Z`,
    },
  };
}

/** The suspension block under the pin, which swings with the rod. */
export function blockDrawing() {
  const { block } = PENDULUM;
  return boxFaces(block.width, block.height, block.depth, [
    0,
    -block.height / 2 + 0.2,
    0,
  ]);
}

/**
 * The bob's shadow on the card, from the bob's centre: the scene casts a
 * cylinder as wide as the beads and as tall as the bob with its nut, so
 * this is its outline, carried down and to the right along the lamp.
 */
export function bobShadow(): { path: string; dx: number; dy: number } {
  const { bob, nut } = PENDULUM;
  const reach = bob.height / 2 + bob.beadHeight + bob.cone + nut.height;
  const r = bob.bead;
  const off = onStage(onCard([0, 0, 0]));
  const e = r * sp;
  const yTop = -reach * cp;
  const yBottom = reach * cp;
  return {
    path:
      `M${f(-r)} ${f(yTop)}L${f(-r)} ${f(yBottom)}A${f(r)} ${f(e)} 0 0 0 ${f(r)} ${f(yBottom)}` +
      `L${f(r)} ${f(yTop)}A${f(r)} ${f(e)} 0 0 0 ${f(-r)} ${f(yTop)}Z`,
    dx: off.x,
    dy: off.y,
  };
}
