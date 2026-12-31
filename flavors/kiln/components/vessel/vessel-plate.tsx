import type * as React from "react";
import { cutDepth, planePaths } from "@/flavors/kiln/lib/vessel/cut";
import { ELEVATION, type Plate } from "@/flavors/kiln/lib/vessel/plate";

const COS = Math.cos(ELEVATION);
const SIN = Math.sin(ELEVATION);

/** The pot's own box in plate units: its width, lip to shadow. */
export function cropBox(plate: Plate) {
  const r = plate.section.radius + 10;
  const top = plate.top - 6;
  return `${-r} ${top} ${r * 2} ${-top + plate.shadow.ry}`;
}

const n = (v: number) => String(Math.round(v * 100) / 100);

/**
 * The iron speckle as one path of round dots (two half arcs each) rather
 * than a circle element per dot: the same picture in about half the markup.
 */
export function speckleDots(
  speckles: readonly { x: number; y: number; r: number }[]
) {
  return speckles
    .map(
      ({ x, y, r }) =>
        `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0`
    )
    .join("");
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
   * The wire, 0 (whole) to 1 (through the axis): a plane drawn through the
   * pot toward the camera, as the live cut is. The clay it passes through
   * and the hollow behind it are drawn where the plane stands.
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
  const dots = speckleDots(plate.speckles);
  const wire =
    cut > 0
      ? planePaths(section, cutDepth(section, cut), COS, SIN)
      : { face: "", hollow: "" };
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
          id={`${id}-shine`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2="0"
          y2={plate.top}
        >
          {plate.shine.map((stop, i) => (
            <stop
              key={i}
              offset={stop.offset}
              stopColor="#fff"
              stopOpacity={stop.value}
            />
          ))}
        </linearGradient>
        {/*
          The dip's unevenness, as the shader's noise has it: patches where
          the glaze ran thick, about 22 mm across.
        */}
        <filter
          id={`${id}-mottle`}
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
          {...box}
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.045"
            numOctaves={2}
            seed={plate.params.seed % 1000}
          />
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2.4 0 0 0 -1.05" />
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
        <mask id={`${id}-shine-mask`}>
          <rect {...box} fill={url("shine")} />
        </mask>
        <linearGradient id={`${id}-across`} x1="0" x2="1" y1="0" y2="0">
          {plate.across.map((stop) => (
            <stop
              key={stop.offset}
              offset={stop.offset}
              stopColor={stop.color}
            />
          ))}
        </linearGradient>
        <linearGradient id={`${id}-gloss`} x1="0" x2="1" y1="0" y2="0">
          {plate.window.map((stop) => (
            <stop
              key={stop.offset}
              offset={stop.offset}
              stopColor="#fff"
              stopOpacity={stop.value}
            />
          ))}
        </linearGradient>
        {wire.face ? (
          <linearGradient id={`${id}-hollow-wall`} x1="0" x2="0" y1="0" y2="1">
            {plate.hollow.map((stop) => (
              <stop
                key={stop.offset}
                offset={stop.offset}
                stopColor={stop.color}
              />
            ))}
          </linearGradient>
        ) : null}
        <linearGradient id={`${id}-well`} x1="0" x2="0" y1="0" y2="1">
          {plate.inside.map((stop) => (
            <stop
              key={stop.offset}
              offset={stop.offset}
              stopColor={stop.color}
            />
          ))}
        </linearGradient>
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
          <rect {...box} fill={colors.fired} />
          <path
            d={plate.rings}
            fill="none"
            stroke={colors.iron}
            strokeOpacity="0.14"
            strokeWidth="0.5"
          />
          <g clipPath={url("glaze")}>
            <rect {...box} fill={url("bands")} />
            <rect
              {...box}
              fill={colors.mottle}
              opacity={colors.mottleOpacity}
              filter={url("mottle")}
            />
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
          <path d={dots} fill={colors.iron} fillOpacity="0.62" />
          {/* The fall of light round the pot, and the theme's dimmer room. */}
          <rect {...box} fill={url("across")} className="plate-shade" />
          <rect {...box} className="plate-shade plate-room" />
          <g clipPath={url("glaze")} mask={url("shine-mask")}>
            <rect {...box} fill={url("gloss")} />
          </g>
        </g>

        {fracture ? null : (
          <g>
            {/*
              The lip's broad top in the rim's colour (tenmoku's rust), and
              inside it the far wall, thin glaze at the lip into shade.
            */}
            <ellipse
              cx="0"
              cy={plate.mouth.cy}
              rx={plate.mouth.lip.rx}
              ry={plate.mouth.lip.ry}
              fill={colors.rim}
            />
            <ellipse
              cx="0"
              cy={plate.mouth.openCy}
              rx={plate.mouth.rx}
              ry={plate.mouth.ry}
              fill={url("well")}
            />
            {/* The theme's dimmer room, as over the body. */}
            <ellipse
              cx="0"
              cy={plate.mouth.cy}
              rx={plate.mouth.lip.rx}
              ry={plate.mouth.lip.ry}
              className="plate-shade plate-room"
            />
          </g>
        )}
      </g>

      {wire.face ? (
        <g data-section-drawing="">
          {/*
            The live cap is one flat face with no outline: a hairline of its
            own colour closes the seam where the two halves meet.
          */}
          <path
            d={wire.face}
            fill={colors.clay}
            stroke={colors.clay}
            strokeWidth="0.5"
            strokeLinejoin="round"
          />
          <clipPath id={`${id}-hollow`}>
            <path d={wire.hollow} />
          </clipPath>
          <g clipPath={url("hollow")}>
            <rect {...box} fill={url("hollow-wall")} />
            {/* The inside is the same speckled clay, lit from the window side. */}
            <path d={dots} fill={colors.iron} fillOpacity="0.4" />
            <rect {...box} fill={url("across")} className="plate-shade" />
          </g>
        </g>
      ) : null}
    </svg>
  );
}
