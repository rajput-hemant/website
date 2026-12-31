import Link from "next/link";
import { cloudItem } from "@/flavors/nephele/lib/atlas/board";
import {
  abbreviation,
  classification,
  plateOf,
  STATUS_NAME,
} from "@/flavors/nephele/lib/atlas/cloud";
import type { Plate } from "@/flavors/nephele/lib/collection";
import { cn } from "@/flavors/nephele/lib/utils";

import { LazyPlateDrawing } from "./lazy-drawings";
import { CloudNumbers } from "./sky";

/**
 * One plate of the register: the cloud in its own small sky inside a
 * plate mark, its plate number and genus in the corners, and the caption
 * under it. The whole plate is the link to the project; pointing at it
 * forms its cloud on the stage.
 */
export function CloudPlate({
  plate,
  idPrefix,
  current = false,
}: {
  plate: Plate;
  idPrefix: string;
  current?: boolean;
}) {
  const { cloud } = plate;
  return (
    <Link
      href={plate.href}
      data-scene-item={cloudItem(cloud.index)}
      aria-current={current ? "page" : undefined}
      className="nf-plate-link group block"
    >
      <span className="nf-sheet relative block aspect-square">
        <LazyPlateDrawing
          cloud={cloud}
          id={`${idPrefix}-plate-${cloud.index}`}
          className="absolute inset-[6%] block size-[88%]"
        />
        <span aria-hidden className="nf-plate-number">
          Pl. {plateOf(cloud.index)}
        </span>
        <span aria-hidden className="nf-plate-genus">
          {abbreviation(cloud)}
        </span>
      </span>
      <span className="mt-3.5 grid gap-1">
        <h3 className="nf-plate-name text-h3">
          <span className="sr-only">Plate {plateOf(cloud.index)}: </span>
          {cloud.name || "Untitled"}
        </h3>
        {plate.tagline ? (
          <span className="text-sm text-soft">{plate.tagline}</span>
        ) : null}
        <span className="caption text-sm text-ink italic">
          {classification(cloud)}
        </span>
        <CloudNumbers cloud={cloud} />
        <span className="label">
          {STATUS_NAME[cloud.status] ?? cloud.status} ·{" "}
          {cloud.year ?? "Undated"}
        </span>
      </span>
    </Link>
  );
}

/** The plates in register order. */
export function Plates({
  plates,
  idPrefix,
  current = -1,
  className,
}: {
  plates: readonly Plate[];
  idPrefix: string;
  current?: number;
  className?: string;
}) {
  return (
    <ol className={cn("nf-plates grid", className)}>
      {plates.map((plate) => (
        <li key={`${plate.cloud.index}-${plate.cloud.slug}`}>
          <CloudPlate
            plate={plate}
            idPrefix={idPrefix}
            current={plate.cloud.index === current}
          />
        </li>
      ))}
    </ol>
  );
}
