import { Overprint } from "@/flavors/press/components/print/overprint";
import { SHEET_COUNT, sheets } from "@/flavors/press/content";
import { impose } from "@/flavors/press/lib/imposition";
import { cn } from "@/flavors/press/lib/utils";

import { pad2 } from "@/lib/pad2";

/** The eight sheets of the set as one press sheet, four up, head to head. */
const CELLS = impose(SHEET_COUNT, 4);

/**
 * The rail's folio: this sheet's number in two plates, its job, and the
 * whole set imposed as a printer lays an eight-page signature out on one
 * press sheet (printer's spreads, the second row upside down), with this
 * sheet printed solid. It sits in register while the sheet is hovered.
 * Decorative: the number and the job are in the head's slug rule too.
 */
export function SheetFolio({
  sheet,
  className,
}: {
  sheet: number | null;
  className?: string;
}) {
  const entry = sheet ? sheets.find((s) => s.n === sheet) : undefined;
  return (
    <div aria-hidden className={cn("registers grid gap-3", className)}>
      <div className="flex items-end justify-between border-b border-ink pb-2">
        <Overprint className="text-[4.5rem] leading-[0.82] font-black tracking-[-0.04em]">
          {entry ? pad2(entry.n) : "00"}
        </Overprint>
        <span className="pb-1 text-right slug">
          {entry ? (
            <>
              of {pad2(SHEET_COUNT)}
              <br />
              {entry.job}
            </>
          ) : (
            <>
              Out of
              <br />
              the set
            </>
          )}
        </span>
      </div>
      <div
        className="grid grid-cols-4 grid-rows-2 gap-px bg-rule p-px"
        data-folio-imposition
      >
        {CELLS.map((cell) => {
          const here = cell.page === sheet;
          return (
            <span
              key={cell.page}
              data-here={here ? "" : undefined}
              style={{ gridRow: cell.row, gridColumn: cell.col }}
              className={cn(
                "grid aspect-[3/4] place-items-center slug",
                here ? "bg-ink text-paper!" : "bg-sheet text-ink!"
              )}
            >
              <span className={cn(cell.inverted && "rotate-180")}>
                {pad2(cell.page)}
              </span>
            </span>
          );
        })}
      </div>
      <p className="slug">
        The set, imposed: {SHEET_COUNT} sheets four up, the lower row head to
        head
      </p>
    </div>
  );
}
