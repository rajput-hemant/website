import { encodePull } from "@/flavors/ebru/lib/marbling/board";
import { previewOf } from "@/flavors/ebru/lib/marbling/preview";
import { BAND } from "@/flavors/ebru/lib/marbling/raster";
import {
  patternName,
  sheetFor,
  type SheetSource,
} from "@/flavors/ebru/lib/marbling/sheet";
import { cn } from "@/flavors/ebru/lib/utils";

import { SheetCanvas } from "./sheet-canvas";

/**
 * Which ground each section of the book is bound in: the plain stone for
 * the life, gel-git for correspondence, nonpareil for the trials and
 * floating rings for what is still in hand. Read like a sample, so the
 * same section is always bound in the same sheet.
 */
const BINDINGS = {
  about: { status: "archived", stack: 3, featured: false, shelf: 2 },
  ask: { status: "maintained", stack: 2, featured: false, shelf: 4 },
  lab: { status: "active", stack: 6, featured: false, shelf: 1 },
  now: { status: "wip", stack: 6, featured: false, shelf: 0 },
  work: { status: "maintained", stack: 4, featured: true, shelf: 3 },
} satisfies Record<
  string,
  Omit<SheetSource, "slug" | "name" | "year"> & { shelf: number }
>;

export type Binding = keyof typeof BINDINGS;

/**
 * An endpaper: a strip of marbled paper pasted beside a section's title,
 * as a binder lines a book's boards. Painted like every sheet (a tiny
 * preview first, then exact), labelled with its pattern on a paper slip.
 */
export function Endpaper({
  binding,
  className,
}: {
  binding: Binding;
  className?: string;
}) {
  const { shelf, ...rest } = BINDINGS[binding];
  const source: SheetSource = {
    ...rest,
    slug: `endpaper-${binding}`,
    name: "",
    year: null,
  };
  const sheet = sheetFor(source, shelf, null);
  return (
    <figure aria-hidden className={cn("eb-endpaper", className)}>
      <span className="eb-mount relative block aspect-[10/3]">
        <SheetCanvas
          pull={encodePull({ source, index: shelf, latest: null })}
          crop="band"
          preview={previewOf(sheet, BAND, 30, 9)}
          className="eb-tipped absolute inset-x-[2.5%] inset-y-[8%]"
        />
        <span className="eb-ticket">
          <span className="eb-ticket-no">Endpaper</span>
          <span className="eb-ticket-name">{patternName(sheet)}</span>
        </span>
      </span>
    </figure>
  );
}
