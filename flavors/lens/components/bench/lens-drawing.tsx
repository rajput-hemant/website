import * as React from "react";
import type { Form, OpticKind } from "@/flavors/lens/lib/optics";
import { outline } from "@/flavors/lens/lib/scene/form-geometry";
import {
  cameraDistance,
  GLASS_FOV,
  GLASS_SHARE,
  project,
  type Pose,
} from "@/flavors/lens/lib/scene/pose";

const STEPS = 120;

/**
 * A coordinate as short as it can be written and still land within a
 * thousandth of a radius (a tenth of a pixel on the largest glass): every
 * plate on Projects carries several outlines of 120 points, twice over
 * (in the markup and in the page's data).
 */
const f = (n: number) => {
  const r = Math.round(n * 1000) / 1000;
  return String(r === 0 ? 0 : r).replace(/^(-?)0\./, "$1.");
};

/** Numbers run together, a space only where no minus sign parts them. */
const run = (values: readonly string[]) =>
  values.reduce(
    (out, v, i) => (i === 0 || v.startsWith("-") ? out + v : `${out} ${v}`),
    ""
  );
const DISTANCE = cameraDistance(GLASS_SHARE, GLASS_FOV);

/**
 * The outline as points in a unit circle's box, +y up. Face on (no `pose`)
 * it is the front face, turned by half the twist; at a `pose` it is the
 * glass's girdle turned and seen the way the scene sees it, so the drawn
 * poster has the live glass's silhouette.
 */
export function outlinePoints(
  form: Form,
  scale = 1,
  pose?: Pose,
  stretch = 1
): [number, number][] {
  const turn = pose ? 0 : form.twist * 0.5;
  return Array.from({ length: STEPS }, (_, i) => {
    const theta = (i / STEPS) * Math.PI * 2;
    const r = outline(theta - turn, form.sides, form.round) * scale;
    const x = Math.cos(theta) * r * stretch;
    const y = Math.sin(theta) * r;
    return pose ? project(x, y, 0, pose, DISTANCE, [0, 0]) : [x, y];
  });
}

/**
 * An open stretch of outline as an SVG path, y flipped for the screen: a
 * move to the first point, and every pair after it a line to the next.
 */
export const lineOf = (points: readonly [number, number][]) =>
  points.length === 0
    ? ""
    : `M${run(points.flatMap(([x, y]) => [f(x), f(-y)]))}`;

/** The outline as a closed SVG path, y flipped for the screen. */
export const pathOf = (points: readonly [number, number][]) =>
  `${lineOf(points)}Z`;

/**
 * The outline as a CSS `polygon()` in percent of its box (`stretch` radii
 * wide, `tall` radii tall), drawn in to `scale` of itself (the clear
 * aperture, say).
 */
export function clipPolygon(
  form: Form,
  pose?: Pose,
  stretch = 1,
  scale = 1,
  tall = 1
): string {
  return `polygon(${outlinePoints(form, scale, pose, stretch)
    .map(
      ([x, y]) => `${f(50 + (x / stretch) * 50)}% ${f(50 - (y / tall) * 50)}%`
    )
    .join(", ")})`;
}

/**
 * The lens drawn flat, face on: its outline, the bevel inside it, the soft
 * creases where the facets meet, a window of light across the top and a
 * thin split of colour at the lower edge. Over the magnified type in the
 * loupe it is the whole lens when the scene is off, and the poster until
 * the glass takes over.
 */
