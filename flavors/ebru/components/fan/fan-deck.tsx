import Link from "next/link";
import { SheetCanvas } from "@/flavors/ebru/components/book/sheet-canvas";
import { Swatches } from "@/flavors/ebru/components/book/swatches";
import type { Collection, Plate } from "@/flavors/ebru/lib/collection";
import { previewOf } from "@/flavors/ebru/lib/marbling/preview";
import { BLADE } from "@/flavors/ebru/lib/marbling/raster";
import {
  patternName,
  recipeLine,
  sampleNo,
  STATUS_NAME,
} from "@/flavors/ebru/lib/marbling/sheet";
import { cn, cssVars } from "@/flavors/ebru/lib/utils";

import { forwardTypes, transitionName } from "@/lib/showcase/view-transition";
import { ProjectList } from "@/components/semantic/showcase/project-list";
import { SharedTransition } from "@/components/semantic/showcase/view-transition";

import { LazyFanHand } from "./lazy-fan-hand";

/** The fan's spread at first paint, and with no script: well open. */
export const FAN_SPREAD = 0.82;

/** One blade's face: its sheet tipped onto a strip of card, its number on a tab at the tip. */
function BladeFace({ plate }: { plate: Plate }) {
  const { sheet } = plate;
  return (
    <span aria-hidden className="eb-blade-face">
      <SheetCanvas
        pull={plate.pull}
        crop="blade"
        preview={previewOf(sheet, BLADE, 6, 25)}
        className="eb-blade-sheet"
      />
      <span className="eb-blade-tab">
        <span className="eb-ticket-no">No. {sampleNo(sheet.index)}</span>
        <span className="eb-ticket-name">{patternName(sheet)}</span>
      </span>
    </span>
  );
}

/**
 * What the blade under the hand says, read upright beside the fan: one
 * card a sample, stacked in one cell so the column never changes height;
 * the hand (or the first sample) shows one. Its link is the touch way
 * through: a tap pulls a blade free, and this opens it.
 */
function Readings({ plates }: { plates: readonly Plate[] }) {
  return (
    <div className="eb-readings grid">
      {plates.map((plate) => {
        const { sheet } = plate;
        return (
          <article
            key={sheet.index}
            data-reading={sheet.index}
            aria-labelledby={`reading-${sheet.index}`}
            className="eb-reading [grid-area:1/1]"
          >
            <p className="label">
              Sample No. {sampleNo(sheet.index)} ·{" "}
              {STATUS_NAME[sheet.status] ?? sheet.status} ·{" "}
              {sheet.year ?? "Undated"}
            </p>
            <h2
              id={`reading-${sheet.index}`}
              className="mt-3 text-h2 [overflow-wrap:anywhere]"
            >
              {sheet.name || "Untitled"}
            </h2>
            {plate.tagline ? (
              <p className="mt-3 max-w-[38ch] text-lead text-soft">
                {plate.tagline}
              </p>
            ) : null}
            <p className="mt-5 caption text-ink italic">
              {patternName(sheet)} on {sheet.paper.name.toLowerCase()}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <Swatches sheet={sheet} />
              <span className="eb-numbers">{recipeLine(sheet)}</span>
            </div>
            <Link
              href={plate.href}
              transitionTypes={forwardTypes()}
              className="eb-open press mt-6"
            >
              Open sample No. {sampleNo(sheet.index)}
              <span aria-hidden>→</span>
            </Link>
          </article>
        );
      })}
    </div>
  );
}

/**
 * The samples as a marbler's fan deck: a strip of every sheet, riveted at
 * one corner and spread like a colour fan. The blades are the projects
 * list itself (server rendered, a link each, in the tab order); the hand
 * that spreads them, lifts the one under the pointer and pulls one free
 * on a tap arrives after idle, and with no script the fan stays open as
 * it is drawn.
 */
export function FanDeck({
  c,
  className,
}: {
  c: Collection;
  className?: string;
}) {
  const count = c.plates.length;
  return (
    <div className={cn("eb-deck", className)}>
      <div className="eb-fan-wrap">
        <div
          data-eb-fan
          className="eb-fan"
          style={cssVars({
            "--n": String(Math.max(1, count)),
            "--spread": String(FAN_SPREAD),
          })}
        >
          <ProjectList
            projects={c.projects}
            label="Samples in the fan"
            className="eb-blades"
            classNames={{
              item: "eb-blade",
              link: "eb-blade-link",
              name: "eb-blade-name",
              tagline: "sr-only",
              year: "sr-only",
              status: "sr-only",
            }}
            statusLabel={(status) => STATUS_NAME[status] ?? status}
            transitionTypes={forwardTypes()}
            renderExtra={(_project, index) => {
              const plate = c.plates[index];
              return plate ? (
                <SharedTransition
                  name={transitionName("sheet", plate.sheet.slug)}
                  share="eb-lay"
                >
                  <BladeFace plate={plate} />
                </SharedTransition>
              ) : null;
            }}
          />
          <span aria-hidden className="eb-rivet" />
        </div>
        <LazyFanHand count={count} spread={FAN_SPREAD} />
      </div>
      <Readings plates={c.plates} />
    </div>
  );
}
