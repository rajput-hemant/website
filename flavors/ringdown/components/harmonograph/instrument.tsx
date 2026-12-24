import type * as React from "react";
import { LazySceneLoader } from "@/flavors/ringdown/components/scene/lazy-scene-loader";
import {
  encodeBoard,
  figureItem,
} from "@/flavors/ringdown/lib/harmonograph/board";
import { engrave } from "@/flavors/ringdown/lib/harmonograph/engraving";
import {
  plateOf,
  trace,
  type Figure,
  type FigureSource,
} from "@/flavors/ringdown/lib/harmonograph/figure";
import { PARTS } from "@/flavors/ringdown/lib/harmonograph/instrument";
import {
  arcProfile,
  figurePath,
} from "@/flavors/ringdown/lib/harmonograph/path";
import { cn, cssVars } from "@/flavors/ringdown/lib/utils";

import { Engraving, Leaders } from "./engraving";
import { FigureNumbers } from "./figure-caption";
import { FigureHover } from "./figure-hover";
import { NudgeButton } from "./nudge-button";
import { PosterPen } from "./poster-pen";
import { PosterPush } from "./poster-push";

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
  dial = false,
  reveal,
  intro,
  parts = true,
  className,
}: {
  sources: readonly FigureSource[];
  /** Letter the parts (A to E) over the drawing. */
  parts?: boolean;
  /** The page's figure as a path, inked by the reader's scroll. */
  reveal?: string | undefined;
  /** The page's own figure, drawn on the page's pen clock as it opens. */
  intro?: Figure | undefined;
  /** The figure on the table when nothing is pointed at. */
  focus: number;
  route: string;
  idPrefix: string;
  shape?: StageShape;
  /** The dials' figure is on the card when nothing is pointed at. */
  dial?: boolean;
  className?: string;
}) {
  const line = intro ? trace(intro) : null;
  const introPath = line ? figurePath(line) : undefined;
  // Scroll holds the pen where the figure is revealed: no push there.
  const push = reveal === undefined;
  return (
    <div
      data-scene-slot
      data-intro={intro ? "" : undefined}
      data-scene-route={route}
      data-scene-board={encodeBoard(sources, focus)}
      data-stage={shape}
      data-push={push ? "" : undefined}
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
            dial={dial}
            reveal={reveal}
            intro={introPath}
            push={push}
            className="max-md:hidden"
          />
        ) : null}
        <Engraving
          shape="tall"
          id={`${idPrefix}-tall`}
          count={sources.length}
          focus={focus}
          dial={dial}
          reveal={reveal}
          intro={introPath}
          push={push}
          className={shape === "auto" ? "md:hidden" : undefined}
        />
      </div>
      {intro && line ? (
        <PosterPen swings={intro.swings} arc={arcProfile(line)} />
      ) : null}
      {push ? <PosterPush /> : null}
      <LazySceneLoader route={route} />
      <FigureHover />
      {parts ? (
        <div
          aria-hidden
          className="rd-parts-overlay pointer-events-none absolute inset-0 z-20"
        >
          {shape === "auto" ? (
            <Leaders shape="wide" className="max-md:hidden" />
          ) : null}
          <Leaders
            shape="tall"
            className={shape === "auto" ? "md:hidden" : undefined}
          />
          <Letters shape={shape} />
        </div>
      ) : null}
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
  idle,
  className,
}: {
  figures: readonly Figure[];
  focus: number;
  /** The line shown when nothing is pointed at, in place of the page's own figure. */
  idle?: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("grid", className)}>
      {idle ? (
        <span data-focus="" className="rd-mark rd-on-table [grid-area:1/1]">
          {idle}
        </span>
      ) : null}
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
  idle,
  hint = true,
  reveal,
  parts = true,
  className,
}: {
  /** Letter the parts and give their key (not where the story is the point). */
  parts?: boolean;
  sources: readonly FigureSource[];
  figures: readonly Figure[];
  focus: number;
  route: string;
  idPrefix: string;
  /** The figure's number in the catalogue: "Fig. 1". */
  number: number;
  shape?: StageShape;
  /** The dials' line in the caption: the stage draws the dials' figure. */
  idle?: React.ReactNode;
  /** The page's figure, inked by the reader's scroll on the poster. */
  reveal?: string;
  /** Offer the push (not while scroll holds the pen). */
  hint?: boolean;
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
        dial={idle !== undefined}
        reveal={reveal}
        parts={parts}
        intro={
          reveal === undefined ? figures[focus >= 0 ? focus : 0] : undefined
        }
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
            <OnTheTable figures={figures} focus={focus} idle={idle} />
          ) : (
            <span>The card is blank.</span>
          )}
        </span>
        {parts ? (
          <PartsKey className={cn(!stacked && "lg:col-span-5")} />
        ) : null}
        {hint ? (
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
        ) : null}
      </figcaption>
    </figure>
  );
}
