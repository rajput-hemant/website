import type * as React from "react";
import {
  labelArt,
  recordArt,
  sleeveArt,
  type ArtSpec,
} from "@/flavors/runout/lib/art";
import { LEAD_IN, NEEDLE_AT } from "@/flavors/runout/lib/deck";
import {
  bandsFor,
  RECORD,
  stylusDepth,
  type Side,
} from "@/flavors/runout/lib/release";
import {
  armYaw,
  DECK,
  LIGHT_PIVOT,
  rise,
  STAGE,
  stageViewBox,
} from "@/flavors/runout/lib/stage";

import { ArtShapes } from "./art-shapes";

const K = 1000;

/**
 * Where the sleeve lies in the still, in its viewBox units: on the table,
 * raised by the platter's top and the record it leans on.
 */
export function stageSleeveBox() {
  const { x, z, size } = STAGE.sleeve;
  const { platterTop, recordThickness } = DECK;
  const y = -rise(platterTop + recordThickness + 0.006) * K;
  return { x: x * K, y: z * K + y, w: size * K, h: size * K };
}

/** A soft shadow drawn as stacked translucent shapes: no filter, no id. */
function Shadow({
  x,
  y,
  w,
  h,
  round,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  round: boolean;
}) {
  return (
    <g aria-hidden fill="#000000">
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const g = 6 + i * 7;
        return round ? (
          <circle
            key={i}
            cx={x + w / 2}
            cy={y + h / 2}
            r={w / 2 + g}
            opacity={0.026}
          />
        ) : (
          <rect
            key={i}
            x={x - g}
            y={y - g}
            width={w + g * 2}
            height={h + g * 2}
            rx={g}
            opacity={0.026}
          />
        );
      })}
    </g>
  );
}

/** The tonearm under the pointer, or taken hold of. */
export type GripState = "rest" | "hover" | "held";

/**
 * The light on the tonearm when it is pointed at: a soft pool along the
 * tube and over the headshell, stacked translucent strokes (no filter).
 * Held, the arm is lifted, so its shadow falls on the record beside it.
 */
function ArmLight({
  from,
  to,
  angle,
  held,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  angle: number;
  held: boolean;
}) {
  const shell = `translate(${to.x} ${to.y}) rotate(${angle.toFixed(2)})`;
  return (
    <g aria-hidden>
      {held ? (
        <g fill="#000000" stroke="#000000" strokeLinecap="round">
          <line
            x1={from.x + 10}
            y1={from.y + 8}
            x2={to.x + 10}
            y2={to.y + 8}
            strokeWidth={22}
            strokeOpacity={0.22}
          />
          <rect
            x={-30}
            y={-12}
            width={70}
            height={34}
            rx={8}
            opacity={0.24}
            strokeWidth={0}
            transform={`translate(10 8) ${shell}`}
          />
        </g>
      ) : null}
      <g stroke="#fffdf6" strokeLinecap="round" fill="none">
        {[70, 46, 28].map((w, i) => (
          <line
            key={w}
            x1={from.x}
            y1={from.y - (held ? 14 : 0)}
            x2={to.x}
            y2={to.y - (held ? 14 : 0)}
            strokeWidth={w}
            strokeOpacity={held ? 0.07 + i * 0.03 : 0.05 + i * 0.025}
          />
        ))}
      </g>
      <circle
        cx={to.x}
        cy={to.y - (held ? 14 : 0)}
        r={held ? 74 : 62}
        fill="#fffdf6"
        opacity={held ? 0.14 : 0.1}
      />
    </g>
  );
}

/**
 * The record's sheen: the light's reflection runs along the line from the
 * pivot through the centre, as two thin sectors. Live, the same line is the
 * anisotropic highlight in the record's shader.
 */
