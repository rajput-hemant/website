import { LazySceneLoader } from "@/flavors/nephele/components/scene/lazy-scene-loader";
import { levelOf } from "@/flavors/nephele/lib/ascent";
import { cloudItem, encodeBoard } from "@/flavors/nephele/lib/atlas/board";
import {
  classification,
  km,
  plateOf,
  type Cloud,
  type CloudSource,
} from "@/flavors/nephele/lib/atlas/cloud";
import {
  ascentZoom,
  axisFor,
  frameWidth,
  labelsFor,
  partsOf,
  riseOf,
  tickText,
  type Shape,
} from "@/flavors/nephele/lib/atlas/frame";
import { cn, cssVars } from "@/flavors/nephele/lib/utils";

import { CarriedParts } from "./carried-parts";
import { CloudShape } from "./cloud-drawing";
import { CloudHover } from "./cloud-hover";
import { GustButton } from "./gust-button";
import { ObservedAt } from "./observed-at";

const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

/**
 * "auto": tall below 768px, wide from it. "tall": tall at every width.
 * "ascent": tall, at the altimeter's scale (the Projects window).
 */
export type StageShape = "auto" | "tall" | "ascent";

/** The one frame a stage draws in below 768px (and at every width but for "auto"). */
const narrowOf = (shape: StageShape): Shape =>
  shape === "ascent" ? "ascent" : "tall";

/**
 * A cloud's marks: which cloud, whether it is the page's own, and the
 * level it is met at (`--lvl`, km), which the ascent's window reads to set
 * each cloud at its height on the tape.
 */
const mark = (cloud: Cloud, focus: number) => ({
  "data-scene-item": cloudItem(cloud.index),
  "data-focus": cloud.index === focus ? "" : undefined,
  style: cssVars({
    "--lvl": levelOf(cloud).toFixed(3),
    "--zoom": ascentZoom(cloud).toFixed(3),
  }),
});

/** Every cloud on the page in one frame; only the page's own (or the pointed-at) shows. */
function Poster({
  clouds,
  focus,
  shape,
  idPrefix,
  className,
}: {
  clouds: readonly Cloud[];
  focus: number;
  shape: Shape;
  idPrefix: string;
  className?: string | undefined;
}) {
  return (
    <svg
      viewBox={`0 0 ${frameWidth(shape)} 1000`}
      aria-hidden
      focusable="false"
      data-shape={shape}
      className={cn("nf-poster absolute inset-0 block size-full", className)}
    >
      {clouds.map((c) => (
        <g
          key={c.index}
          {...mark(c, focus)}
          className="nf-mark nf-poster-cloud"
        >
          <CloudShape
            cloud={c}
            shape={shape}
            id={`${idPrefix}-${shape}-${c.index}`}
          />
        </g>
      ))}
    </svg>
  );
}

/** A part's share of the wind's carry, for the CSS that moves it with the cloud. */
const rise = (h: number) => ({
  "--h": h.toFixed(3),
  "--h2": (h * h).toFixed(3),
});

const AXIS_TYPE: Record<Shape, number> = {
  wide: 17,
  tall: 27,
  plate: 22,
  ascent: 27,
};

/**
 * A plate's altitude axis, true to its own scale: the ground when it is in
 * the frame, kilometres up the margin, and the cloud's base to summit
 * bracketed in the accent.
 */
function AltitudeAxis({ cloud, shape }: { cloud: Cloud; shape: Shape }) {
  const a = axisFor(cloud, shape);
  const size = AXIS_TYPE[shape];
  const w = frameWidth(shape);
  return (
    <g className="nf-axis">
      {a.ground !== null ? (
        <g className="nf-ground">
          <rect
            x="0"
            y={a.ground.toFixed(1)}
            width={w}
            height={(1000 - a.ground).toFixed(1)}
          />
          <path d={`M0 ${a.ground.toFixed(1)}H${w}`} />
        </g>
      ) : null}
      <path
        d={`M${a.x.toFixed(1)} ${a.v0.toFixed(1)}V${a.v1.toFixed(1)}`}
        className="nf-axis-line"
      />
      {a.ticks.map((t) => (
        <g key={t.km}>
          <path
            d={`M${(a.x - (t.major ? 12 : 6)).toFixed(1)} ${t.v.toFixed(1)}H${a.x.toFixed(1)}`}
            className="nf-axis-line"
          />
          {t.major ? (
            <text
              x={(a.x - 18).toFixed(1)}
              y={t.v.toFixed(1)}
              fontSize={size}
              className="nf-axis-label"
            >
              {tickText(t.km)}
            </text>
          ) : null}
        </g>
      ))}
      <text
        x={(a.x - 18).toFixed(1)}
        y={(a.v0 - size * 0.9).toFixed(1)}
        fontSize={size}
        className="nf-axis-label"
      >
        km
      </text>
      <path
        d={`M${(a.x + 5).toFixed(1)} ${a.top.toFixed(1)}h9V${a.base.toFixed(1)}h-9`}
        className="nf-bracket-casing"
      />
      <path
        d={`M${(a.x + 5).toFixed(1)} ${a.top.toFixed(1)}h9V${a.base.toFixed(1)}h-9`}
        className="nf-bracket"
      />
    </g>
  );
}

