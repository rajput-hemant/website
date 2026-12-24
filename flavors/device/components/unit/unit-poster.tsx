import * as React from "react";
import { COLS, ROWS } from "@/flavors/device/lib/display";
import { drawUnit } from "@/flavors/device/lib/scene/drawing";
import type { Pose } from "@/flavors/device/lib/scene/poses";
import { posterTarget } from "@/flavors/device/lib/scene/poster-target";

import { PosterLive } from "./poster-live";

type Pt = { x: number; y: number };
const points = (pts: readonly Pt[]) =>
  pts.map((p) => `${p.x},${p.y}`).join(" ");

/**
 * The unit drawn flat, from the same parts and camera as the 3D scene: the
 * poster until the canvas is ready, and the whole unit with 3D off, on low
 * power, with reduced motion and on paper. The display, the dial's index
 * and the faders follow the selected program, so the HTML controls still
 * drive it without WebGL.
 */
export function UnitPoster({
  pose,
  view,
}: {
  pose: Pose;
  /** Which of a page's drawings this is, when it holds more than one. */
  view?: string;
}) {
  const d = drawUnit(pose);
  const id = React.useId();
  const shadow = `${id}-shadow`;
  const dim = `${id}-dim`;
  return (
    <svg
      viewBox={`0 0 ${d.width} ${d.height}`}
      aria-hidden
      focusable="false"
      data-poster-view={view}
      className="poster block h-full w-full"
    >
      <defs>
        <radialGradient id={shadow}>
          <stop offset="0" stopColor="#000" stopOpacity="0.22" />
          <stop offset="0.7" stopColor="#000" stopOpacity="0.08" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <pattern id={dim} width="1" height="1" patternUnits="userSpaceOnUse">
          <rect
            x="0.15"
            y="0.15"
            width="0.7"
            height="0.7"
            className="dot-off"
          />
        </pattern>
      </defs>
      <ellipse
        cx={d.floor.cx}
        cy={d.floor.cy}
        rx={d.floor.rx}
        ry={d.floor.ry}
        fill={`url(#${shadow})`}
      />
      {d.guides.map(([a, b]) => (
        <line
          key={`${a.x}:${a.y}`}
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          className="leader"
          strokeDasharray="5 5"
        />
      ))}
      {d.shapes.map((shape) => (
        <g key={shape.id} data-control={posterTarget(shape.id) ?? undefined}>
          <polygon
            points={points(shape.hull)}
            className={`f-${shape.finish}`}
          />
          <polygon
            points={points(shape.hull)}
            className="shade edge"
            fillOpacity={0.16}
          />
          <polygon
            points={points(shape.top)}
            className={`f-${shape.finish} edge`}
          />
          {shape.id === "plate" ? (
            <g className="f-cap">
              {d.holes.map((hole) => (
                <ellipse
                  key={`${hole.x}:${hole.y}`}
                  cx={hole.x}
                  cy={hole.y}
                  rx={hole.rx}
                  ry={hole.ry}
                />
              ))}
            </g>
          ) : null}
          {shape.id === "glass" ? (
            <g transform={`matrix(${d.display.join(" ")})`}>
              <g transform="translate(-0.5 -0.5)">
                <rect width={COLS} height={ROWS} fill={`url(#${dim})`} />
                <PosterLive part="display" pose={pose} />
              </g>
            </g>
          ) : null}
          {shape.id === "dial" ? <PosterLive part="dial" pose={pose} /> : null}
        </g>
      ))}
      <PosterLive part="faders" pose={pose} />
    </svg>
  );
}
