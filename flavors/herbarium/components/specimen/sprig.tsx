import Link from "next/link";
import { roman, type SheetData } from "@/flavors/herbarium/lib/herbarium";
import { plateOfBoard } from "@/flavors/herbarium/lib/specimen/plate";
import { cn } from "@/flavors/herbarium/lib/utils";

import { Plate } from "./plate";

/**
 * A small sheet laid at the edge of a page: one plant of the collection
 * drawn flat (no scene), pinned with its plate number and binomial under a
 * line that says why it is there (`note`). The whole slip is the link to
 * its sheet. Server drawn: no script.
 */
export function Sprig({
  sheet,
  note,
  className,
}: {
  sheet: SheetData;
  note: string;
  className?: string;
}) {
  const drawing = plateOfBoard(sheet.board, "thumb");
  if (!drawing) return null;
  return (
    <Link
      href={`/projects/${sheet.slug}`}
      className={cn("sprig group", className)}
    >
      <span aria-hidden className="sprig__sheet sheet">
        <span className="sprig__plate">
          <Plate drawing={drawing} />
        </span>
        <span className="sprig__strap" />
      </span>
      <span className="sprig__label">
        <span className="label">{note}</span>
        <span className="text-sm leading-snug fine:group-hover:text-accent">
          Tab. {roman(sheet.n)},{" "}
          <span className="binomial">
            {sheet.genus} {sheet.epithet}
          </span>
        </span>
      </span>
    </Link>
  );
}
