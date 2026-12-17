import { pt, roundCorners, type Pt } from "./path";
import type { Sign, Unit } from "./sign";

/**
 * The sign in glass, as plain arrays for one buffer geometry (so the same
 * mesh is tested without a GPU). The bench's paper is z = 0; the sign's
 * face stands FACE above it on its supports. A back-bend drops DIP behind
 * the face, runs there painted out, and comes up again; each unit ends in
 * two electrodes, dropped behind the face and lying outward along the
 * bench, their leads to the paper.
 */
export const FACE = 0.44;
export const DIP = 0.19;
/** An electrode's housing: its length, and its girth against the tube. */
export const ELECTRODE_LENGTH = 0.5;
export const ELECTRODE_GIRTH = 1.75;
const WIRE = 0.014;
/** The run from the last drop to an electrode, along the bench. */
const LEAD = 0.16;

/** What each vertex is: glass, painted glass, an electrode, a lead. */
export const KIND = {
  glass: 0,
  paint: 1,
  electrode: 2,
  wire: 3,
} satisfies Record<string, number>;

export type TubeMesh = {
  positions: Float32Array;
  normals: Float32Array;
  /** KIND per vertex. */
  kind: Float32Array;
  /** 0 for the sign's own gas, 1 for a swash's. */
  fill: Float32Array;
  indices: Uint32Array;
};

/**
 * Height under which a point of the tube is behind the face: painted. The
 * paint starts halfway down a drop, as a bender blocks out from the turn:
 * the end of a stroke stays clear and round, and a short stroke (the dot
 * of an i) is not swallowed by the paint at its two turns.
 */
export const BEHIND = FACE - DIP * 0.5;

/**
 * A unit as one 3D line: down from its first electrode to the face, every
 * run in turn (a back-bend dropping behind and coming up), and down to its
 * last electrode. Corners the drop makes are rounded like the rest.
 */
export function unitPath(unit: Unit, bendRadius: number): Pt[] {
  const out: Pt[] = [];
  const xs = unit.runs.flatMap((r) => r.points.map((p) => p.x));
  const mid = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0;
  /** Outward from the unit's middle: where an electrode lies. */
  const outward = (x: number, start: boolean) =>
    x > mid + 1e-6 ? 1 : x < mid - 1e-6 ? -1 : start ? -1 : 1;
  const add = (p: Pt) => {
    const last = out[out.length - 1];
    if (
      last &&
      Math.abs(last.x - p.x) + Math.abs(last.y - p.y) + Math.abs(last.z - p.z) <
        1e-6
    )
      return;
    out.push(p);
  };
  unit.runs.forEach((run, i) => {
    const first = run.points[0];
    const last = run.points[run.points.length - 1];
    if (!first || !last) return;
    if (i === 0) {
      add(pt(first.x + outward(first.x, true) * LEAD, first.y, FACE - DIP));
      add(pt(first.x, first.y, FACE - DIP));
    }
    if (run.lit) {
      for (const p of run.points) add(pt(p.x, p.y, FACE));
    } else {
      add(pt(first.x, first.y, FACE));
      add(pt(first.x, first.y, FACE - DIP));
      add(pt(last.x, last.y, FACE - DIP));
      add(pt(last.x, last.y, FACE));
    }
    if (i === unit.runs.length - 1) {
      add(pt(last.x, last.y, FACE - DIP));
      add(pt(last.x + outward(last.x, false) * LEAD, last.y, FACE - DIP));
    }
  });
  return roundCorners(out, bendRadius);
}

class Builder {
  positions: number[] = [];
  normals: number[] = [];
  kind: number[] = [];
  fill: number[] = [];
  indices: number[] = [];

  vertex(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    kind: number,
    fill: number
  ) {
    this.positions.push(x, y, z);
    this.normals.push(nx, ny, nz);
    this.kind.push(kind);
    this.fill.push(fill);
    return this.positions.length / 3 - 1;
  }

  /** Quads between consecutive rings of `radial` vertices from `base`. */
  stitch(base: number, rings: number, radial: number) {
    for (let i = 0; i < rings - 1; i++) {
      for (let j = 0; j < radial; j++) {
        const a = base + i * radial + j;
        const b = base + i * radial + ((j + 1) % radial);
        const c = a + radial;
        const d = b + radial;
        this.indices.push(a, c, b, b, c, d);
      }
    }
  }

  mesh(): TubeMesh {
    return {
      positions: new Float32Array(this.positions),
      normals: new Float32Array(this.normals),
      kind: new Float32Array(this.kind),
      fill: new Float32Array(this.fill),
      indices: new Uint32Array(this.indices),
    };
  }
}

/**
 * A tube of radius r along `points`, its frame carried along by parallel
 * transport so it never twists. `kindOf` says what each ring is.
 */
