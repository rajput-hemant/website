"use client";

import * as React from "react";
import {
  cropBox,
  VesselPlate,
} from "@/flavors/kiln/components/vessel/vessel-plate";
import { decodeVessel, vesselParams } from "@/flavors/kiln/lib/vessel/form";
import { drawPlate } from "@/flavors/kiln/lib/vessel/plate";

/**
 * A pot on the shelf, drawn from its board where it is shown. The server
 * renders the same markup, but the page's data carries only the board: a
 * shelf of nine plates drawn on the server sent every gradient stop and
 * speckle twice, once as markup and once in the payload a link prefetches.
 */
export function ShelfPlate({
  board,
  id,
  className,
}: {
  board: string;
  id: string;
  className: string;
}) {
  const plate = React.useMemo(() => {
    const input = decodeVessel(board);
    return input ? drawPlate(vesselParams(input), 40) : null;
  }, [board]);
  if (!plate) return null;
  const width = cropBox(plate).split(" ")[2] ?? "100";
  return (
    <VesselPlate
      plate={plate}
      id={id}
      crop
      className={className}
      style={{ width: `calc(var(--mm) * ${width})` }}
    />
  );
}
