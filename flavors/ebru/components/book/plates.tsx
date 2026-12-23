import Link from "next/link";
import type { Plate } from "@/flavors/ebru/lib/collection";
import { sheetItem } from "@/flavors/ebru/lib/marbling/board";
import { previewOf } from "@/flavors/ebru/lib/marbling/preview";
import { SQUARE } from "@/flavors/ebru/lib/marbling/raster";
import {
  patternName,
  recipeLine,
  sampleNo,
  STATUS_NAME,
} from "@/flavors/ebru/lib/marbling/sheet";
import { cn } from "@/flavors/ebru/lib/utils";

import { SheetCanvas } from "./sheet-canvas";
import { Swatches } from "./swatches";

/** A sheet tipped onto the page with its ticket pasted in the corner. */
export function TippedSheet({
  plate,
  className,
  ticket = true,
}: {
  plate: Plate;
  className?: string | undefined;
  ticket?: boolean;
}) {
  const { sheet } = plate;
  return (
    <span className={cn("eb-mount relative block aspect-square", className)}>
      <SheetCanvas
        pull={plate.pull}
        crop="square"
        preview={previewOf(sheet, SQUARE, 32, 32)}
        className="eb-tipped absolute inset-[6%]"
      />
      {ticket ? (
        <span aria-hidden className="eb-ticket">
          <span className="eb-ticket-no">No. {sampleNo(sheet.index)}</span>
          <span className="eb-ticket-name">{patternName(sheet)}</span>
        </span>
      ) : null}
    </span>
  );
}

/**
 * One sample in the book: the sheet tipped onto its page, its ticket, and
 * the caption under it: the work, the pattern and its paper, the pots,
 * what went into the bath, and the status and year. The whole sample is
 * the link to the project; pointing at it lays its sheet in the bath.
 */
export function SamplePlate({
  plate,
  current = false,
}: {
  plate: Plate;
  current?: boolean;
}) {
  const { sheet } = plate;
  return (
    <Link
      href={plate.href}
      data-scene-item={sheetItem(sheet.index)}
      aria-current={current ? "page" : undefined}
      className="eb-plate-link group block"
    >
      <TippedSheet plate={plate} />
      <span className="mt-4 grid gap-1.5">
        <h3 className="eb-plate-name text-h3">
          <span className="sr-only">Sample {sampleNo(sheet.index)}: </span>
          {sheet.name || "Untitled"}
        </h3>
        {plate.tagline ? (
          <span className="text-sm text-soft">{plate.tagline}</span>
        ) : null}
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="caption text-sm text-ink italic">
            {patternName(sheet)} on {sheet.paper.name.toLowerCase()}
          </span>
          <Swatches sheet={sheet} />
        </span>
        <span className="eb-numbers">{recipeLine(sheet)}</span>
        <span className="label">
          {STATUS_NAME[sheet.status] ?? sheet.status} ·{" "}
          {sheet.year ?? "Undated"}
        </span>
      </span>
    </Link>
  );
}

/** The samples in the book's order. */
export function Plates({
  plates,
  current = -1,
  className,
}: {
  plates: readonly Plate[];
  current?: number;
  className?: string;
}) {
  return (
    <ol className={cn("eb-plates grid", className)}>
      {plates.map((plate) => (
        <li key={`${plate.sheet.index}-${plate.sheet.slug}`}>
          <SamplePlate plate={plate} current={plate.sheet.index === current} />
        </li>
      ))}
    </ol>
  );
}
