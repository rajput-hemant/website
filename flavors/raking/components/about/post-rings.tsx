"use client";

import * as React from "react";
import { useTrace } from "@/flavors/raking/components/site/use-trace";
import {
  barkRadius,
  grainOf,
  POST_BOX,
  ringAt,
  ringPath,
  sayRing,
  type Ring,
} from "@/flavors/raking/lib/rings";
import { cn } from "@/flavors/raking/lib/utils";

/**
 * The alcove post, cut across: one growth ring per year of the record,
 * from the pith (the first year the training or the work names) to the
 * bark (this year). Press a ring, or draw a finger sideways across the
 * grain, or use the arrow keys, Page Up and Down (five rings), Home and
 * End, and the ring is traced in the accent and read beside the post:
 * what began or ended that year, or what ran through it. It rests on this
 * year, so the still post (no script, motion off) reads the present.
 * Nothing moves at rest.
 */
export function PostRings({
  rings,
  seed,
  className,
}: {
  rings: readonly Ring[];
  /** Grows the grain: the owner's name, so the post is the same every visit. */
  seed: string;
  className?: string;
}) {
  const last = rings.length - 1;
  const [at, setAt] = React.useState(last);
  const grain = React.useMemo(
    () => grainOf(rings.length, seed),
    [rings.length, seed]
  );
  const paths = React.useMemo(
    () => grain.radii.map((r) => ringPath(grain, r)),
    [grain]
  );
  const bark = React.useMemo(() => ringPath(grain, barkRadius), [grain]);
  const go = (next: number) => setAt(Math.max(0, Math.min(last, next)));
  const trace = useTrace((fx, fy) =>
    go(ringAt(grain, fx * POST_BOX, fy * POST_BOX))
  );
  if (rings.length === 0) return null;

  const ring = rings[at];
  const inner = at > 0 ? paths[at - 1] : undefined;
  const outer = paths[at];
  // The pin lies along the radius to the right of the pith, a tick per ring.
  const pinEnd = grain.cx + barkRadius + 6;
  const tickX = (i: number) => {
    const lo = i > 0 ? (grain.radii[i - 1] ?? 0) : 0;
    const hi = grain.radii[i] ?? lo;
    return grain.cx + (lo + hi) / 2;
  };

  return (
    <figure data-print="hide" className={cn("rl-post", className)}>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Year on the post"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={at}
        aria-valuetext={sayRing(rings, at)}
        className="rl-post-face"
        {...trace}
        onKeyDown={(event) => {
          const step: Record<string, number> = {
            ArrowRight: 1,
            ArrowUp: 1,
            ArrowLeft: -1,
            ArrowDown: -1,
            // Page Up and Down move five rings, as a slider does a larger step.
            PageUp: 5,
            PageDown: -5,
          };
          const d = step[event.key];
          if (d !== undefined) {
            event.preventDefault();
            go(at + d);
          } else if (event.key === "Home" || event.key === "End") {
            event.preventDefault();
            go(event.key === "Home" ? 0 : last);
          }
        }}
      >
        <svg
          aria-hidden
          focusable="false"
          viewBox={`0 0 ${POST_BOX} ${POST_BOX}`}
          className="rl-post-art"
        >
          <path d={bark} className="rl-post-bark" />
          <path d={paths[last] ?? bark} className="rl-post-wood" />
          {paths.map((d, i) => (
            <path
              key={rings[i]?.year ?? i}
              d={d}
              className="rl-post-ring"
              data-marked={(rings[i]?.marks.length ?? 0) > 0 ? "" : undefined}
            />
          ))}
          {/* A check: the split a post opens as it dries. */}
          <path
            d={`M${(grain.cx + 6).toFixed(1)} ${(grain.cy - 4).toFixed(1)} l${(barkRadius * 0.34).toFixed(1)} -${(barkRadius * 0.52).toFixed(1)}`}
            className="rl-post-check"
          />
          {outer ? (
            <path
              d={inner ? `${outer}${inner}` : outer}
              fillRule="evenodd"
              className="rl-post-pick"
            />
          ) : null}
          <circle
            cx={grain.cx}
            cy={grain.cy}
            r="2.5"
            className="rl-post-pith"
          />
          <path
            d={`M${grain.cx.toFixed(1)} ${grain.cy.toFixed(1)}H${pinEnd.toFixed(1)}`}
            className="rl-post-pin"
          />
          {rings.map((r, i) => (
            <path
              key={r.year}
              d={`M${tickX(i).toFixed(1)} ${(grain.cy - (i === at ? 7 : 3.5)).toFixed(1)}v${i === at ? 14 : 7}`}
              className="rl-post-tick"
              data-at={i === at ? "" : undefined}
            />
          ))}
          <text
            x={tickX(at)}
            y={grain.cy - 12}
            textAnchor="middle"
            className="rl-post-year"
          >
            {ring?.year}
          </text>
        </svg>
      </div>
      <figcaption className="rl-post-cap">
        <p className="label">
          The alcove post · ring {at + 1} of {rings.length}
        </p>
        <p className="rl-post-big figures">{ring?.year}</p>
        {/* Every ring's reading shares one cell, so the tallest sets its
            height and nothing below moves as the rings are read. */}
        <div className="rl-post-reads">
          {rings.map((r, i) => (
            <div
              key={r.year}
              className="rl-post-read"
              data-at={i === at ? "" : undefined}
            >
              {r.marks.length > 0 ? (
                <ul className="grid gap-1.5">
                  {r.marks.map((mark) => (
                    <li key={mark}>{mark}</li>
                  ))}
                </ul>
              ) : (
                <p>A quiet ring on the record.</p>
              )}
              {r.through.length > 0 ? (
                <p className="mt-2 text-sm text-faint">
                  Under way: {r.through.join(", ")}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </figcaption>
    </figure>
  );
}
