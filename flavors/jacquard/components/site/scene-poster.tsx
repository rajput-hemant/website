import { facingLight } from "@/flavors/jacquard/lib/scene/light";
import {
  cellAt,
  poses,
  scrollWoven,
  type SceneRoute,
  type Weave,
} from "@/flavors/jacquard/lib/scene/poses";
import {
  affineFrom,
  POSTER_STRIPS,
  posterFrame,
  type Point,
  type PosterFrame,
} from "@/flavors/jacquard/lib/scene/projection";

/** Loom-state colours: greige weft, charcoal warp, the madder label. */
const WEFT = "#cdccc4";
const WARP = "#2b2e33";
const LABEL = "#b8393f";
/** The shuttle and the heddle frames, walnut as in the live loom. */
const WALNUT = "#8a5e3b";
/** How far below the fell the heddle frame's top bar rides, in cloth heights. */
const HEDDLE_DROP = 0.135;
/** The yarns, spun brighter than the page's dyes, as the live cloth has them. */
const YARNS = ["#4a66b3", "#b8393f", "#cfa634", "#8a5e3b", "#77519e"];

/** The sewn label's rectangle in the cloth's uv space (down from the rod). */
export const LABEL_UV = { x: 0.62, y: 0.885, w: 0.26, h: 0.055 };

/** The raised cells of one repeat in one yarn (or all, for loom state), as one path in cell units. */
function raisedPath(weave: Weave, kind: number | null) {
  let d = "";
  for (let y = 0; y < weave.h; y++) {
    for (let x = 0; x < weave.w; x++) {
      const id = cellAt(weave, x, y);
      if (id < 0) continue;
      if (kind !== null && (weave.kinds[id] ?? 0) !== kind) continue;
      d += `M${x + 0.1} ${y}h.8v1h-.8z`;
    }
  }
  return d;
}

/**
 * The night light, as the poster's tint: the live cloth's light on a
 * viewer-facing surface, multiplied in linear light (an SVG filter's default
 * space) so the hand-off to the canvas is seamless. Dark theme only.
 */
const NIGHT = facingLight("dark");
const NIGHT_MATRIX = [
  [NIGHT[0], 0, 0],
  [0, NIGHT[1], 0],
  [0, 0, NIGHT[2]],
]
  .map((row) => `${row.map((v) => v.toFixed(4)).join(" ")} 0 0`)
  .concat("0 0 0 1 0")
  .join(" ");
const NIGHT_CLASS = "dark:[filter:url(#jq-poster-night)]";

/** Pushes a triangle's corners out from its centre a touch, so strips overlap and no seam shows. */
function grow(points: readonly [Point, Point, Point]): string {
  const cx = (points[0][0] + points[1][0] + points[2][0]) / 3;
  const cy = (points[0][1] + points[1][1] + points[2][1]) / 3;
  return points
    .map(
      ([x, y]) =>
        `${(cx + (x - cx) * 1.03).toFixed(4)},${(cy + (y - cy) * 1.03).toFixed(4)}`
    )
    .join(" ");
}

/** A point on the projected cloth at uv `(u, v)`, interpolated between columns. */
function onCloth(columns: PosterFrame["columns"], u: number, v: number): Point {
  const x = u * (columns.length - 1);
  const i = Math.min(columns.length - 2, Math.max(0, Math.floor(x)));
  const f = x - i;
  const a = columns[i];
  const b = columns[i + 1];
  if (!a || !b) return [0, 0];
  const lerp = (p: Point, q: Point, t: number): Point => [
    p[0] + (q[0] - p[0]) * t,
    p[1] + (q[1] - p[1]) * t,
  ];
  return lerp(lerp(a.top, b.top, f), lerp(a.hem, b.hem, f), v);
}

/**
 * A rod across the projected cloth at height `v`, following the drape column
 * by column, and running on past the edges by `over` cloth widths left and
 * right (the shuttle's point, the heddle frame's ends).
 */