export function LensDrawing({
  form,
  pose,
  stretch = 1,
  kind = "singlet",
  style,
  className,
}: {
  form: Form;
  /** Draw it turned to this pose (the bench's poster); face on without. */
  pose?: Pose;
  /** Stretched sideways, as the bench stretches the glass for a long title. */
  stretch?: number;
  /** The kind of optic: a doublet shows its seam, a Fresnel its rings, a meniscus its hollow face. */
  kind?: OpticKind;
  style?: React.CSSProperties;
  className?: string;
}) {
  const id = React.useId();
  const outer = outlinePoints(form, 1, pose, stretch);
  const inner = outlinePoints(form, 0.84, pose, stretch);
  const rings =
    kind === "fresnel"
      ? [0.3, 0.44, 0.58, 0.72].map((r) =>
          outlinePoints(form, r, pose, stretch)
        )
      : [];
  const seam =
    kind === "doublet" ? outlinePoints(form, 0.6, pose, stretch) : null;
  const hollow =
    kind === "meniscus" ? outlinePoints(form, 0.66, pose, stretch) : null;
  const at = (x: number, y: number): [number, number] =>
    pose
      ? project(x * stretch, y, 0, pose, DISTANCE, [0, 0])
      : [x * stretch, y];
  const turn = pose ? 0 : form.twist * 0.5;
  // The lower stretch of the outline, drawn in to `scale` of itself.
  const fringe = (scale: number) =>
    outlinePoints(form, scale, pose, stretch).filter((_, i) => {
      const t = i / STEPS;
      return t > 0.59 && t < 0.91;
    });
  const corners: [[number, number], [number, number]][] =
    form.sides >= 3
      ? Array.from({ length: form.sides }, (_, i) => {
          const theta = (i / form.sides) * Math.PI * 2 + turn;
          const x = Math.cos(theta);
          const y = Math.sin(theta);
          return [at(x * 0.84, y * 0.84), at(x, y)];
        })
      : [];
  return (
    <svg
      viewBox={`${f(-1.02 * stretch)} -1.02 ${f(2.04 * stretch)} 2.04`}
      aria-hidden
      focusable="false"
      style={style}
      className={className}
    >
      <defs>
        <path id={`${id}-outline`} d={pathOf(outer)} />
        <linearGradient id={`${id}-light`} x1="0" y1="0" x2="0.7" y2="1">
          <stop
            offset="0"
            stopColor="var(--color-glass-key)"
            stopOpacity="0.3"
          />
          <stop
            offset="0.35"
            stopColor="var(--color-glass-key)"
            stopOpacity="0"
          />
          <stop
            offset="0.8"
            stopColor="var(--color-glass-edge)"
            stopOpacity="0"
          />
          <stop
            offset="1"
            stopColor="var(--color-glass-edge)"
            stopOpacity="0.08"
          />
        </linearGradient>
        <radialGradient id={`${id}-rim`} cx="0.5" cy="0.5" r="0.5">
          <stop
            offset="0.72"
            stopColor="var(--color-glass-edge)"
            stopOpacity="0"
          />
          <stop
            offset="1"
            stopColor="var(--color-glass-edge)"
            stopOpacity="0.14"
          />
        </radialGradient>
      </defs>
      {/* The outline is written once (unpainted, in the defs) and drawn
          three times: its rim, its light and, last, its edge. */}
      <use href={`#${id}-outline`} fill={`url(#${id}-rim)`} />
      <use href={`#${id}-outline`} fill={`url(#${id}-light)`} />
      {hollow ? (
        <path
          d={pathOf(hollow)}
          style={{ fill: "var(--color-glass-edge)" }}
          fillOpacity="0.07"
        />
      ) : null}
      {seam ? (
        <path
          d={pathOf(seam)}
          style={{
            fill: "var(--color-glass-key)",
            stroke: "var(--color-glass-edge)",
          }}
          fillOpacity="0.08"
          strokeOpacity="0.5"
          strokeWidth="0.01"
        />
      ) : null}
      {rings.map((ring, i) => (
        <path
          key={i}
          d={pathOf(ring)}
          fill="none"
          style={{ stroke: "var(--color-glass-edge)" }}
          strokeOpacity="0.3"
          strokeWidth="0.006"
        />
      ))}
      <path
        d={pathOf(inner)}
        fill="none"
        style={{ stroke: "var(--color-glass-edge)" }}
        strokeOpacity="0.18"
        strokeWidth="0.006"
      />
      {corners.map(([[x1, y1], [x2, y2]]) => (
        <line
          key={`${f(x2)}${f(y2)}`}
          x1={f(x1)}
          y1={f(-y1)}
          x2={f(x2)}
          y2={f(-y2)}
          style={{ stroke: "var(--color-glass-edge)" }}
          strokeOpacity="0.2"
          strokeWidth="0.006"
        />
      ))}
      {/* The split of colour runs in the rim, along the glass's own lower
          edge, outside the clear aperture where the plate's words sit. */}
      <path
        d={lineOf(fringe(0.945))}
        fill="none"
        style={{ stroke: "var(--color-red)" }}
        strokeOpacity="0.45"
        strokeWidth="0.012"
      />
      <path
        d={lineOf(fringe(0.93))}
        fill="none"
        style={{ stroke: "var(--color-violet)" }}
        strokeOpacity="0.45"
        strokeWidth="0.012"
      />
      <use
        href={`#${id}-outline`}
        fill="none"
        style={{ stroke: "var(--color-glass-edge)" }}
        strokeOpacity="0.62"
        strokeWidth="0.008"
      />
    </svg>
  );
}
