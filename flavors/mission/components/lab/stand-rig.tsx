import type * as React from "react";

/** The lattice of one tower, as X bracing between two legs, x from `a` to `b`. */
function tower(a: number, b: number) {
  const parts = [`M${a} 8V86`, `M${b} 8V86`];
  for (let y = 12; y < 84; y += 9) {
    parts.push(`M${a} ${y}L${b} ${y + 9}`, `M${b} ${y}L${a} ${y + 9}`);
  }
  return parts.join("");
}

/**
 * A ground-test stand drawn as an object round its article: two lattice
 * towers and a crossbar with the hoist, two clamp arms holding the
 * article, the thrust plate under it, and the pad with the flame trench
 * and its deflector. The drawing stretches with the bay (strokes keep
 * their width); the article sits in the box the clamps hold
 * (`.stand-mount`). Server-drawn, aria-hidden; the plate names the stand.
 * A free stand draws the same rig faint, with the clamps open and empty.
 */
export function StandRig({
  children,
  empty = false,
}: {
  /** The article: the experiment's poster. */
  children?: React.ReactNode;
  empty?: boolean;
}) {
  const line = empty ? "stroke-ink-faint" : "stroke-ink";
  return (
    <>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden
        className="stand-rig"
        data-empty={empty ? "" : undefined}
      >
        <g
          className={line}
          fill="none"
          vectorEffect="non-scaling-stroke"
          strokeDasharray={empty ? "3 3" : undefined}
        >
          <path
            d={tower(4, 10)}
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={tower(90, 96)}
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
          {/* The crossbar and the hoist down to the article. */}
          <path
            d="M4 8H96M4 11H96"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M50 11V16"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
          {/* The clamp arms, tower to article. */}
          <path
            d={
              empty
                ? "M10 30H16M10 56H16M84 30H90M84 56H90"
                : "M10 30H22M10 56H22M78 30H90M78 56H90"
            }
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          {/* The pad, cut by the flame trench, with its deflector. */}
          <path
            d="M0 86H40V100M60 100V86H100"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M43 100L50 91L57 100"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </g>
        {empty ? null : (
          <g className="fill-ink">
            {/* The clamp jaws on the article's edges, and the thrust plate. */}
            <rect x="20" y="27.5" width="3" height="5" />
            <rect x="20" y="53.5" width="3" height="5" />
            <rect x="77" y="27.5" width="3" height="5" />
            <rect x="77" y="53.5" width="3" height="5" />
            <rect x="34" y="70" width="32" height="2.5" />
          </g>
        )}
      </svg>
      {empty ? null : <span className="stand-mount">{children}</span>}
    </>
  );
}