function Sheen({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const angle = Math.atan2(LIGHT_PIVOT.z * K - cy, LIGHT_PIVOT.x * K - cx);
  const sector = (a: number, spread: number, inner: number) => {
    const p = (t: number, rr: number) =>
      `${(cx + Math.cos(t) * rr).toFixed(1)} ${(cy + Math.sin(t) * rr).toFixed(1)}`;
    return `M${p(a - spread, inner)}L${p(a - spread, r)}A${r} ${r} 0 0 1 ${p(a + spread, r)}L${p(a + spread, inner)}A${inner} ${inner} 0 0 0 ${p(a - spread, inner)}Z`;
  };
  const inner = RECORD.runout * r;
  return (
    <g aria-hidden fill="#ffffff">
      {[angle, angle + Math.PI].map((a) => (
        <g key={a}>
          <path d={sector(a, 0.07, inner)} opacity={0.05} />
          <path d={sector(a, 0.025, inner)} opacity={0.08} />
        </g>
      ))}
    </g>
  );
}

/**
 * The stage as a still, drawn flat from above in stage thousandths (see
 * `stageViewBox`); CSS then lays it on the table at the camera's angle.
 * Things standing above the table are drawn where the camera sees them,
 * shifted up the table by their height (`rise`): the platter's top over
 * its base, so its near side shows; the record on it with its bands,
 * label, run-out and sheen; the sleeve over the platter's edge; and the
 * tonearm on its plinth, stylus over the run-out. `empty` leaves the
 * sleeve alone on an empty platter.
 */
export function StageShapes({
  spec,
  side = "A",
  empty = false,
  needle = null,
  at = NEEDLE_AT,
  playing = false,
  spin = false,
  grip = "rest",
  sleeve: drawSleeve = true,
}: {
  spec: ArtSpec;
  side?: Side;
  empty?: boolean;
  /**
   * Draw the sleeve's face. The release stage leaves it to `StageSleeve`,
   * an element of its own, so a page change can carry a sleeve onto it.
   */
  sleeve?: boolean;
  /** The track the stylus sits on ("A2"), as the live arm sets it; else over the run-out. */
  needle?: string | null;
  /** How far into that band, 0 at its outer edge. */
  at?: number;
  /** Play is on: with no track set, the stylus sits in the lead-in. */
  playing?: boolean;
  /** Turn the record (a CSS turn, `.ro-spin`; only with motion on). */
  spin?: boolean;
  /** The tonearm under the pointer ("hover") or taken hold of ("held"). */
  grip?: GripState;
}) {
  const bands = bandsFor(spec.tracks[side], spec.seed);
  const { platterTop, platterR, recordThickness, arm } = DECK;
  const r = STAGE.record.r * K;
  const pr = platterR * K;
  const cx = STAGE.outX * K;
  const platterY = -rise(platterTop) * K;
  const cy = -rise(platterTop + recordThickness) * K;
  const labelScale = (RECORD.runout * r * 2) / K;
  // The stylus rests over the run-out, short of the label, or on the
  // needle's band where the live arm sets it down (see the rig).
  const set = needle
    ? bands.find((b) => spec.tracks[side][b.track]?.code === needle)
    : undefined;
  // Playing with no track set: the stylus is set down in the lead-in.
  const band = set ?? (playing ? bands[0] : undefined);
  const depth = set ? stylusDepth(at) : LEAD_IN;
  const yaw = armYaw(
    STAGE.record.r *
      (band
        ? band.outer - (band.outer - band.inner) * depth
        : RECORD.programInner + 0.02)
  );
  const pivot = { x: LIGHT_PIVOT.x * K, y: LIGHT_PIVOT.z * K };
  const armY = -rise(arm.height) * K;
  const along = (d: number) => ({
    x: pivot.x + Math.cos(yaw) * d * K,
    y: pivot.y + armY + Math.sin(yaw) * d * K,
  });
  const tip = along(arm.length - 0.02);
  const tail = along(-0.085);
  const shellAngle = (yaw * 180) / Math.PI;
  // Taken hold of, the arm rises off the record: drawn up the table, with
  // its shadow left where it was.
  const lift = grip === "held" ? 14 : 0;

  return (
    <g>
      <Shadow x={cx - pr + 30} y={-pr + 45} w={pr * 2} h={pr * 2} round />
      {/* The platter: its base, then its top raised over it, rim lit. */}
      <circle cx={cx} cy={0} r={pr * 0.985} fill="#4a4a48" />
      <circle
        cx={cx}
        cy={platterY}
        r={pr}
        fill="#151515"
        stroke="#8d8b86"
        strokeWidth={4}
      />
      {empty ? (
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="var(--color-line-strong, rgb(0 0 0 / 0.3))"
          strokeWidth={2}
          strokeDasharray="6 10"
        />
      ) : (
        <>
          {/* The record and its label turn together; the sheen is the light's and stays. */}
          <g className={spin ? "ro-spin" : undefined}>
            <g
              transform={`translate(${cx - r} ${cy - r}) scale(${(r * 2) / K})`}
            >
              <ArtShapes shapes={recordArt(bands)} />
            </g>
            <g
              transform={`translate(${cx - (labelScale * K) / 2} ${cy - (labelScale * K) / 2}) scale(${labelScale})`}
            >
              <ArtShapes shapes={labelArt(spec, side)} />
            </g>
          </g>
          <Sheen cx={cx} cy={cy} r={r} />
        </>
      )}
      {drawSleeve ? <LyingSleeve spec={spec} /> : null}
      {empty ? null : (
        <g aria-hidden>
          {/* The tonearm: plinth and bearing, then tube, weight and headshell. */}
          <circle cx={pivot.x} cy={pivot.y} r={56} fill="#232323" />
          <circle
            cx={pivot.x}
            cy={pivot.y - rise(platterTop) * K}
            r={50}
            fill="#2c2c2c"
          />
          {grip === "rest" ? null : (
            <ArmLight
              from={tail}
              to={tip}
              angle={shellAngle}
              held={grip === "held"}
            />
          )}
          <g transform={lift ? `translate(0 ${-lift})` : undefined}>
            <line
              x1={tail.x}
              y1={tail.y}
              x2={tip.x}
              y2={tip.y}
              stroke="var(--color-light, #c9c5bd)"
              strokeWidth={12.4}
              strokeLinecap="round"
            />
            <line
              x1={tail.x}
              y1={tail.y}
              x2={along(-0.035).x}
              y2={along(-0.035).y}
              stroke="#232323"
              strokeWidth={48}
            />
            <rect
              x={pivot.x - 28}
              y={pivot.y + armY}
              width={56}
              height={(rise(arm.height) - rise(platterTop)) * K}
              fill="var(--color-light, #c9c5bd)"
            />
            <circle
              cx={pivot.x}
              cy={pivot.y + armY}
              r={28}
              fill="var(--color-light, #c9c5bd)"
            />
            <rect
              x={-35}
              y={-17}
              width={70}
              height={34}
              fill="var(--color-light, #c9c5bd)"
              transform={`translate(${tip.x} ${tip.y}) rotate(${shellAngle.toFixed(2)})`}
            />
            <rect
              x={-6}
              y={-10}
              width={26}
              height={20}
              fill="#232323"
              transform={`translate(${tip.x} ${tip.y}) rotate(${shellAngle.toFixed(2)})`}
            />
          </g>
        </g>
      )}
    </g>
  );
}

/**
 * The stage as an SVG: the poster the live scene replaces, and the whole
 * scene without WebGL, with reduced motion, in print and with 3D off.
 */
export function StageArt({
  spec,
  side = "A",
  empty = false,
  needle = null,
  at = NEEDLE_AT,
  playing = false,
  spin = false,
  grip = "rest",
  sleeve = true,
  onSpinEnd,
  className,
  style,
}: {
  spec: ArtSpec;
  sleeve?: boolean;
  side?: Side;
  empty?: boolean;
  needle?: string | null;
  at?: number;
  playing?: boolean;
  spin?: boolean;
  grip?: GripState;
  /** The CSS turn ran its course (the live play's limit). */
  onSpinEnd?: () => void;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      viewBox={stageViewBox}
      aria-hidden
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
      className={className}
      style={style}
      onAnimationEnd={onSpinEnd}
    >
      <StageShapes
        spec={spec}
        side={side}
        empty={empty}
        needle={needle}
        at={at}
        playing={playing}
        spin={spin}
        grip={grip}
        sleeve={sleeve}
      />
    </svg>
  );
}

/** The sleeve's face, as the stage draws it: its art and a fine edge. */
function SleeveFace({ spec }: { spec: ArtSpec }) {
  const sleeve = sleeveArt(spec);
  return (
    <>
      <rect width={K} height={K} fill={sleeve.ground} />
      <ArtShapes shapes={sleeve.shapes} />
      <rect
        width={K}
        height={K}
        fill="none"
        stroke="#000000"
        strokeOpacity={0.12}
        strokeWidth={2}
      />
    </>
  );
}

/**
 * The sleeve lying on the table, in the still's units: its shadow, the edge
 * of its thickness, and its face.
 */
function LyingSleeve({ spec }: { spec: ArtSpec }) {
  const box = stageSleeveBox();
  return (
    <>
      <Shadow
        x={box.x + 18}
        y={STAGE.sleeve.z * K + 30}
        w={box.w}
        h={box.h}
        round={false}
      />
      <rect x={box.x} y={box.y + 4} width={K} height={K} fill="#d6d2c9" />
      <g transform={`translate(${box.x} ${box.y})`}>
        <SleeveFace spec={spec} />
      </g>
    </>
  );
}

/** A share of the still's box, as a CSS percentage. */
const pct = (v: number) => `${(Math.round(v * 1e6) / 1e4).toString()}%`;

/**
 * The release stage's sleeve, as an element of its own over the still (in
 * the still's box, which the caller lays on the table): the same face
 * `StageShapes` draws, where it draws it, shadow and edge included. Being an element, it can take a
 * view-transition name, so the sleeve pulled from the crate lands on this
 * sleeve, and this one goes back into the crate.
 */
export function StageSleeve({
  spec,
  style,
}: {
  spec: ArtSpec;
  style?: React.CSSProperties;
}) {
  const box = stageSleeveBox();
  const { x, z, w, h } = STAGE.box;
  return (
    <div
      data-stage-sleeve
      className="stage-sleeve absolute"
      style={{
        left: pct((box.x - x * K) / (w * K)),
        top: pct((box.y - z * K) / (h * K)),
        width: pct(box.w / (w * K)),
        height: pct(box.h / (h * K)),
        ...style,
      }}
    >
      {/* Its shadow and edge spill past its box, so they travel with it. */}
      <svg
        viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
        aria-hidden
        focusable="false"
        overflow="visible"
        className="block size-full"
      >
        <LyingSleeve spec={spec} />
      </svg>
    </div>
  );
}

/** A sleeve alone, square, for the catalogue and the picker. */
export function SleeveArt({
  spec,
  className,
}: {
  spec: ArtSpec;
  className?: string;
}) {
  const sleeve = sleeveArt(spec);
  return (
    <svg
      viewBox="0 0 1000 1000"
      aria-hidden
      focusable="false"
      className={className}
    >
      <rect width={K} height={K} fill={sleeve.ground} />
      <ArtShapes shapes={sleeve.shapes} />
    </svg>
  );
}
