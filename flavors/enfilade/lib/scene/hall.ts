import { FORMS, type Form, type Material, type Side } from "../gallery";

/**
 * The building, in metres: a straight run of equal bays, each opening into
 * the next through a centred doorway, so the whole show reads down one
 * axis (an enfilade). One work stands in each bay against alternating
 * walls. No three.js here: the drawn plates and the 3D rooms share it.
 */
export const HALL = {
  /** Length of a bay along the axis. */
  bay: 8,
  width: 7.2,
  height: 4.4,
  door: { width: 3, height: 3.3 },
  plinth: { width: 0.72, height: 1 },
  /** How far off the axis each work stands. */
  offset: 1.55,
  /** How far behind its bay's centre each work stands. */
  setBack: 1.1,
  /** How high the walls stand in the plan, cut down so every bay reads from above. */
  planWall: 1.6,
};

export type Vec3 = readonly [number, number, number];

export type Vantage = {
  position: Vec3;
  target: Vec3;
  fov: number;
};

/** The frame each vantage is composed for: a 16:10 window. */
export const COMPOSED_ASPECT = 16 / 10;

/**
 * A vantage's vertical field of view in a frame of `aspect`. Wider frames
 * keep the composed height; narrower ones open the lens until the composed
 * width fits again, so a phone or a tall figure loses nothing at the sides.
 */
export function fitFov(fov: number, aspect: number): number {
  if (!(aspect > 0) || aspect >= COMPOSED_ASPECT) return fov;
  const half = (fov * Math.PI) / 360;
  const opened = Math.atan((Math.tan(half) * COMPOSED_ASPECT) / aspect);
  return Math.min(100, (opened * 360) / Math.PI);
}

/** The centre of bay `i` (from 0) on the axis; the hall runs toward -z. */
export const bayCentre = (i: number) => -i * HALL.bay;

/** Where work `n` (from 1) stands on the floor. */
export function plinthAt(n: number, side: Side): { x: number; z: number } {
  return { x: side * HALL.offset, z: bayCentre(n - 1) - HALL.setBack };
}

/**
 * Where the visitor stands for each kind of view. The entrance looks down
 * the axis through every doorway; a work is seen from three quarters, from
 * the other side of its bay, at eye height; the exit looks back the way you
 * came; the plan is a cutaway from above; the empty bay is one past the end.
 */
export type Station =
  | { kind: "entrance" }
  /** The home page's wide hero: the enfilade large, receding in the right half. */
  | { kind: "foyer" }
  | { kind: "work"; n: number; side: Side }
  | { kind: "exit"; bays: number }
  | { kind: "plan"; bays: number }
  | { kind: "empty"; bays: number }
  | {
      kind: "orbit";
      n: number;
      side: Side;
      /** Around the plinth, in radians: 0 faces the work square on, plus walks toward the door. */
      angle: number;
      /** How far the work sits right of the frame's centre, in metres at the work. */
      lean?: number | undefined;
    };

const EYE = 1.58;

/**
 * The circle a visitor walks around one work: close, at eye height, and only
 * on the open side of the bay, so the camera never passes through a wall.
 * The near partition stands 2.9 m behind a work and the doorway 5.1 m in front.
 */
export const ORBIT = { radius: 3.3, min: -0.75, max: 1.1 };

export const clampAngle = (angle: number) =>
  Math.min(ORBIT.max, Math.max(ORBIT.min, angle));

/**
 * The numbered guide stops on the floor around a work, as angles: one per
 * stop, spread evenly over the walkable arc from the doorway side round to
 * the far side, so the first stop is where a visitor comes in. The stops
 * hold back from both ends of the arc, so from the first stop there is
 * still a quarter of the walk toward the doorway: a first drag either way
 * moves the room.
 */
export function guideAngles(count: number): number[] {
  if (count <= 0) return [];
  if (count === 1) return [0.25];
  const from = ORBIT.max * 0.6;
  const to = ORBIT.min * 0.86;
  return Array.from(
    { length: count },
    (_, i) => from + ((to - from) * i) / (count - 1)
  );
}

/**
 * The orbit vantage written into `out` (no allocation): the eye on the
 * circle at `angle`, looking at the work's middle, the aim pushed left by
 * `lean` so the work stands right of centre and the wall text has the left.
 */