/** Each cloud's axis and the leaders from its letters to its parts, in frame units. */
function Leaders({
  clouds,
  focus,
  shape,
  className,
}: {
  clouds: readonly Cloud[];
  focus: number;
  shape: Shape;
  className?: string | undefined;
}) {
  return (
    <svg
      viewBox={`0 0 ${frameWidth(shape)} 1000`}
      aria-hidden
      focusable="false"
      style={cssVars({ "--fw": String(frameWidth(shape)) })}
      className={cn("absolute inset-0 block size-full", className)}
    >
      {clouds.map((c) => (
        <g key={c.index} {...mark(c, focus)} className="nf-mark nf-leaders">
          <AltitudeAxis cloud={c} shape={shape} />
          {labelsFor(c, shape).map((l) => (
            <g
              key={l.letter}
              className="nf-carried"
              style={cssVars(rise(riseOf(c, shape, l)))}
            >
              <path
                d={`M${l.leader[0][0].toFixed(1)} ${l.leader[0][1].toFixed(1)}L${l.leader[1][0].toFixed(1)} ${l.leader[1][1].toFixed(1)}`}
                className="nf-leader"
              />
              <circle
                cx={l.ax.toFixed(1)}
                cy={l.ay.toFixed(1)}
                r="3.2"
                className="nf-anchor"
              />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

/** The lettered rings, placed by the model in each frame. */
function Letters({
  clouds,
  focus,
  shape,
}: {
  clouds: readonly Cloud[];
  focus: number;
  shape: StageShape;
}) {
  const narrow = narrowOf(shape);
  return clouds.map((c) => {
    const wide = labelsFor(c, "wide");
    const tall = labelsFor(c, narrow);
    return (
      <span key={c.index} {...mark(c, focus)} className="nf-mark nf-letters">
        {tall.map((t, i) => {
          const w = wide[i];
          if (!w) return null;
          return (
            <span
              key={t.letter}
              className="nf-letter absolute"
              data-stage={shape}
              style={cssVars({
                "--wx": pct(w.u),
                "--wy": pct(w.v),
                "--tx": pct(t.u),
                "--ty": pct(t.v),
                ...rise(riseOf(c, narrow, t)),
              })}
            >
              {t.letter}
            </span>
          );
        })}
      </span>
    );
  });
}

/**
 * The plate's stage: the sky (a CSS wash with the glow of the sun or the
 * moon), the drawn clouds as the poster, the loader that lends the
 * session's canvas to it, the altitude scale and the lettered parts over
 * both. Its aspect is fixed per breakpoint (4:5 tall, 2:1 wide), so the
 * poster, the canvas and the letters share one layout and nothing shifts.
 * It is aria-hidden: the caption says what is on the plate, and the
 * plates carry the names.
 */
export function SkyStage({
  sources,
  clouds,
  focus,
  route,
  idPrefix,
  shape = "auto",
  className,
}: {
  sources: readonly CloudSource[];
  clouds: readonly Cloud[];
  /** The cloud on the plate when nothing is pointed at. */
  focus: number;
  route: string;
  idPrefix: string;
  shape?: StageShape;
  className?: string;
}) {
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={encodeBoard(sources, focus)}
      data-stage={shape}
      className={cn(
        "nf-stage relative overflow-hidden",
        // The ascent's window sizes its own stage, to the column's height.
        shape !== "ascent" && "aspect-[4/5] w-full",
        shape === "auto" && "md:aspect-[2/1]",
        className
      )}
    >
      {/*
       * No fade of its own: when the scene steps down, the drawn sky is
       * back on the frame the live one leaves, with no empty sky between.
       * The first handoff to the live sky fades by the loader's own rule.
       */}
      <div data-scene-poster aria-hidden className="absolute inset-0">
        {shape === "auto" ? (
          <Poster
            clouds={clouds}
            focus={focus}
            shape="wide"
            idPrefix={idPrefix}
            className="max-md:hidden"
          />
        ) : null}
        <Poster
          clouds={clouds}
          focus={focus}
          shape={narrowOf(shape)}
          idPrefix={idPrefix}
          className={shape === "auto" ? "md:hidden" : undefined}
        />
      </div>
      <LazySceneLoader route={route} />
      <CloudHover />
      <CarriedParts />
      <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
        {shape === "auto" ? (
          <Leaders
            clouds={clouds}
            focus={focus}
            shape="wide"
            className="max-md:hidden"
          />
        ) : null}
        <Leaders
          clouds={clouds}
          focus={focus}
          shape={narrowOf(shape)}
          className={shape === "auto" ? "md:hidden" : undefined}
        />
        <Letters clouds={clouds} focus={focus} shape={shape} />
      </div>
    </div>
  );
}

/** The cloud's register line: genus and species, base, summit and breadth. */
export function CloudNumbers({
  cloud,
  className,
}: {
  cloud: Cloud;
  className?: string;
}) {
  return (
    <span className={cn("nf-numbers", className)}>
      <span>
        <abbr title="Base above the observer" className="no-underline">
          Base
        </abbr>{" "}
        {km(cloud.base)}
      </span>
      <span>
        <abbr title="Summit above the observer" className="no-underline">
          Top
        </abbr>{" "}
        {km(cloud.top)}
      </span>
      <span>
        <abbr title="Breadth across the sky" className="no-underline">
          Across
        </abbr>{" "}
        {km(cloud.extent)}
      </span>
    </span>
  );
}

/**
 * What is on the plate, for the caption: one line per cloud, stacked in
 * one cell so the caption never changes height; the page's hover (or the
 * page's own cloud) shows one.
 */
export function OnThePlate({
  clouds,
  focus,
  className,
}: {
  clouds: readonly Cloud[];
  focus: number;
  className?: string;
}) {
  return (
    <span className={cn("grid", className)}>
      {clouds.map((c) => (
        <span
          key={c.index}
          {...mark(c, focus)}
          className="nf-mark nf-on-plate [grid-area:1/1]"
        >
          <span className="text-ink">
            Plate {plateOf(c.index)}
            {c.name ? `, ${c.name}` : ""}
          </span>
          <span className="caption italic">{classification(c)}</span>
          <CloudNumbers cloud={c} className="mt-0.5" />
        </span>
      ))}
    </span>
  );
}

/** The key to the lettered parts, per cloud, stacked like the plate's line. */
export function PartsKey({
  clouds,
  focus,
  className,
}: {
  clouds: readonly Cloud[];
  focus: number;
  className?: string;
}) {
  return (
    <span className={cn("grid", className)}>
      {clouds.map((c) => {
        const values = [km(c.top), km(c.base), null];
        return (
          <dl
            key={c.index}
            {...mark(c, focus)}
            className="nf-mark nf-parts [grid-area:1/1]"
          >
            {partsOf(c).map((part, i) => (
              <div key={part.letter}>
                <dt>{part.letter}</dt>
                <dd>
                  {part.name}
                  {values[i] ? (
                    <span className="text-faint figures">, {values[i]}</span>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
        );
      })}
    </span>
  );
}

/**
 * The sky as a plate in the register: the stage, then its caption (the
 * figure's number, the observer's note, what is on the plate and the key
 * to its parts) and the invitation to raise a wind, shown only while the
 * live sky is there.
 */
export function Sky({
  sources,
  clouds,
  focus,
  route,
  idPrefix,
  number,
  shape = "auto",
  className,
}: {
  sources: readonly CloudSource[];
  clouds: readonly Cloud[];
  focus: number;
  route: string;
  idPrefix: string;
  /** The figure's number on the page: "Fig. 1". */
  number: number;
  shape?: StageShape;
  className?: string;
}) {
  const stacked = shape === "tall";
  return (
    <figure className={cn("nf-sky", className)}>
      <SkyStage
        sources={sources}
        clouds={clouds}
        focus={focus}
        route={route}
        idPrefix={idPrefix}
        shape={shape}
      />
      <figcaption
        className={cn(
          "mt-5 grid gap-x-10 gap-y-4 text-sm text-soft",
          !stacked && "lg:grid-cols-12"
        )}
      >
        <span
          className={cn(
            "grid content-start gap-1",
            !stacked && "lg:col-span-5"
          )}
        >
          <span className="label">
            Fig. {number}. The sky over the register
          </span>
          {clouds.length > 0 ? (
            <OnThePlate clouds={clouds} focus={focus} />
          ) : (
            <span>The sky is clear.</span>
          )}
        </span>
        {clouds.length > 0 ? (
          <PartsKey
            clouds={clouds}
            focus={focus}
            className={cn(!stacked && "lg:col-span-4")}
          />
        ) : null}
        <span
          className={cn(
            "grid content-start gap-1",
            !stacked && "lg:col-span-3 lg:justify-items-end lg:text-right"
          )}
        >
          <span className="text-faint">
            <ObservedAt />
          </span>
          <span
            data-print="hide"
            className="nf-live-hint grid content-start gap-1"
          >
            <span className="label">
              <span className="fine:hidden">
                Drag sideways across the sky for wind
              </span>
              <span className="hidden fine:inline">
                Move across the sky and the wind follows
              </span>
            </span>
            <GustButton />
          </span>
        </span>
      </figcaption>
    </figure>
  );
}
