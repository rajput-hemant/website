import Link from "next/link";
import {
  phenologyWords,
  roman,
  type SheetData,
} from "@/flavors/herbarium/lib/herbarium";
import { plateOfBoard } from "@/flavors/herbarium/lib/specimen/plate";
import { cn } from "@/flavors/herbarium/lib/utils";

import { Plate } from "./plate";

/**
 * The whole collection as a drawer of small sheets: each plant drawn as a
 * flat plate (no scene), its plate number, binomial and common name.
 */
export function CollectionGrid({
  sheets,
  className,
}: {
  sheets: readonly SheetData[];
  className?: string;
}) {
  return (
    <ul
      className={cn(
        "grid grid-cols-2 gap-x-[clamp(0.75rem,0.3rem+1.6vw,2rem)] gap-y-10 md:grid-cols-3 xl:grid-cols-5",
        className
      )}
    >
      {sheets.map((sheet) => {
        const drawing = plateOfBoard(sheet.board, "thumb");
        return (
          <li key={sheet.slug}>
            <Link href={`/projects/${sheet.slug}`} className="group grid gap-3">
              <span className="sheet relative block aspect-[3/4] transition-[box-shadow,translate] duration-(--duration-ui) ease-(--ease-out) motion:fine:group-hover:-translate-y-1">
                <span className="absolute top-2.5 left-3 label">
                  {roman(sheet.n)}
                </span>
                {drawing ? (
                  <span className="absolute inset-x-[10%] top-[11%] bottom-[7%]">
                    <Plate drawing={drawing} />
                  </span>
                ) : null}
              </span>
              <span className="grid gap-0.5">
                <span className="text-lead leading-tight fine:group-hover:text-accent">
                  {sheet.name}
                </span>
                <span className="binomial text-sm text-soft">
                  {sheet.genus} {sheet.epithet}
                </span>
                <span className="mt-1 label">
                  {sheet.accession} &middot;{" "}
                  {phenologyWords[sheet.phenology].word}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