function tube(
  b: Builder,
  points: readonly Pt[],
  r: number,
  radial: number,
  fill: number,
  kindOf: (p: Pt) => number
) {
  const n = points.length;
  if (n < 2) return;
  const base = b.positions.length / 3;
  // A first normal: any direction square to the first tangent.
  let nx = 0;
  let ny = 0;
  let nz = 1;
  let px = 0;
  let py = 0;
  let pz = 0;
  for (let i = 0; i < n; i++) {
    const p = points[i];
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(n - 1, i + 1)];
    if (!p || !prev || !next) return;
    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    let tz = next.z - prev.z;
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl;
    ty /= tl;
    tz /= tl;
    if (i === 0) {
      // Start from whichever axis is least along the tangent.
      const ax = Math.abs(tx) < 0.9 ? 1 : 0;
      const ay = ax ? 0 : 1;
      nx = ax - tx * (ax * tx + ay * ty);
      ny = ay - ty * (ax * tx + ay * ty);
      nz = -tz * (ax * tx + ay * ty);
    } else {
      // Carry the last normal over, squared to the new tangent.
      const d = nx * tx + ny * ty + nz * tz;
      nx -= d * tx;
      ny -= d * ty;
      nz -= d * tz;
    }
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl;
    ny /= nl;
    nz /= nl;
    // Binormal: tangent x normal.
    px = ty * nz - tz * ny;
    py = tz * nx - tx * nz;
    pz = tx * ny - ty * nx;
    const kind = kindOf(p);
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const ox = nx * c + px * s;
      const oy = ny * c + py * s;
      const oz = nz * c + pz * s;
      b.vertex(
        p.x + ox * r,
        p.y + oy * r,
        p.z + oz * r,
        ox,
        oy,
        oz,
        kind,
        fill
      );
    }
  }
  b.stitch(base, n, radial);
}

/**
 * An electrode's housing: a glass jacket lying along the bench from
 * (x, y, z), outward the way `dir` says (+1 or -1 along x), shouldered
 * from the tube's girth to its own and round at the foot; its lead runs
 * on to the paper.
 */
function electrode(
  b: Builder,
  x: number,
  y: number,
  z: number,
  dir: number,
  r: number,
  radial: number,
  fill: number
) {
  const R = r * ELECTRODE_GIRTH;
  const L = ELECTRODE_LENGTH;
  // The profile along the axis: [distance from the neck, radius].
  const profile: [number, number][] = [
    [0, r],
    [0.03, r * 1.05],
    [0.07, R * 0.92],
    [0.1, R],
    [L - R * 0.6, R],
    [L - R * 0.25, R * 0.8],
    [L, R * 0.25],
  ];
  const base = b.positions.length / 3;
  profile.forEach(([along, radius], i) => {
    const prev = profile[Math.max(0, i - 1)];
    const next = profile[Math.min(profile.length - 1, i + 1)];
    const dr = (next?.[1] ?? radius) - (prev?.[1] ?? radius);
    const da = (next?.[0] ?? along) - (prev?.[0] ?? along);
    // The outward normal of the profile, leaning with its slope.
    const len = Math.hypot(dr, da) || 1;
    const out = da / len;
    const back = -dr / len;
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      b.vertex(
        x + dir * along,
        y + c * radius,
        z + s * radius,
        dir * back,
        c * out,
        s * out,
        KIND.electrode,
        fill
      );
    }
  });
  b.stitch(base, profile.length, radial);
  // The lead: from the foot down to the paper, and a little way along it.
  const foot = x + dir * L;
  tube(
    b,
    roundCorners(
      [
        pt(foot - dir * 0.01, y, z),
        pt(foot + dir * 0.12, y, z),
        pt(foot + dir * 0.2, y, WIRE),
        pt(foot + dir * 0.55, y - 0.1, WIRE),
      ],
      0.06
    ),
    WIRE,
    5,
    fill,
    () => KIND.wire
  );
}

/** The whole sign as one mesh: every unit's tube, electrodes and leads. */
export function tubeMesh(sign: Sign, radial = 12): TubeMesh {
  const b = new Builder();
  const bendRadius = Math.max(sign.radius * 2.2, 0.08);
  sign.units.forEach((unit) => {
    const fill = unit.role === "swash" ? 1 : 0;
    const path = unitPath(unit, bendRadius);
    tube(b, path, sign.radius, radial, fill, (p) =>
      p.z < BEHIND ? KIND.paint : KIND.glass
    );
    const ends: [Pt | undefined, Pt | undefined][] = [
      [path[0], path[1]],
      [path[path.length - 1], path[path.length - 2]],
    ];
    for (const [end, inner] of ends) {
      if (!end || !inner) continue;
      const dir = end.x >= inner.x ? 1 : -1;
      electrode(b, end.x, end.y, end.z, dir, sign.radius, radial, fill);
    }
  });
  return b.mesh();
}
