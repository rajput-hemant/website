import Link from "next/link";
import type { Plate } from "@/flavors/ringdown/lib/collection";
import { figureItem } from "@/flavors/ringdown/lib/harmonograph/board";
import {
  plateOf,
  STATUS_NAME,
} from "@/flavors/ringdown/lib/harmonograph/figure";
import { cn } from "@/flavors/ringdown/lib/utils";

import { FigureNumbers } from "./figure-caption";
import { FigureDrawing } from "./figure-defs";

/**
 * One plate of the catalogue: the figure alone on its sheet inside a
 * platemark, its plate number, and the caption under it. The whole plate
 * is the link to the project; pointing at it puts its figure on the
 * instrument's table.
 */
export function FigurePlate({
  plate,
  current = false,
  headingLevel = 3,
}: {
  plate: Plate;
  current?: boolean;
  headingLevel?: 2 | 3;
}) {
  const { figure } = plate;
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <Link
      href={plate.href}
      data-scene-item={figureItem(figure.index)}
      aria-current={current ? "page" : undefined}
      className="rd-plate-link group block"
    >
      <span className="rd-sheet relative block aspect-square">
        <FigureDrawing
          index={figure.index}
          className="absolute inset-[7%] block size-[86%]"
        />
        <span aria-hidden className="rd-plate-number">
          Pl. {plateOf(figure.index)}
        </span>
      </span>
      <span className="mt-3.5 grid gap-1">
        <Heading className="rd-plate-name text-h3">
          <span className="sr-only">Plate {plateOf(figure.index)}: </span>
          {figure.name || "Untitled"}
        </Heading>
        {plate.tagline ? (
          <span className="text-sm text-soft">{plate.tagline}</span>
        ) : null}
        <FigureNumbers figure={figure} className="rd-plate-data mt-1" />
        <span className="label">
          {STATUS_NAME[figure.status] ?? figure.status} ·{" "}
          {figure.year ?? "Undated"}
          {figure.table ? " · Three pendulums" : ""}
        </span>
      </span>
    </Link>
  );
}

/** The plates in catalogue order. */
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
    <ol className={cn("rd-plates grid", className)}>
      {plates.map((plate) => (
        <li key={`${plate.figure.index}-${plate.figure.slug}`}>
          <FigurePlate plate={plate} current={plate.figure.index === current} />
        </li>
      ))}
    </ol>
  );
}
