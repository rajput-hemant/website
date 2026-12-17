import { LazySceneLoader } from "@/flavors/ringdown/components/scene/lazy-scene-loader";
import {
  encodeBoard,
  figureItem,
} from "@/flavors/ringdown/lib/harmonograph/board";
import { engrave } from "@/flavors/ringdown/lib/harmonograph/engraving";
import {
  plateOf,
  type Figure,
  type FigureSource,
} from "@/flavors/ringdown/lib/harmonograph/figure";
import { PARTS } from "@/flavors/ringdown/lib/harmonograph/instrument";
import { cn, cssVars } from "@/flavors/ringdown/lib/utils";

import { Engraving, Leaders } from "./engraving";
import { FigureNumbers } from "./figure-caption";
import { FigureHover } from "./figure-hover";
import { NudgeButton } from "./nudge-button";

const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

/** "auto": tall below 768px, wide from it. "tall": tall at every width. */
export type StageShape = "auto" | "tall";

/** The lettered circles, placed by the model in each frame. */
function Letters({ shape }: { shape: StageShape }) {
  const wide = engrave("wide");
  const tall = engrave("tall");
  return PARTS.map((part, i) => {
    const w = wide.labels[i];
    const t = tall.labels[i];
    if (!w || !t) return null;
    return (
      <span
        key={part.letter}
        className="rd-letter absolute"
        data-stage={shape}
        style={cssVars({
          "--wx": pct(w.u),
          "--wy": pct(w.v),
          "--tx": pct(t.u),
          "--ty": pct(t.v),
        })}
      >
        {part.letter}
      </span>
    );
  });
}

/**
 * The instrument's slot: the engraving (one per frame shape) as the
 * poster, the loader that lends the session's canvas to it, the lettered
 * parts over both. Its aspect is fixed per breakpoint (4:5 tall, 2:1
 * wide), so the poster, the canvas and the letters share one layout and
 * nothing shifts. It is aria-hidden: the caption beside it says what is on
 * the table, and the plates carry the names.
 */
export function InstrumentStage({
  sources,
  focus,
  route,
  idPrefix,
  shape = "auto",
  className,
}: {
  sources: readonly FigureSource[];
  /** The figure on the table when nothing is pointed at. */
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
        "rd-stage relative aspect-[4/5] w-full overflow-hidden",
        shape === "auto" && "md:aspect-[2/1]",
        className
      )}
    >
      <div
        data-scene-poster
        aria-hidden
        className="absolute inset-0 transition-opacity duration-(--duration-ui)"
      >
        {shape === "auto" ? (
          <Engraving
            shape="wide"
            id={`${idPrefix}-wide`}
            count={sources.length}
            focus={focus}
            className="max-md:hidden"
          />
        ) : null}
        <Engraving
          shape="tall"
          id={`${idPrefix}-tall`}
          count={sources.length}
          focus={focus}
          className={shape === "auto" ? "md:hidden" : undefined}
        />
      </div>
      <LazySceneLoader route={route} />
      <FigureHover />
      <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
        {shape === "auto" ? (
          <Leaders shape="wide" className="max-md:hidden" />
        ) : null}
        <Leaders
          shape="tall"
          className={shape === "auto" ? "md:hidden" : undefined}
        />
        <Letters shape={shape} />
      </div>
    </div>
  );
}

/**
 * What is on the table, for the caption: one line per figure, stacked in
 * one cell so the caption never changes height; the page's hover (or the
 * page's own figure) shows one.
 */
export function OnTheTable({
  figures,
  focus,
  className,
}: {
  figures: readonly Figure[];
  focus: number;
  className?: string;
}) {
  return (
    <span className={cn("grid", className)}>
      {figures.map((f) => (
        <span
          key={f.index}
          data-scene-item={figureItem(f.index)}
          data-focus={f.index === focus ? "" : undefined}
          className="rd-mark rd-on-table [grid-area:1/1]"
        >
          <span className="text-ink">
            Plate {plateOf(f.index)}
            {f.name ? `, ${f.name}` : ""}
          </span>
          <FigureNumbers figure={f} className="mt-0.5" />
        </span>
      ))}
    </span>
  );
}

/** The key to the lettered parts, as a catalogue figure's caption gives it. */
export function PartsKey({ className }: { className?: string }) {
  return (
    <dl className={cn("rd-parts", className)}>
      {PARTS.map((part) => (
        <div key={part.letter}>
          <dt>{part.letter}</dt>
          <dd>{part.name}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The instrument as a figure in the catalogue: the stage, then its
 * caption (the figure's number and what is on the table, the key to its
 * parts) and the invitation to set it swinging, shown only while the live
 * instrument is there.
 */
export function Instrument({
  sources,
  figures,
  focus,
  route,
  idPrefix,
  number,
  shape = "auto",
  className,
}: {
  sources: readonly FigureSource[];
  figures: readonly Figure[];
  focus: number;
  route: string;
  idPrefix: string;
  /** The figure's number in the catalogue: "Fig. 1". */
  number: number;
  shape?: StageShape;
  className?: string;
}) {
  const stacked = shape === "tall";
  return (
    <figure className={cn("rd-instrument", className)}>
      <InstrumentStage
        sources={sources}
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
        <span className={cn("grid gap-1", !stacked && "lg:col-span-4")}>
          <span className="label">Fig. {number}. The instrument</span>
          {figures.length > 0 ? (
            <OnTheTable figures={figures} focus={focus} />
          ) : (
            <span>The card is blank.</span>
          )}
        </span>
        <PartsKey className={cn(!stacked && "lg:col-span-5")} />
        <span
          data-print="hide"
          className={cn(
            "rd-live-hint grid content-start gap-1",
            !stacked && "lg:col-span-3 lg:justify-items-end lg:text-right"
          )}
        >
          <span className="label">
            <span className="fine:hidden">Drag across it to push</span>
            <span className="hidden fine:inline">
              Click or drag across it to push
            </span>
          </span>
          <NudgeButton />
        </span>
      </figcaption>
    </figure>
  );
}