export function orbitInto(
  n: number,
  side: Side,
  angle: number,
  lean: number,
  out: Eye
): Eye {
  const { x, z } = plinthAt(n, side);
  const a = clampAngle(angle);
  const px = x - side * ORBIT.radius * Math.cos(a);
  const pz = z + ORBIT.radius * Math.sin(a);
  // The view's right, on the floor: forward (fx, fz) turned a quarter.
  const fx = (x - px) / ORBIT.radius;
  const fz = (z - pz) / ORBIT.radius;
  out.position[0] = px;
  out.position[1] = EYE - 0.1;
  out.position[2] = pz;
  out.target[0] = x + fz * lean;
  out.target[1] = HALL.plinth.height + 0.5;
  out.target[2] = z - fx * lean;
  out.fov = 52;
  return out;
}

export function vantage(station: Station): Vantage {
  switch (station.kind) {
    case "entrance":
      // At the door, just right of the axis and turned a little left, as
      // the foyer is: the first work stands whole and lit left of centre,
      // clear of the intro in the left third, and the line of doorways
      // recedes on the right with the second work whole in the first
      // reveal, not sliced by its jamb. The eye stands a little low and
      // tips down a touch, so the first plinth's foot sits clear of the
      // walk's controls along the bottom of the window.
      return {
        position: [0.55, 1.32, HALL.bay / 2 + 1.1],
        target: [-14, 0.1, -40],
        fov: 36,
      };
    case "foyer":
      // From the first bay, right of the axis, turned left: the line of
      // doorways recedes in the right half of a wide frame, large, and the
      // left half (behind the name) is the left wall running away, so no
      // beam or plinth stands behind the type. The first work is behind
      // the shoulder; the second stands nearest, then the rest in line.
      // The eye stands just right of the axis, near enough to it that the
      // second work (the ring) is seen whole through the first doorway,
      // with the doorway's right reveal framing it at the edge of the frame
      // rather than slicing it.
      return {
        position: [0.6, EYE, 1],
        target: [-9, 1.5, -40],
        fov: 30,
      };
    case "work": {
      const { x, z } = plinthAt(station.n, station.side);
      const s = station.side;
      // From across the bay, slightly forward, so the work sits off centre
      // toward its wall and the label side of the frame stays open.
      return {
        position: [-s * 1.1, EYE, z + 4.9],
        target: [x - s * 0.32, 1.2, z - 0.2],
        fov: 37,
      };
    }
    case "exit": {
      // From just inside the last bay, turned a little toward the left
      // wall, so the line of doorways runs off toward the right of the
      // frame, clear of the closing panel.
      const last = bayCentre(Math.max(0, station.bays - 1));
      return {
        position: [0.25, EYE + 0.12, last + 0.6],
        target: [9, 1.42, 40],
        fov: 40,
      };
    }
    case "plan": {
      const mid = bayCentre((Math.max(1, station.bays) - 1) / 2);
      const span = Math.max(1, station.bays) * HALL.bay;
      return {
        position: [span * 0.33, span * 0.8, mid + span * 0.13],
        target: [0, -0.6, mid],
        fov: 34,
      };
    }
    case "empty": {
      const z = bayCentre(station.bays) - HALL.setBack;
      return {
        position: [-1.2, EYE, z + 4.2],
        target: [0.4, 1, z],
        fov: 38,
      };
    }
    case "orbit":
      return orbitInto(
        station.n,
        station.side,
        station.angle,
        station.lean ?? 0,
        { position: [0, 0, 0], target: [0, 0, 0], fov: 40 }
      );
  }
}

/** A vantage the walk writes into in place, so a moving camera allocates nothing. */
export type Eye = {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
};

export const eyeAt = (v: Vantage): Eye => ({
  position: [v.position[0], v.position[1], v.position[2]],
  target: [v.target[0], v.target[1], v.target[2]],
  fov: v.fov,
});

/** Copies `v` into `out`; returns `out`. */
export function copyEye(out: Eye, v: Vantage): Eye {
  out.position[0] = v.position[0];
  out.position[1] = v.position[1];
  out.position[2] = v.position[2];
  out.target[0] = v.target[0];
  out.target[1] = v.target[1];
  out.target[2] = v.target[2];
  out.fov = v.fov;
  return out;
}

const mix = (p: number, q: number, k: number) => p + (q - p) * k;

/**
 * A point on the walk between two vantages, `t` from 0 to 1 already eased,
 * written into `out`. The eye dips a little mid-walk, the way a step does,
 * and the target leads the position, so the turn starts before the feet.
 */
