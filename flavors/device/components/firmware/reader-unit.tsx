import * as React from "react";
import { COLS, renderDisplay, ROWS } from "@/flavors/device/lib/display";
import {
  dialIndex,
  drawFaders,
  drawUnit,
} from "@/flavors/device/lib/scene/drawing";
import { poses, type Pose } from "@/flavors/device/lib/scene/poses";

type Pt = { x: number; y: number };

/** The unit as the flash reader holds it: the configurator's view of it. */
export const READER_POSE: Pose = poses.projects;

/** What the reader's unit shows for one entry: its display and its dial. */
export type ReaderFrame = {
  /** The display's lit dots, and those in the signal colour, as paths in grid units. */
  on: string;
  signal: string;
  /** The dial's index, from its hub out. */
  dial: [Pt, Pt];
};

export type ReaderUnitData = {
  width: number;
  height: number;
  /** The display's grid to the drawing: an SVG matrix. */
  display: string;
  /** The dial's centre and reach on the drawing, for the hand. */
  hub: Pt;
  reach: number;
  /** One frame per entry, newest first. */
  frames: ReaderFrame[];
};

const points = (pts: readonly Pt[]) =>
  pts.map((p) => `${p.x},${p.y}`).join(" ");

/** The lit dots at one level, as one path in grid units. */
function dotPath(dots: Uint8Array, level: number) {
  let d = "";
  for (let i = 0; i < dots.length; i++) {
    if (dots[i] !== level) continue;
    d += `M${(i % COLS) + 0.15} ${Math.floor(i / COLS) + 0.15}h.7v.7h-.7z`;
  }
  return d;
}

/**
 * What the unit shows while the reader reads the change log, worked out on
 * the server: for each entry the display spells its address in the unit's
 * own capitals, its number in the band and its place on the index strip,
 * and the dial's index points at it, one detent an entry, as the dial
 * points at a program. The client only picks a frame.
 */
export function readerUnitData(
  entries: readonly { address: string }[]
): ReaderUnitData {
  const d = drawUnit(READER_POSE);
  const count = entries.length;
  const dial = d.shapes.find((s) => s.id === "dial");
  const hull = dial?.hull ?? [];
  const xs = hull.map((p) => p.x);
  const ys = hull.map((p) => p.y);
  const hub = {
    x: xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0,
    y: ys.length ? (Math.min(...ys) + Math.max(...ys)) / 2 : 0,
  };
  const reach = xs.length ? (Math.max(...xs) - Math.min(...xs)) / 2 : 0;
  return {
    width: d.width,
    height: d.height,
    display: `matrix(${d.display.join(" ")}) translate(-0.5 -0.5)`,
    hub,
    reach,
    frames: entries.map((entry, i) => {
      const dots = renderDisplay({ index: i, count, name: entry.address });
      return {
        on: dotPath(dots, 2),
        signal: dotPath(dots, 3),
        dial: dialIndex(READER_POSE, i, count),
      };
    }),
  };
}

/**
 * The unit drawn flat, still: its shell, plate, keys, faders at rest and
 * the unlit matrix of its display. The reader lays the entry's display and
 * dial over it, in the same drawing units.
 */
export function ReaderUnitDrawing() {
  const d = drawUnit(READER_POSE);
  const id = React.useId();
  const shadow = `${id}-shadow`;
  const dim = `${id}-dim`;
  return (
    <svg
      viewBox={`0 0 ${d.width} ${d.height}`}
      aria-hidden
      focusable="false"
      className="poster block h-auto w-full"
    >
      <defs>
        <radialGradient id={shadow}>
          <stop offset="0" stopColor="#000" stopOpacity="0.32" />
          <stop offset="0.7" stopColor="#000" stopOpacity="0.1" />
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
      {d.shapes.map((shape) => (
        <g key={shape.id}>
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
              <rect
                x="-0.5"
                y="-0.5"
                width={COLS}
                height={ROWS}
                fill={`url(#${dim})`}
              />
            </g>
          ) : null}
        </g>
      ))}
      {drawFaders(READER_POSE, [0.5, 0.5, 0.5]).map((shape) => (
        <g key={shape.id}>
          <polygon points={points(shape.hull)} className="f-fader" />
          <polygon points={points(shape.top)} className="f-fader edge" />
        </g>
      ))}
    </svg>
  );
}
