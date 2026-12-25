import { LazySceneLoader } from "@/flavors/ebru/components/scene/lazy-scene-loader";
import type { Plate } from "@/flavors/ebru/lib/collection";
import { encodeBoard, sheetItem } from "@/flavors/ebru/lib/marbling/board";
import { previewOf } from "@/flavors/ebru/lib/marbling/preview";
import { TALL, WHOLE, type CropName } from "@/flavors/ebru/lib/marbling/raster";
import {
  FAMILIES,
  patternName,
  recipeLine,
  sampleNo,
  type Sheet,
  type SheetSource,
} from "@/flavors/ebru/lib/marbling/sheet";
import { cn } from "@/flavors/ebru/lib/utils";

import { BathControls } from "./bath-controls";
import { BathPoster } from "./bath-poster";
import { SheetHover } from "./sheet-hover";
import { Swatches } from "./swatches";
import { HeldGhost, ToolRest } from "./tool-rest";

/**
 * "auto": tall below 768px, wide from it. "tall": tall at every width.
 * "recipe": wide below 1024px (a strip held at the top of a phone while
 * the recipe scrolls under it), tall from it.
 */
export type StageShape = "auto" | "tall" | "recipe";

const mark = (sheet: Sheet, focus: number) => ({
  "data-scene-item": sheetItem(sheet.index),
  "data-focus": sheet.index === focus ? "" : undefined,
});

/**
 * The bath: a tray of size on the stage, the sheet on view drawn still as
 * its poster, the loader that lends the session's canvas to it (the live
 * bath lies exactly over the poster), the tray's rim and the sheet's
 * ticket over both. Its aspect is fixed per breakpoint (4:5 tall, 2:1
 * wide), so the poster, the canvas and the ticket share one layout and
 * nothing shifts. It is aria-hidden: the caption says what is in the bath.
 */
export function BathStage({
  sources,
  plates,
  focus,
  route,
  shape = "auto",
  tools = false,
  className,
}: {
  sources: readonly SheetSource[];
  plates: readonly Plate[];
  /** The sheet in the bath when nothing is pointed at. */
  focus: number;
  route: string;
  shape?: StageShape;
  /** The tool rest goes with it: the tool in hand is drawn over the size. */
  tools?: boolean;
  className?: string;
}) {
  const own = plates[focus]?.sheet;
  // Each frame shape with its own small pull from the server, so the first
  // paint at any width is the sheet as that frame holds it.
  const tall = own ? previewOf(own, TALL, 16, 20) : undefined;
  const whole = own ? previewOf(own, WHOLE, 32, 16) : undefined;
  const crops: {
    crop: CropName;
    className?: string;
    preview?: string | undefined;
  }[] =
    shape === "auto"
      ? [
          { crop: "wide", className: "max-md:hidden", preview: whole },
          { crop: "tall", className: "md:hidden", preview: tall },
        ]
      : shape === "recipe"
        ? [
            { crop: "wide", className: "lg:hidden", preview: whole },
            { crop: "tall", className: "max-lg:hidden", preview: tall },
          ]
        : [{ crop: "tall", preview: tall }];
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={encodeBoard(sources, focus)}
      data-stage={shape}
      className={cn(
        "eb-stage relative aspect-[4/5] w-full overflow-hidden",
        shape === "auto" && "md:aspect-[2/1]",
        shape === "recipe" && "aspect-[2/1] lg:aspect-[4/5]",
        className
      )}
    >
      <div
        data-scene-poster
        aria-hidden
        className="absolute inset-0 transition-opacity duration-(--duration-ui)"
      >
        {own ? (
          <BathPoster
            pulls={plates.map((p) => p.pull)}
            focus={focus}
            crops={crops}
          />
        ) : null}
      </div>
      <LazySceneLoader route={route} />
      <SheetHover />
      {tools ? <HeldGhost /> : null}
      <span
        aria-hidden
        className="eb-rim pointer-events-none absolute inset-0 z-20"
      />
      <span className="eb-still-note">This device keeps the bath still.</span>
      <span aria-hidden className="pointer-events-none absolute inset-0 z-30">
        {plates.map(({ sheet }) => (
          <span
            key={sheet.index}
            {...mark(sheet, focus)}
            className="eb-mark eb-ticket eb-bath-ticket"
          >
            <span className="eb-ticket-no">No. {sampleNo(sheet.index)}</span>
            <span className="eb-ticket-name">{patternName(sheet)}</span>
          </span>
        ))}
      </span>
    </div>
  );
}

