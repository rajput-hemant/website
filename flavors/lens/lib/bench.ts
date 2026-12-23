/**
 * The optical bench under a project page: a collimated lamp on the left,
 * the image plane on the right, and the project's parts standing between
 * them as thin lenses. Only the elements in the beam bend it. The bench is
 * 1 long; an element's place and focal length are in the same units, the
 * beam's heights in units of its own radius. No DOM, so it is tested alone
 * and drawn the same on the server and in the browser.
 */

/** The bench in millimetres, for the readout. */
export const BENCH_MM = 1000;
/** The beam's radius in bench lengths: how strongly a height bends a ray. */
export const BEAM = 0.05;
/** The rays drawn, as heights across the beam (-1 to 1). */
export const BENCH_RAYS = [-1, -0.6, -0.2, 0.2, 0.6, 1];
/** How far an element may slide either way, in shares of its own slot. */
export const SLIDE = 0.42;
/** Within this many bench lengths of the plane, the image is in focus. */
const SHARP = 0.012;

export type BenchLens = {
  /** Place along the bench, 0 (lamp) to 1 (image plane). */
  x: number;
  /** Focal length, in bench lengths. */
  f: number;
};

export type BenchTrace = {
  /** One polyline per ray: [x, height] from the lamp to the image plane. */
  rays: [number, number][][];
  /** Where the rim rays cross after the last element, if they do on the bench. */
  focus: [number, number] | null;
  /** The blur circle's diameter on the image plane, in beam radii (2 is no focusing at all). */
  spot: number;
  /** Signed distance from the image plane to the focus, bench lengths (+ beyond it); null if none. */
  miss: number | null;
};

/** An element's focal length from its profile: a fuller lens is stronger. */
export const focalLength = (bulge: number) =>
  0.95 + 1.4 * (1 - Math.min(1, Math.max(0, bulge)));

/**
 * Where element `i` of `count` stands, for a `shift` within its slot
 * (-SLIDE to SLIDE): the slots share the bench evenly.
 */
export function placeOf(i: number, count: number, shift: number): number {
  const n = Math.max(1, count);
  const s = Math.min(SLIDE, Math.max(-SLIDE, shift));
  return (i + 0.5 + s) / n;
}

/**
 * Traces the beam through the lenses (in any order) to the image plane:
 * each ray's height `y` and slope `u`, `y += u dx` between elements and
 * `u -= y / f` at each, in bench lengths.
 */
export function traceBench(
  lenses: readonly BenchLens[],
  heights: readonly number[] = BENCH_RAYS
): BenchTrace {
  const sorted = [...lenses].sort((a, b) => a.x - b.x);
  const rays = heights.map((h) => {
    let x = 0;
    let y = h * BEAM;
    let u = 0;
    const points: [number, number][] = [[0, h]];
    for (const lens of sorted) {
      y += u * (lens.x - x);
      x = lens.x;
      u -= y / lens.f;
      points.push([x, y / BEAM]);
    }
    y += u * (1 - x);
    points.push([1, y / BEAM]);
    return { points, slope: u, last: x, lastY: y - u * (1 - x) };
  });

  const ends = rays.map((ray) => ray.points[ray.points.length - 1]?.[1] ?? 0);
  const spot = Math.max(...ends) - Math.min(...ends);

  /* The rim ray (height 1) crossing the axis after the last element. */
  const rim = rays[rays.length - 1];
  let focus: [number, number] | null = null;
  let miss: number | null = null;
  /* Still above the axis after the last element and heading down: a real focus ahead. */
  if (rim && sorted.length > 0 && rim.slope < 0 && rim.lastY > 0) {
    const at = rim.last + rim.lastY / -rim.slope;
    miss = at - 1;
    if (at > rim.last && at <= 1) focus = [at, 0];
  }
  return { rays: rays.map((ray) => ray.points), focus, spot, miss };
}

/** The bench's readout: whether the image is sharp, and if not, by how much. */
export function benchReadout(trace: BenchTrace, inBeam: number): string {
  if (inBeam === 0) return "Nothing in the beam: the light runs straight";
  if (trace.miss === null) return "The beam spreads: no focus on the bench";
  if (Math.abs(trace.miss) <= SHARP) return "In focus on the image plane";
  const mm = Math.round(Math.abs(trace.miss) * BENCH_MM);
  return trace.miss < 0
    ? `Focus ${mm} mm short of the image plane`
    : `Focus ${mm} mm past the image plane`;
}

/** The beam's drawing: a 1000 by 200 box, the axis across its middle. */
export const BENCH_VIEW = { width: 1000, height: 200, radius: 46 };

const n2 = (n: number) => (Math.round(n * 100) / 100).toString();

/** A ray's polyline as an SVG path in BENCH_VIEW. */
export function rayPath(points: readonly [number, number][]): string {
  const { width, height, radius } = BENCH_VIEW;
  return points
    .map(
      ([x, y], i) =>
        `${i ? "L" : "M"}${n2(x * width)} ${n2(height / 2 - y * radius)}`
    )
    .join("");
}
