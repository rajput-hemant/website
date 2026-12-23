import type * as React from "react";
import { hollowPath, sectionPath } from "@/flavors/kiln/lib/vessel/cut";
import {
  ELEVATION,
  SHELF_LINE,
  type Plate,
} from "@/flavors/kiln/lib/vessel/plate";

const COS = Math.cos(ELEVATION);

/** Cylinder shading across the pot, as the studio's window light falls on it. */
const TURN: readonly [number, string, number][] = [
  [0, "#000", 0.46],
  [0.1, "#000", 0.2],
  [0.27, "#fff", 0.12],
  [0.42, "#fff", 0],
  [0.62, "#000", 0],
  [0.86, "#000", 0.24],
  [1, "#000", 0.5],
];

/** The pot's own box in plate units: its width, lip to shadow. */
export function cropBox(plate: Plate) {
  const r = plate.section.radius + 10;
  const top = plate.top - 6;
  return `${-r} ${top} ${r * 2} ${-top + plate.shadow.ry}`;
}

/**
 * A pot drawn flat, as a catalogue plate: the bare clay, the glaze down to
 * its dipped edge (thick and thin by height), the iron speckle, crackle and
 * crawl, cylinder shade, the window's reflection where the glaze is glossy,
 * the mouth and its shadow. The same plate is the poster under the live
 * pot, the shelf thumbnail, the print and the no-WebGL view. `id` must be
 * unique on the page (it names the gradients).
 */