/**
 * What is in the bath, for the caption: one line per sheet, stacked in
 * one cell so the caption never changes height; the page's hover (or the
 * page's own sheet) shows one.
 */
export function InTheBath({
  plates,
  focus,
  className,
}: {
  plates: readonly Plate[];
  focus: number;
  className?: string;
}) {
  return (
    <span className={cn("grid", className)}>
      {plates.map(({ sheet }) => (
        <span
          key={sheet.index}
          {...mark(sheet, focus)}
          className="eb-mark eb-in-bath [grid-area:1/1]"
        >
          <span className="text-ink">
            No. {sampleNo(sheet.index)}
            {sheet.name ? `, ${sheet.name}` : ""}
          </span>
          <span className="caption italic">
            {patternName(sheet)} on {sheet.paper.name.toLowerCase()}
          </span>
          <span className="max-w-[44ch]">{FAMILIES[sheet.family].gloss}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <Swatches sheet={sheet} />
            <span className="eb-numbers">{recipeLine(sheet)}</span>
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * The bath as a figure in the book: the stage, then its caption (the
 * figure's number, what is in the bath and how it was made) and the
 * invitation to work the size, shown only while the live bath is there.
 */
export function Bath({
  sources,
  plates,
  focus,
  route,
  number,
  shape = "auto",
  tools = false,
  className,
}: {
  sources: readonly SheetSource[];
  plates: readonly Plate[];
  focus: number;
  route: string;
  /** The figure's number on the page: "Fig. 1". */
  number: number;
  shape?: StageShape;
  /** A rest of tools under the bath to pick up (the home bath). */
  tools?: boolean;
  className?: string;
}) {
  // With the rest under it, the caption stands beside the bath on a wide
  // screen, and the rest is the bath's only set of controls.
  const stacked = shape === "tall" || tools;
  return (
    <figure className={cn("eb-bath", tools && "eb-bath-tools", className)}>
      <BathStage
        sources={sources}
        plates={plates}
        focus={focus}
        route={route}
        shape={shape}
        tools={tools}
      />
      {/* The tools lie on a rail along the bath's whole near edge. */}
      {tools ? <ToolRest className="eb-rest-wide" /> : null}
      <figcaption
        className={cn(
          "mt-5 grid gap-x-10 gap-y-4 text-sm text-soft",
          tools && "lg:mt-0",
          !stacked && "lg:grid-cols-12"
        )}
      >
        <span
          className={cn(
            "grid content-start gap-1",
            !stacked && "lg:col-span-6"
          )}
        >
          <span className="label">Fig. {number}. The size bath</span>
          {plates.length > 0 ? (
            <InTheBath plates={plates} focus={focus} />
          ) : (
            <span>The bath is clean.</span>
          )}
        </span>
        {tools ? null : (
          <span
            className={cn(
              "grid content-start gap-3",
              !stacked && "lg:col-span-6 lg:justify-items-end lg:text-right"
            )}
          >
            <span
              data-print="hide"
              className="eb-live-hint grid content-start gap-1"
            >
              <span className="label">
                <span className="fine:hidden">
                  Draw a finger sideways through the size; tap to drop ink
                </span>
                <span className="hidden fine:inline">
                  Move through the size to draw it; press to comb, click to drop
                  ink
                </span>
              </span>
              <BathControls className={cn(!stacked && "lg:justify-end")} />
            </span>
          </span>
        )}
      </figcaption>
    </figure>
  );
}
