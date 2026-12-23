import type * as React from "react";
import {
  labelArt,
  recordArt,
  sleeveArt,
  type ArtSpec,
} from "@/flavors/runout/lib/art";
import { NEEDLE_AT } from "@/flavors/runout/lib/deck";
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
}: {
  spec: ArtSpec;
  side?: Side;
  empty?: boolean;
  /** The track the stylus sits on ("A2"), as the live arm sets it; else over the run-out. */
  needle?: string | null;
  /** How far into that band, 0 at its outer edge. */
  at?: number;
}) {
  const sleeve = sleeveArt(spec);
  const bands = bandsFor(spec.tracks[side], spec.seed);
  const { x, z, size } = STAGE.sleeve;
  const { platterTop, platterR, recordThickness, arm } = DECK;
  const r = STAGE.record.r * K;
  const pr = platterR * K;
  const cx = STAGE.outX * K;
  const platterY = -rise(platterTop) * K;
  const cy = -rise(platterTop + recordThickness) * K;
  const sleeveY = -rise(platterTop + recordThickness + 0.006) * K;
  const labelScale = (RECORD.runout * r * 2) / K;
  const sleeveBox = { x: x * K, y: z * K + sleeveY, w: size * K, h: size * K };
  // The stylus rests over the run-out, short of the label, or on the
  // needle's band where the live arm sets it down (see the rig).
  const band = needle
    ? bands.find((b) => spec.tracks[side][b.track]?.code === needle)
    : undefined;
  const yaw = armYaw(
    STAGE.record.r *
      (band
        ? band.outer - (band.outer - band.inner) * stylusDepth(at)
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
          <g transform={`translate(${cx - r} ${cy - r}) scale(${(r * 2) / K})`}>
            <ArtShapes shapes={recordArt(bands)} />
          </g>
          <Sheen cx={cx} cy={cy} r={r} />
          <g
            transform={`translate(${cx - (labelScale * K) / 2} ${cy - (labelScale * K) / 2}) scale(${labelScale})`}
          >
            <ArtShapes shapes={labelArt(spec, side)} />
          </g>
        </>
      )}
      <Shadow
        x={sleeveBox.x + 18}
        y={z * K + 30}
        w={sleeveBox.w}
        h={sleeveBox.h}
        round={false}
      />
      <rect
        x={sleeveBox.x}
        y={sleeveBox.y + 4}
        width={K}
        height={K}
        fill="#d6d2c9"
      />
      <g transform={`translate(${sleeveBox.x} ${sleeveBox.y})`}>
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
      </g>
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
  className,
  style,
}: {
  spec: ArtSpec;
  side?: Side;
  empty?: boolean;
  needle?: string | null;
  at?: number;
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
    >
      <StageShapes
        spec={spec}
        side={side}
        empty={empty}
        needle={needle}
        at={at}
      />
    </svg>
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
