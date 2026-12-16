import Link from "next/link";
import {
  cropBox,
  VesselPlate,
} from "@/flavors/kiln/components/vessel/vessel-plate";
import { catalogueNo, type Piece } from "@/flavors/kiln/lib/catalogue";
import { cn } from "@/flavors/kiln/lib/utils";
import { drawPlate } from "@/flavors/kiln/lib/vessel/plate";

/** The shelf under a row: its top surface, then its front edge. */
const board =
  "bg-[linear-gradient(to_bottom,transparent_calc(100%-5.75rem),var(--color-shelf)_calc(100%-5.75rem),var(--color-shelf)_calc(100%-4.8rem),var(--color-shelf-edge)_calc(100%-4.8rem),var(--color-shelf-edge)_calc(100%-4.5rem),transparent_calc(100%-4.5rem))]";

/**
 * Every piece on the studio shelves, drawn at one scale, so a tea bowl
 * stands beside a bottle as it would in the room. Rows wrap; each row is
 * its own shelf. Each pot links to its page; the number and name under it
 * are the link's text.
 */
export function Shelf({
  pieces,
  current,
  className,
  idPrefix = "shelf",
  "data-print": print,
}: {
  pieces: readonly Piece[];
  /** The piece this page is about, marked on the shelf. */
  current?: string;
  className?: string;
  idPrefix?: string;
  /** "hide" keeps the shelf off paper where the page already prints its piece. */
  "data-print"?: "hide";
}) {
  return (
    <ul
      data-print={print}
      className={cn(
        "flex flex-wrap items-end gap-y-6 [--mm:clamp(0.6px,0.3px+0.08vw,1.1px)]",
        className
      )}
    >
      {pieces.map((piece) => {
        const plate = drawPlate(piece.params, 40);
        const width = cropBox(plate).split(" ")[2] ?? "100";
        const here = piece.slug === current;
        return (
          <li
            key={piece.slug}
            className={cn(
              "flex grow justify-center px-[calc(var(--mm)*18)]",
              board
            )}
          >
            <Link
              href={`/projects/${piece.slug}`}
              aria-current={here ? "page" : undefined}
              className="group flex flex-col items-center pt-4"
            >
              <VesselPlate
                plate={plate}
                id={`${idPrefix}-${piece.n}`}
                crop
                className="-mb-3 block h-auto max-w-none transition-transform duration-(--duration-ui) ease-(--ease-out) motion:fine:group-hover:-translate-y-1"
                style={{ width: `calc(var(--mm) * ${width})` }}
              />
              <span className="flex h-[5.75rem] flex-col items-center gap-0.5 pt-7 text-center">
                <span className="label group-aria-[current=page]:text-accent">
                  {catalogueNo(piece.n)}
                </span>
                <span className="max-w-[16ch] text-sm leading-snug font-medium text-balance text-soft group-aria-[current=page]:text-ink fine:group-hover:text-accent">
                  {piece.name}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
