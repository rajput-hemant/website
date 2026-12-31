import { levelOf } from "@/flavors/nephele/lib/ascent";
import { cloudItem } from "@/flavors/nephele/lib/atlas/board";
import type { Cloud } from "@/flavors/nephele/lib/atlas/cloud";
import {
  ascentZoom,
  axisFor,
  frameWidth,
  labelsFor,
  riseOf,
  tickText,
  type Shape,
} from "@/flavors/nephele/lib/atlas/frame";
import { cn, cssVars } from "@/flavors/nephele/lib/utils";

import { CloudShape } from "./cloud-drawing";

/*
 * The stage's drawn layers: the poster (every cloud on the page in one
 * frame) and the leaders (each cloud's altitude axis and the leaders from
 * its letters). Pure drawing, no state: the server draws them into the
 * page and `lazy-drawings.tsx` hydrates them after idle, so their code is
 * in no first load and the page's RSC payload carries their props, not a
 * second copy of every drop.
 */

/**
 * A cloud's marks: which cloud, whether it is the page's own, and the
 * level it is met at (`--lvl`, km), which the ascent's window reads to set
 * each cloud at its height on the tape.
 */
export const mark = (cloud: Cloud, focus: number) => ({
  "data-scene-item": cloudItem(cloud.index),
  "data-focus": cloud.index === focus ? "" : undefined,
  style: cssVars({
    "--lvl": levelOf(cloud).toFixed(3),
    "--zoom": ascentZoom(cloud).toFixed(3),
  }),
});

/** Every cloud on the page in one frame; only the page's own (or the pointed-at) shows. */
export function Poster({
  clouds,
  focus,
  shape,
  idPrefix,
  className,
}: {
  clouds: readonly Cloud[];
  focus: number;
  shape: Shape;
  idPrefix: string;
  className?: string | undefined;
}) {
  return (
    <svg
      viewBox={`0 0 ${frameWidth(shape)} 1000`}
      aria-hidden
      focusable="false"
      data-shape={shape}
      className={cn("nf-poster absolute inset-0 block size-full", className)}
    >
      {clouds.map((c) => (
        <g
          key={c.index}
          {...mark(c, focus)}
          className="nf-mark nf-poster-cloud"
        >
          <CloudShape
            cloud={c}
            shape={shape}
            id={`${idPrefix}-${shape}-${c.index}`}
          />
        </g>
      ))}
    </svg>
  );
}

/** A part's share of the wind's carry, for the CSS that moves it with the cloud. */
export const rise = (h: number) => ({
  "--h": h.toFixed(3),
  "--h2": (h * h).toFixed(3),
});

const AXIS_TYPE: Record<Shape, number> = {
  wide: 17,
  tall: 27,
  plate: 22,
  ascent: 27,
};

/**
 * A plate's altitude axis, true to its own scale: the ground when it is in
 * the frame, kilometres up the margin, and the cloud's base to summit
 * bracketed in the accent.
 */
function AltitudeAxis({ cloud, shape }: { cloud: Cloud; shape: Shape }) {
  const a = axisFor(cloud, shape);
  const size = AXIS_TYPE[shape];
  const w = frameWidth(shape);
  return (
    <g className="nf-axis">
      {a.ground !== null ? (
        <g className="nf-ground">
          <rect
            x="0"
            y={a.ground.toFixed(1)}
            width={w}
            height={(1000 - a.ground).toFixed(1)}
          />
          <path d={`M0 ${a.ground.toFixed(1)}H${w}`} />
        </g>
      ) : null}
      <path
        d={`M${a.x.toFixed(1)} ${a.v0.toFixed(1)}V${a.v1.toFixed(1)}`}
        className="nf-axis-line"
      />
      {a.ticks.map((t) => (
        <g key={t.km}>
          <path
            d={`M${(a.x - (t.major ? 12 : 6)).toFixed(1)} ${t.v.toFixed(1)}H${a.x.toFixed(1)}`}
            className="nf-axis-line"
          />
          {t.major ? (
            <text
              x={(a.x - 18).toFixed(1)}
              y={t.v.toFixed(1)}
              fontSize={size}
              className="nf-axis-label"
            >
              {tickText(t.km)}
            </text>
          ) : null}
        </g>
      ))}
      <text
        x={(a.x - 18).toFixed(1)}
        y={(a.v0 - size * 0.9).toFixed(1)}
        fontSize={size}
        className="nf-axis-label"
      >
        km
      </text>
      <path
        d={`M${(a.x + 5).toFixed(1)} ${a.top.toFixed(1)}h9V${a.base.toFixed(1)}h-9`}
        className="nf-bracket-casing"
      />
      <path
        d={`M${(a.x + 5).toFixed(1)} ${a.top.toFixed(1)}h9V${a.base.toFixed(1)}h-9`}
        className="nf-bracket"
      />
    </g>
  );
}

/** Each cloud's axis and the leaders from its letters to its parts, in frame units. */
export function Leaders({
  clouds,
  focus,
  shape,
  className,
}: {
  clouds: readonly Cloud[];
  focus: number;
  shape: Shape;
  className?: string | undefined;
}) {
  return (
    <svg
      viewBox={`0 0 ${frameWidth(shape)} 1000`}
      aria-hidden
      focusable="false"
      style={cssVars({ "--fw": String(frameWidth(shape)) })}
      className={cn("absolute inset-0 block size-full", className)}
    >
      {clouds.map((c) => (
        <g key={c.index} {...mark(c, focus)} className="nf-mark nf-leaders">
          <AltitudeAxis cloud={c} shape={shape} />
          {labelsFor(c, shape).map((l) => (
            <g
              key={l.letter}
              className="nf-carried"
              style={cssVars(rise(riseOf(c, shape, l)))}
            >
              <path
                d={`M${l.leader[0][0].toFixed(1)} ${l.leader[0][1].toFixed(1)}L${l.leader[1][0].toFixed(1)} ${l.leader[1][1].toFixed(1)}`}
                className="nf-leader"
              />
              <circle
                cx={l.ax.toFixed(1)}
                cy={l.ay.toFixed(1)}
                r="3.2"
                className="nf-anchor"
              />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
