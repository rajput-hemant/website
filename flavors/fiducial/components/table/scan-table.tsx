import type * as React from "react";
import {
  depthBand,
  depthSlices,
  drawChamber,
  type DepthBand,
  type Drawing,
  type SliceRun,
} from "@/flavors/fiducial/lib/chamber/drawing";
import type {
  ChamberEvent,
  EventSource,
} from "@/flavors/fiducial/lib/chamber/events";
import { chamberModel, figureOf } from "@/flavors/fiducial/lib/chamber/model";
import { cssVars } from "@/flavors/fiducial/lib/utils";

import { TableStage, type TableEvent } from "./table-stage";

const pct = (n: number) => `${(n * 100).toFixed(3)}%`;

/** Bubble spacing and size by how hard the particle ionises the liquid. */
function bubbles(t: Pick<SliceRun, "kind" | "ion">): {
  width: number;
  dash: string;
} {
  if (t.kind === "fiducial") return { width: 1.1, dash: "none" };
  if (t.kind === "beam") return { width: 1, dash: "0.9 1.5" };
  if (t.ion > 0.12) return { width: 1.55, dash: "1.1 0.9" };
  if (t.ion > 0.05) return { width: 1.3, dash: "0.9 1.2" };
  return { width: 1.15, dash: "0.8 1.5" };
}

/** One depth layer of the plate: the tracks that lie at that depth. */
function Layer({
  drawing,
  band,
  id,
}: {
  drawing: Drawing;
  band: DepthBand;
  id: string;
}) {
  // Only the fiducials keep a band here; the tracks are cut into slices.
  const tracks = drawing.tracks.filter(
    (t) => t.kind === "fiducial" && depthBand(t) === band
  );
  return (
    <svg
      viewBox={`0 0 ${drawing.width} ${drawing.height}`}
      aria-hidden
      focusable="false"
      data-band={band}
      className="fd-layer"
    >
      <g clipPath={`url(#${id}-window)`} className="fd-tracks">
        {tracks.map((t, i) => {
          const b = bubbles(t);
          return (
            <path
              key={i}
              d={t.d}
              strokeWidth={b.width}
              strokeDasharray={b.dash}
              data-event={t.event >= 0 ? t.event : undefined}
            />
          );
        })}
      </g>
    </svg>
  );
}

/** How many slices the tracks are cut into through the chamber's depth. */
const SLICES = 33;
/** The glass's depth in the stage, cqw: the back at minus, the front at plus. */
const GLASS_CQW = 15;

/** One slice of the chamber's depth: the runs of track that lie in it. */
function Slice({
  runs,
  depth,
  width,
  height,
  id,
}: {
  runs: readonly SliceRun[];
  depth: number;
  width: number;
  height: number;
  id: string;
}) {
  if (runs.length === 0) return null;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden
      focusable="false"
      data-band="slice"
      className="fd-layer"
      style={cssVars({ "--z": (depth * GLASS_CQW).toFixed(2) })}
    >
      <g clipPath={`url(#${id}-window)`} className="fd-tracks">
        {runs.map((t, i) => {
          const b = bubbles(t);
          return (
            <path
              key={i}
              d={t.d}
              strokeWidth={b.width}
              strokeDasharray={b.dash}
              data-event={t.event >= 0 ? t.event : undefined}
            />
          );
        })}
      </g>
    </svg>
  );
}

/** Depths (in the stage's cqw) of the wall outlines, back glass to body. */
const WALLS = [-18, -12, -6, 0, 6, 12];
/** Depths of the body's slabs behind its face (at 20). */
const SLABS = [16, 18];

/**
 * The projects index as the scanning table: the whole frame projected on
 * the table at full size, its tracks in layers through the depth of the
 * chamber, every event circled at its vertex. The plate is a drawing
 * (server SVG, so it is the first paint, the print and the no-script
 * table); `TableStage` adds the pan, the projector's zoom, the reticle and
 * the three camera views. Everything here is aria-hidden: the scanning log
 * beside it is the list.
 */