export function VesselPlate({
  plate,
  id,
  className,
  shadow = true,
  crop = false,
  style,
  fracture,
  place,
  cut = 0,
}: {
  plate: Plate;
  id: string;
  className?: string;
  shadow?: boolean;
  /** Frame the pot alone, at its own size, rather than on the stage. */
  crop?: boolean;
  style?: React.CSSProperties;
  /** A clip path in plate units: what is left of a pot that broke in the kiln. */
  fracture?: string;
  /** Where to sit inside a parent SVG, for a plate nested in a drawing. */
  place?: { x: number; y: number; width: number; height: number };
  /**
   * The half-section drawn over the right half, 0 (none) to 1 (drawn): the
   * clay of the wall hatched as a potter's profile, the hollow behind it,
   * and the axis. The paper form of the live cut.
   */
  cut?: number;
}) {
  const { colors, section } = plate;
  const r = section.radius + 2;
  const box = {
    x: -r,
    y: plate.top - 12,
    width: r * 2,
    height: -plate.top + 16,
  };
  const url = (name: string) => `url(#${id}-${name})`;
  const gloss = colors.gloss;
  return (
    <svg
      viewBox={crop ? cropBox(plate) : plate.viewBox}
      preserveAspectRatio={crop ? "xMidYMax meet" : "xMidYMid meet"}
      aria-hidden
      focusable="false"
      className={className}
      style={style}
      {...place}
    >
      <defs>
        <clipPath id={`${id}-body`}>
          <path d={plate.body} />
        </clipPath>
        {fracture ? (
          <clipPath id={`${id}-fracture`}>
            <path d={fracture} />
          </clipPath>
        ) : null}
        <clipPath id={`${id}-glaze`}>
          <path d={plate.glazed} />
        </clipPath>
        <linearGradient
          id={`${id}-bands`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2="0"
          y2={plate.top}
        >
          {plate.bands.map((band, i) => (
            <stop key={i} offset={band.offset} stopColor={band.color} />
          ))}
        </linearGradient>
        <linearGradient
          id={`${id}-light`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2="0"
          y2={plate.top}
        >
          {plate.light.map((stop, i) => (
            <stop
              key={i}
              offset={stop.offset}
              stopColor={stop.value < 0 ? "#000" : "#fff"}
              stopOpacity={
                stop.value < 0
                  ? Math.min(0.5, -stop.value * 0.55)
                  : Math.min(0.16, stop.value * 0.16)
              }
            />
          ))}
        </linearGradient>
        <linearGradient id={`${id}-turn`} x1="0" x2="1" y1="0" y2="0">
          {TURN.map(([offset, color, opacity]) => (
            <stop
              key={offset}
              offset={offset}
              stopColor={color}
              stopOpacity={opacity}
            />
          ))}
        </linearGradient>
        <linearGradient id={`${id}-gloss`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0.18" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.25" stopColor="#fff" stopOpacity={gloss * 0.22} />
          <stop offset="0.29" stopColor="#fff" stopOpacity={gloss * 0.5} />
          <stop offset="0.34" stopColor="#fff" stopOpacity={gloss * 0.12} />
          <stop offset="0.4" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.8" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.86" stopColor="#fff" stopOpacity={gloss * 0.12} />
          <stop offset="0.9" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-well`} x1="0" x2="0" y1="0" y2="1">
          {plate.inside.map((stop) => (
            <stop
              key={stop.offset}
              offset={stop.offset}
              stopColor={stop.color}
            />
          ))}
        </linearGradient>
        {cut > 0 ? (
          <>
            <linearGradient
              id={`${id}-room`}
              gradientUnits="userSpaceOnUse"
              x1="0"
              x2="0"
              y1={-plate.span * SHELF_LINE}
              y2={plate.span * (1 - SHELF_LINE)}
            >
              <stop offset="0.765" style={{ stopColor: "var(--color-wall)" }} />
              <stop
                offset="0.765"
                style={{ stopColor: "var(--color-shelf)" }}
              />
            </linearGradient>
            <pattern
              id={`${id}-hatch`}
              patternUnits="userSpaceOnUse"
              width="3.2"
              height="3.2"
              patternTransform="rotate(45)"
            >
              <rect width="3.2" height="3.2" fill={colors.clay} />
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="3.2"
                stroke={colors.iron}
                strokeOpacity="0.55"
                strokeWidth="0.55"
              />
            </pattern>
            <clipPath id={`${id}-right`}>
              <rect
                x="0"
                y={plate.top - 30}
                width={r + 30}
                height={-plate.top + 40}
              />
            </clipPath>
          </>
        ) : null}
        <radialGradient id={`${id}-shadow`}>
          <stop offset="0" stopColor="#2a1c10" stopOpacity="0.42" />
          <stop offset="0.55" stopColor="#2a1c10" stopOpacity="0.16" />
          <stop offset="1" stopColor="#2a1c10" stopOpacity="0" />
        </radialGradient>
      </defs>

      {shadow ? (
        <ellipse
          cx="0"
          cy="0"
          rx={plate.shadow.rx}
          ry={plate.shadow.ry}
          fill={url("shadow")}
        />
      ) : null}

      <g clipPath={fracture ? url("fracture") : undefined}>
        <g clipPath={url("body")}>
          <rect {...box} fill={colors.clay} />
          <path
            d={plate.rings}
            fill="none"
            stroke={colors.iron}
            strokeOpacity="0.14"
            strokeWidth="0.5"
          />
          <g clipPath={url("glaze")}>
            <rect {...box} fill={url("bands")} />
            {plate.crackle ? (
              <path
                d={plate.crackle}
                fill="none"
                stroke={colors.pool}
                strokeOpacity="0.5"
                strokeWidth="0.35"
                strokeLinecap="round"
              />
            ) : null}
            {plate.crawl.map((c, i) => (
              <ellipse
                key={i}
                cx={c.x}
                cy={c.y}
                rx={c.rx}
                ry={c.ry}
                fill={colors.clay}
                stroke={colors.pool}
                strokeOpacity="0.35"
                strokeWidth="0.6"
              />
            ))}
          </g>
          {plate.speckles.map((s, i) => (
            <circle
              key={i}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill={colors.iron}
              fillOpacity="0.62"
            />
          ))}
          <rect {...box} fill={url("light")} />
          <rect {...box} fill={url("turn")} />
          <g clipPath={url("glaze")}>
            <rect {...box} fill={url("gloss")} />
          </g>
        </g>

        {fracture ? null : (
          <ellipse
            cx="0"
            cy={plate.mouth.cy}
            rx={plate.mouth.rx}
            ry={plate.mouth.ry}
            fill={url("well")}
            stroke={colors.lip}
            strokeWidth="0.9"
          />
        )}
      </g>

      {cut > 0 ? (
        <g opacity={Math.min(1, cut * 1.6)} data-section-drawing="">
          <g clipPath={url("right")}>
            <path d={plate.body} fill={url("room")} />
            <ellipse
              cx="0"
              cy={plate.mouth.cy}
              rx={plate.mouth.rx + 1}
              ry={plate.mouth.ry + 1}
              fill={url("room")}
            />
          </g>
          <path d={hollowPath(section, COS)} fill={url("well")} />
          <path
            d={sectionPath(section, COS)}
            fill={url("hatch")}
            stroke={colors.lip}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <line
            x1="0"
            x2="0"
            y1={plate.top - 14}
            y2="6"
            stroke={colors.iron}
            strokeOpacity="0.6"
            strokeWidth="0.5"
            strokeDasharray="9 2.5 1.5 2.5"
          />
        </g>
      ) : null}
    </svg>
  );
}