function acrossCloth(
  columns: PosterFrame["columns"],
  v: number,
  over: readonly [number, number]
) {
  const points = columns.map((col): Point => [
    col.top[0] + (col.hem[0] - col.top[0]) * v,
    col.top[1] + (col.hem[1] - col.top[1]) * v,
  ]);
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return "";
  const dx = last[0] - first[0];
  const dy = last[1] - first[1];
  const line: Point[] = [
    [first[0] - dx * over[0], first[1] - dy * over[0]],
    ...points,
    [last[0] + dx * over[1], last[1] + dy * over[1]],
  ];
  return line
    .map(([x, y], k) => `${k ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join("");
}

/** The broken end's path: down the empty column from the rod, then a slack curl. */
function snappedEnd(columns: PosterFrame["columns"], u: number) {
  const [x0, y0] = onCloth(columns, u, 0);
  const [x1, y1] = onCloth(columns, u, 0.5);
  const [x2, y2] = onCloth(columns, u, 0.66);
  const f = (n: number) => n.toFixed(1);
  return `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}Q${f(x2 + 9)} ${f((y1 + y2) / 2)} ${f(x2 - 4)} ${f(y2)}`;
}

/**
 * The cloth drawn flat, in the live cloth's own projection: the same yaw,
 * rod overhang and hem, so the poster and the canvas line up when one hands
 * over to the other. The weave is drawn once in the cloth's uv space and
 * mapped onto the projected surface strip by strip, two triangles each.
 * It is the poster until the canvas is ready, and the whole scene without
 * WebGL, with the 3D preference off, or on low power.
 */
export function ScenePoster({
  route,
  weave,
  aspect = 5 / 6,
  whole = false,
}: {
  route: SceneRoute;
  weave: Weave;
  /** The slot's width over height, when the slot is not 5:6. */
  aspect?: number;
  /**
   * The finished cloth with no night tint, for paper: a second poster on
   * the page, so its ids carry their own suffix.
   */
  whole?: boolean;
}) {
  const pose = poses[route];
  const frame = posterFrame(route, aspect);
  const id = `jq-poster-${route}${whole ? "-print" : ""}`;
  const tileW = 1 / pose.repeat[0];
  const tileH = 1 / pose.repeat[1];
  const across = weave.w * pose.repeat[0];
  const broken = pose.broken ? Math.floor(weave.w * 0.55) : -1;

  // A cloth woven by reading opens on the loom: woven to its first tenth,
  // bare warp below the fell, as the live cloth is at the top of the page.
  // With motion off the live cloth is whole, so the poster is too.
  const fell =
    pose.scrolled && !whole ? scrollWoven(0, weave.h * pose.repeat[1]) : 1;

  // The live cloth discards the broken column; the poster masks it out.
  const mask = broken >= 0 ? `url(#${id}-broken)` : undefined;
  const woven = (
    <>
      <rect width="1" height="1" fill={`url(#${id}-weave)`} />
      <rect width="1" height="1" fill={`url(#${id}-pleat)`} />
      <rect
        x={LABEL_UV.x}
        y={LABEL_UV.y}
        width={LABEL_UV.w}
        height={LABEL_UV.h}
        fill={LABEL}
      />
    </>
  );
  const cloth =
    fell < 1 ? (
      <>
        <g className="motion:hidden">{woven}</g>
        <g className="hidden motion:inline" clipPath={`url(#${id}-fell)`}>
          {woven}
        </g>
        <rect
          y={fell}
          width="1"
          height={1 - fell}
          fill={`url(#${id}-warp)`}
          className="hidden motion:inline"
        />
      </>
    ) : (
      woven
    );

  const strips = Array.from({ length: POSTER_STRIPS }, (_, i) => {
    const left = frame.columns[i];
    const right = frame.columns[i + 1];
    if (!left || !right) return null;
    const u0 = i / POSTER_STRIPS;
    const u1 = (i + 1) / POSTER_STRIPS;
    const upper: [Point, Point, Point] = [
      [u0, 0],
      [u1, 0],
      [u0, 1],
    ];
    const lower: [Point, Point, Point] = [
      [u1, 0],
      [u1, 1],
      [u0, 1],
    ];
    return (
      <g key={i}>
        <clipPath id={`${id}-t${i}a`}>
          <polygon points={grow(upper)} />
        </clipPath>
        <clipPath id={`${id}-t${i}b`}>
          <polygon points={grow(lower)} />
        </clipPath>
        <g transform={affineFrom(upper, [left.top, right.top, left.hem])}>
          <g clipPath={`url(#${id}-t${i}a)`} mask={mask}>
            {cloth}
          </g>
        </g>
        <g transform={affineFrom(lower, [right.top, right.hem, left.hem])}>
          <g clipPath={`url(#${id}-t${i}b)`} mask={mask}>
            {cloth}
          </g>
        </g>
      </g>
    );
  });

  return (
    <svg
      viewBox="0 0 400 480"
      aria-hidden
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
      className="block size-full"
    >
      <defs>
        <pattern
          id={`${id}-weave`}
          width={tileW}
          height={tileH}
          patternUnits="userSpaceOnUse"
        >
          <g transform={`scale(${tileW / weave.w} ${tileH / weave.h})`}>
            <rect width={weave.w} height={weave.h} fill={WEFT} />
            {weave.dyed ? (
              YARNS.map((yarn, kind) => (
                <path key={yarn} fill={yarn} d={raisedPath(weave, kind)} />
              ))
            ) : (
              <path fill={WARP} d={raisedPath(weave, null)} />
            )}
          </g>
        </pattern>
        <linearGradient
          id={`${id}-pleat`}
          x1="0"
          x2="1"
          y1="0"
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#000" stopOpacity=".22" />
          <stop offset=".22" stopColor="#fff" stopOpacity=".1" />
          <stop offset=".45" stopColor="#000" stopOpacity=".18" />
          <stop offset=".7" stopColor="#fff" stopOpacity=".12" />
          <stop offset="1" stopColor="#000" stopOpacity=".25" />
        </linearGradient>
        {fell < 1 ? (
          <>
            <clipPath id={`${id}-fell`}>
              <rect x="-0.1" y="-0.1" width="1.2" height={fell + 0.1} />
            </clipPath>
            <pattern
              id={`${id}-warp`}
              width={1 / across}
              height="1"
              patternUnits="userSpaceOnUse"
            >
              {/* By night in the live cloth's loose colour (#c9ccd6). */}
              <rect
                x={0.22 / across}
                width={0.56 / across}
                height="1"
                fill={WARP}
                className="dark:fill-[#c9ccd6]"
              />
            </pattern>
          </>
        ) : null}
        {broken >= 0 ? (
          <mask
            id={`${id}-broken`}
            maskUnits="userSpaceOnUse"
            x="-0.1"
            y="-0.1"
            width="1.2"
            height="1.2"
          >
            <rect x="-0.1" y="-0.1" width="1.2" height="1.2" fill="#fff" />
            <rect
              x={broken / across}
              width={1 / across}
              height="1"
              fill="#000"
            />
          </mask>
        ) : null}
        {whole ? null : (
          <filter id="jq-poster-night" colorInterpolationFilters="linearRGB">
            <feColorMatrix type="matrix" values={NIGHT_MATRIX} />
          </filter>
        )}
      </defs>
      <g className={whole ? undefined : NIGHT_CLASS}>{strips}</g>
      {broken >= 0 ? (
        <path
          d={snappedEnd(frame.columns, (broken + 0.5) / across)}
          fill="none"
          stroke={WARP}
          strokeWidth="1.4"
          className="dark:stroke-ink-soft"
        />
      ) : null}
      {fell < 1 ? (
        <g
          className={`hidden motion:inline ${NIGHT_CLASS}`}
          fill="none"
          stroke={WALNUT}
          strokeLinecap="round"
        >
          {/* The shuttle on the fell, and the heddle frame's bar below it. */}
          <path
            d={acrossCloth(frame.columns, fell, [0.12, 0.03])}
            strokeWidth="3.2"
          />
          <path
            d={acrossCloth(frame.columns, fell + HEDDLE_DROP, [0.05, 0.03])}
            strokeWidth="2.4"
          />
        </g>
      ) : null}
      <line
        x1={frame.rod.from[0]}
        y1={frame.rod.from[1]}
        x2={frame.rod.to[0]}
        y2={frame.rod.to[1]}
        stroke="#2a2d32"
        strokeWidth={frame.rod.width}
        strokeLinecap="round"
        className="dark:stroke-ink-soft"
      />
    </svg>
  );
}