export function ScanTable({
  sources,
  events,
  label,
  idPrefix,
  empty,
}: {
  sources: readonly EventSource[];
  events: readonly ChamberEvent[];
  /** What the viewport is called to assistive tech. */
  label: string;
  idPrefix: string;
  /** Shown stamped on the plate when there are no events. */
  empty?: React.ReactNode;
}) {
  const model = chamberModel(sources, "wide");
  const drawing = drawChamber(model);
  const slices = depthSlices(model, SLICES);
  const { width, height, glow } = drawing;
  const table: TableEvent[] = drawing.labels.map((l) => ({
    index: l.index,
    figure: figureOf(l.index),
    name: events[l.index]?.name || events[l.index]?.slug || "Untitled",
    slug: events[l.index]?.slug ?? "",
    vu: l.vx / width,
    vv: l.vy / height,
  }));
  return (
    <TableStage
      events={table}
      label={label}
      plate={{ width, height, roll: model.roll, picture: model.picture }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden
        focusable="false"
        data-band="glass"
        className="fd-layer"
      >
        <defs>
          <radialGradient
            id={`${idPrefix}-glow`}
            gradientUnits="userSpaceOnUse"
            cx={glow.cx}
            cy={glow.cy}
            r={Math.max(glow.rx, glow.ry)}
            gradientTransform={`translate(${glow.cx} ${glow.cy}) scale(1 ${(glow.ry / Math.max(glow.rx, glow.ry)).toFixed(3)}) translate(${-glow.cx} ${-glow.cy})`}
          >
            <stop offset="0" className="fd-stop-lit" />
            <stop offset="0.7" className="fd-stop-liquid" />
            <stop offset="1" className="fd-stop-edge" />
          </radialGradient>
          <clipPath id={`${idPrefix}-window`}>
            <path d={drawing.window} />
          </clipPath>
          {/* Glass thickens softly toward its edge; a hard band reads as a
              frame. Each wall's tint is blurred inside the window. */}
          <filter
            id={`${idPrefix}-glass`}
            x="-5%"
            y="-5%"
            width="110%"
            height="110%"
          >
            <feGaussianBlur stdDeviation={(width * 0.014).toFixed(1)} />
          </filter>
          {/* The window with a soft edge, so no pane ends on a hard line. */}
          <mask
            id={`${idPrefix}-pane`}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={width}
            height={height}
          >
            <path
              d={drawing.window}
              fill="white"
              filter={`url(#${idPrefix}-glass)`}
            />
          </mask>
        </defs>
        <path d={drawing.window} fill={`url(#${idPrefix}-glow)`} />
      </svg>
      {/* The fiducials on their glass, and the tracks cut through the
          depth between, so a turned chamber shows each spiral winding in. */}
      <Layer drawing={drawing} band="back" id={idPrefix} />
      {slices.map((slice, k) => (
        <Slice
          key={k}
          runs={slice.runs}
          depth={slice.depth}
          width={width}
          height={height}
          id={idPrefix}
        />
      ))}
      <Layer drawing={drawing} band="front" id={idPrefix} />
      {/* The chamber's glass walls: the window's outline at steps through
          its depth, each a band of tinted glass inside the window, so a
          turned chamber shows the walls running back as one pane, lit at
          its front and back edges. The front pane carries the glass's
          sheen. */}
      {WALLS.map((z, i) => (
        <svg
          key={`wall${z}`}
          viewBox={`0 0 ${width} ${height}`}
          aria-hidden
          focusable="false"
          data-band="wall"
          data-edge={
            i === 0 ? "back" : i === WALLS.length - 1 ? "front" : undefined
          }
          className="fd-layer"
          style={cssVars({ "--z": String(z) })}
        >
          {i === WALLS.length - 1 ? (
            <defs>
              <linearGradient
                id={`${idPrefix}-sheen`}
                x1="0"
                y1="0"
                x2="1"
                y2="1"
              >
                <stop offset="0.18" className="fd-sheen-off" />
                <stop offset="0.3" className="fd-sheen-on" />
                <stop offset="0.36" className="fd-sheen-off" />
                <stop offset="0.62" className="fd-sheen-off" />
                <stop offset="0.66" className="fd-sheen-on" />
                <stop offset="0.7" className="fd-sheen-off" />
              </linearGradient>
            </defs>
          ) : null}
          {i === WALLS.length - 1 ? (
            <path
              d={drawing.window}
              fill={`url(#${idPrefix}-sheen)`}
              className="fd-sheen"
            />
          ) : null}
          <g mask={`url(#${idPrefix}-pane)`}>
            <path
              d={drawing.window}
              filter={`url(#${idPrefix}-glass)`}
              strokeWidth={(width * 0.07).toFixed(1)}
              className="fd-wall"
            />
          </g>
          <path d={drawing.window} className="fd-wall-edge" />
        </svg>
      ))}
      {/* The body's own thickness: two slabs behind its face, darker. */}
      {SLABS.map((z) => (
        <svg
          key={`slab${z}`}
          viewBox={`0 0 ${width} ${height}`}
          aria-hidden
          focusable="false"
          data-band="slab"
          className="fd-layer"
          style={cssVars({ "--z": String(z) })}
        >
          <path
            d={`M0 0H${width}V${height}H0Z${drawing.window}`}
            fillRule="evenodd"
            className="fd-slab"
          />
        </svg>
      ))}
      {/* The body: the film round the window, carried well past the plate's
          edge (the stage clips it to the plate), so a turned chamber never
          shows a far plane slipping out beside it. */}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden
        focusable="false"
        data-band="body"
        className="fd-layer fd-layer-body"
      >
        <path
          d={`M${-width} ${-height}H${2 * width}V${2 * height}H${-width}Z${drawing.window}`}
          fillRule="evenodd"
          className="fd-film"
        />
        <path d={drawing.window} className="fd-rim" />
      </svg>
      <div aria-hidden data-band="marks" className="fd-layer">
        {drawing.labels.map((l) => (
          <span
            key={l.index}
            data-event={l.index}
            className="fd-table-mark"
            style={cssVars({ "--u": pct(l.u), "--v": pct(l.v) })}
          >
            {figureOf(l.index)}
          </span>
        ))}
        {drawing.labels.map((l) => (
          <span
            key={`v${l.index}`}
            data-vertex={l.index}
            className="fd-table-vertex"
            style={cssVars({
              "--u": pct(l.vx / width),
              "--v": pct(l.vy / height),
            })}
          />
        ))}
      </div>
      {empty ? <div className="fd-table-empty">{empty}</div> : null}
    </TableStage>
  );
}
