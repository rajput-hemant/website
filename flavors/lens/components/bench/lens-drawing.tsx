import * as React from "react";
import type { Form } from "@/flavors/lens/lib/optics";
import { outline } from "@/flavors/lens/lib/scene/form-geometry";

const STEPS = 120;
const f = (n: number) => n.toFixed(4);

/** The front face's outline as points on a unit circle's box, +y up. */
export function outlinePoints(form: Form, scale = 1): [number, number][] {
  const turn = form.twist * 0.5;
  return Array.from({ length: STEPS }, (_, i) => {
    const theta = (i / STEPS) * Math.PI * 2;
    const r = outline(theta - turn, form.sides, form.round) * scale;
    return [Math.cos(theta) * r, Math.sin(theta) * r];
  });
}

/** The outline as an SVG path, y flipped for the screen. */
const pathOf = (points: [number, number][]) =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(-y)}`).join("") + "Z";

/** The outline as a CSS `polygon()` in percent of a square box. */
export function clipPolygon(form: Form): string {
  return `polygon(${outlinePoints(form)
    .map(([x, y]) => `${f(50 + x * 50)}% ${f(50 - y * 50)}%`)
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
  className,
}: {
  form: Form;
  className?: string;
}) {
  const id = React.useId();
  const outer = outlinePoints(form);
  const inner = outlinePoints(form, 0.84);
  const corners: [number, number][] =
    form.sides >= 3
      ? Array.from({ length: form.sides }, (_, i) => {
          const theta = (i / form.sides) * Math.PI * 2 + form.twist * 0.5;
          return [Math.cos(theta), Math.sin(theta)];
        })
      : [];
  return (
    <svg
      viewBox="-1.02 -1.02 2.04 2.04"
      aria-hidden
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient id={`${id}-light`} x1="0" y1="0" x2="0.7" y2="1">
          <stop
            offset="0"
            stopColor="var(--color-glass-key)"
            stopOpacity="0.55"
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
            stopOpacity="0.16"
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
            stopOpacity="0.28"
          />
        </radialGradient>
      </defs>
      <path d={pathOf(outer)} fill={`url(#${id}-rim)`} />
      <path d={pathOf(outer)} fill={`url(#${id}-light)`} />
      <path
        d={pathOf(inner)}
        fill="none"
        style={{ stroke: "var(--color-glass-edge)" }}
        strokeOpacity="0.18"
        strokeWidth="0.006"
      />
      {corners.map(([x, y]) => (
        <line
          key={`${f(x)}${f(y)}`}
          x1={f(x * 0.84)}
          y1={f(-y * 0.84)}
          x2={f(x)}
          y2={f(-y)}
          style={{ stroke: "var(--color-glass-edge)" }}
          strokeOpacity="0.2"
          strokeWidth="0.006"
        />
      ))}
      <path
        d="M-0.62 0.58 A0.86 0.86 0 0 0 0.58 0.62"
        fill="none"
        style={{ stroke: "var(--color-red)" }}
        strokeOpacity="0.45"
        strokeWidth="0.012"
      />
      <path
        d="M-0.6 0.6 A0.86 0.86 0 0 0 0.6 0.6"
        fill="none"
        style={{ stroke: "var(--color-violet)" }}
        strokeOpacity="0.45"
        strokeWidth="0.012"
      />
      <path
        d={pathOf(outer)}
        fill="none"
        style={{ stroke: "var(--color-glass-edge)" }}
        strokeOpacity="0.62"
        strokeWidth="0.008"
      />
    </svg>
  );
}