export function walkPoint(a: Vantage, b: Vantage, t: number, out: Eye): Eye {
  const lead = Math.min(1, t * 1.25);
  // A visitor's gait: the eye rises and falls a couple of centimetres a
  // step, about 0.75 m a stride, inside the dip of the whole walk.
  const distance = Math.hypot(
    b.position[0] - a.position[0],
    b.position[2] - a.position[2]
  );
  const steps = Math.max(2, Math.round(distance / 0.75));
  const bob =
    Math.abs(Math.sin(Math.PI * steps * t)) * 0.022 * Math.sin(Math.PI * t);
  const dip = Math.sin(Math.PI * t) * 0.06 + bob;
  out.position[0] = mix(a.position[0], b.position[0], t);
  out.position[1] = mix(a.position[1], b.position[1], t) - dip;
  out.position[2] = mix(a.position[2], b.position[2], t);
  out.target[0] = mix(a.target[0], b.target[0], lead);
  out.target[1] = mix(a.target[1], b.target[1], lead);
  out.target[2] = mix(a.target[2], b.target[2], lead);
  out.fov = mix(a.fov, b.fov, t);
  return out;
}

/** {@link walkPoint} into a fresh vantage. */
export const between = (a: Vantage, b: Vantage, t: number): Vantage =>
  walkPoint(a, b, t, eyeAt(a));

/** The docent's ease: slow to leave, slow to arrive. */
export const walkEase = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
};

/** How long a walk takes, from how far it goes: 0.9s across a bay, at most 2.4s. */
export function walkSeconds(a: Vantage, b: Vantage): number {
  const d = Math.hypot(
    b.position[0] - a.position[0],
    b.position[1] - a.position[1],
    b.position[2] - a.position[2]
  );
  return Math.min(2.4, 0.9 + d * 0.06);
}

/*
 * The plan: what the scene needs to build the works, carried on the slot as
 * `data-scene-board`. Five characters a work: form, material, then the
 * height, notch and patina digits.
 * `<focus>:<works>`, focus 0 for none.
 */
const FORM_CODES: Record<Form, string> = {
  monolith: "m",
  ring: "r",
  stack: "s",
  arch: "a",
  orb: "o",
  fold: "f",
  colonnade: "c",
  lintel: "l",
  slab: "b",
};

const MATERIAL_CODES: Record<Material, string> = {
  bronze: "b",
  plaster: "p",
  frame: "f",
  basalt: "k",
};

const MATERIALS: readonly Material[] = ["bronze", "plaster", "frame", "basalt"];

const formByCode = new Map(FORMS.map((form) => [FORM_CODES[form], form]));
const materialByCode = new Map(
  MATERIALS.map((material) => [MATERIAL_CODES[material], material])
);

export type PlanWork = {
  form: Form;
  material: Material;
  /** Height digit, 4 to 9 (`heightFor`). */
  height: number;
  /** Notches on the plinth, one per tool, 0 to 9. */
  tools: number;
  /** Patina digit, 0 (newest) to 9 (oldest). */
  patina: number;
};

/** The plan's part of an exhibit: what the rooms and the plates build. */
export const planWork = (w: PlanWork): PlanWork => ({
  form: w.form,
  material: w.material,
  height: w.height,
  tools: w.tools,
  patina: w.patina,
});

const digit = (n: number, lo: number) =>
  String(Math.max(lo, Math.min(9, Math.round(n))));

export type Plan = { focus: number; works: PlanWork[] };

export function encodePlan(plan: Plan): string {
  const works = plan.works
    .map(
      (w) =>
        `${FORM_CODES[w.form]}${MATERIAL_CODES[w.material]}${digit(w.height, 1)}${digit(w.tools, 0)}${digit(w.patina, 0)}`
    )
    .join("");
  return `${plan.focus}:${works}`;
}

/** Reads a plan back; anything malformed is an empty hall. */
export function parsePlan(value: string | null): Plan {
  const match = /^(\d{1,2}):((?:[a-z]{2}\d{3}){0,40})$/.exec(value ?? "");
  if (!match) return { focus: 0, works: [] };
  const works: PlanWork[] = [];
  const body = match[2] ?? "";
  for (let i = 0; i + 5 <= body.length; i += 5) {
    const form = formByCode.get(body.charAt(i));
    const material = materialByCode.get(body.charAt(i + 1));
    if (!form || !material) return { focus: 0, works: [] };
    works.push({
      form,
      material,
      height: Number(body.charAt(i + 2)),
      tools: Number(body.charAt(i + 3)),
      patina: Number(body.charAt(i + 4)),
    });
  }
  const focus = Number(match[1]);
  return { focus: focus <= works.length ? focus : 0, works };
}

/** A label's `data-scene-item`, so pointing at it lights its work. */
export const workItem = (n: number) => `work:${n}`;

/** The work a hovered item names, or null. */
export function workOf(item: string | null): number | null {
  const n = Number(/^work:(\d{1,2})$/.exec(item ?? "")?.[1] ?? 0);
  return n >= 1 ? n : null;
}
