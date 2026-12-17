"use client";

import * as React from "react";
import { onPageHover, pageHover } from "@/flavors/ebru/lib/marbling/hover";
import type { CropName } from "@/flavors/ebru/lib/marbling/raster";
import { cn } from "@/flavors/ebru/lib/utils";

import { SheetCanvas } from "./sheet-canvas";

const subscribe = (listener: () => void) => onPageHover(listener);
const serverHover = () => -1;

/**
 * The bath drawn still: the sheet on view (the one pointed at, or the
 * page's own) pulled into one canvas per frame shape. This is what shows
 * with motion off, without WebGL, before the live bath arrives and on
 * paper; the live bath, when it comes, lies exactly over it.
 */
export function BathPoster({
  pulls,
  focus,
  crops,
  preview,
}: {
  pulls: readonly string[];
  focus: number;
  /** Each frame shape the stage takes, with the classes that show it. */
  crops: readonly { crop: CropName; className?: string }[];
  /** The page's own sheet, pulled small on the server. */
  preview?: string | undefined;
}) {
  const hovered = React.useSyncExternalStore(subscribe, pageHover, serverHover);
  const shown = hovered >= 0 && hovered < pulls.length ? hovered : focus;
  const pull = pulls[shown];
  if (!pull) return null;
  return crops.map(({ crop, className }) => (
    <SheetCanvas
      key={crop}
      pull={pull}
      crop={crop}
      preview={shown === focus ? preview : undefined}
      className={cn("absolute inset-0", className)}
    />
  ));
}
