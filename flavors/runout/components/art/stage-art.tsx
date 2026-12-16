import {
  labelArt,
  recordArt,
  sleeveArt,
  type ArtSpec,
} from "@/flavors/runout/lib/art";
import { bandsFor, RECORD, type Side } from "@/flavors/runout/lib/release";
import { LIGHT_PIVOT, STAGE, stageViewBox } from "@/flavors/runout/lib/stage";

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
 * The stage as a still: the sleeve, the record slid out to the right with
 * its bands, label and run-out, the sheen and the reading light, in stage
 * thousandths (see `stageViewBox`). `empty` leaves the sleeve alone.
 */
export function StageShapes({
  spec,
  side = "A",
  empty = false,
}: {
  spec: ArtSpec;
  side?: Side;
  empty?: boolean;
}) {
  const sleeve = sleeveArt(spec);
  const { x, z, size } = STAGE.sleeve;
  const r = STAGE.record.r * K;
  const cx = STAGE.outX * K;
  const cy = 0;
  const labelScale = (RECORD.runout * r * 2) / K;
  const sleeveBox = { x: x * K, y: z * K, w: size * K, h: size * K };
  // The reading light rests over the run-out, short of the label.
  const reach = r * (RECORD.programInner + 0.02);
  const toward = Math.atan2(cy - LIGHT_PIVOT.z * K, cx - LIGHT_PIVOT.x * K);
  const dist = Math.hypot(cx - LIGHT_PIVOT.x * K, cy - LIGHT_PIVOT.z * K);
  const tip = {
    x: LIGHT_PIVOT.x * K + Math.cos(toward) * (dist - reach),
    y: LIGHT_PIVOT.z * K + Math.sin(toward) * (dist - reach),
  };

  return (
    <g>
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
          <Shadow x={cx - r + 14} y={cy - r + 22} w={r * 2} h={r * 2} round />
          <g transform={`translate(${cx - r} ${cy - r}) scale(${(r * 2) / K})`}>
            <ArtShapes
              shapes={recordArt(bandsFor(spec.tracks[side], spec.seed))}
            />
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
        x={sleeveBox.x + 10}
        y={sleeveBox.y + 16}
        w={sleeveBox.w}
        h={sleeveBox.h}
        round={false}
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
          <line
            x1={LIGHT_PIVOT.x * K}
            y1={LIGHT_PIVOT.z * K}
            x2={tip.x}
            y2={tip.y}
            stroke="var(--color-light, #d9d6cf)"
            strokeWidth={2.2}
            strokeLinecap="round"
            opacity={0.85}
          />
          <circle
            cx={LIGHT_PIVOT.x * K}
            cy={LIGHT_PIVOT.z * K}
            r={11}
            fill="var(--color-light, #f4f1ea)"
          />
          <circle
            cx={tip.x}
            cy={tip.y}
            r={5}
            fill="var(--color-light, #f4f1ea)"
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
  className,
}: {
  spec: ArtSpec;
  side?: Side;
  empty?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox={stageViewBox}
      aria-hidden
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      <StageShapes spec={spec} side={side} empty={empty} />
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
