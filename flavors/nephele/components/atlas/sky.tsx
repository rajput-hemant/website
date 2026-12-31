import { LazySceneLoader } from "@/flavors/nephele/components/scene/lazy-scene-loader";
import { encodeBoard } from "@/flavors/nephele/lib/atlas/board";
import {
  classification,
  km,
  plateOf,
  type Cloud,
  type CloudSource,
} from "@/flavors/nephele/lib/atlas/cloud";
import {
  labelsFor,
  partsOf,
  riseOf,
  type Shape,
} from "@/flavors/nephele/lib/atlas/frame";
import { cn, cssVars } from "@/flavors/nephele/lib/utils";

import { CarriedParts } from "./carried-parts";
import { CloudHover } from "./cloud-hover";
import { mark, rise } from "./drawn";
import { GustButton } from "./gust-button";
import { LazyLeaders, LazyPoster } from "./lazy-drawings";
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
          <LazyPoster
            clouds={clouds}
            focus={focus}
            shape="wide"
            idPrefix={idPrefix}
            className="max-md:hidden"
          />
        ) : null}
        <LazyPoster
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
          <LazyLeaders
            clouds={clouds}
            focus={focus}
            shape="wide"
            className="max-md:hidden"
          />
        ) : null}
        <LazyLeaders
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
        {km(cloud.across)}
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
