"use client";

import * as React from "react";
import { decodePull, encodePull } from "@/flavors/ebru/lib/marbling/board";
import { onPageHover, pageHover } from "@/flavors/ebru/lib/marbling/hover";
import { keptNow, noKept, onKept } from "@/flavors/ebru/lib/marbling/kept";
import type { CropName } from "@/flavors/ebru/lib/marbling/raster";
import {
  initialRecipe,
  onRecipe,
  recipeState,
} from "@/flavors/ebru/lib/marbling/recipe-store";
import { cn } from "@/flavors/ebru/lib/utils";

import { SheetCanvas } from "./sheet-canvas";

const subscribe = (listener: () => void) => onPageHover(listener);
const serverHover = () => -1;
const limitNow = () => recipeState().limit;
const noLimit = () => initialRecipe().limit;

/** The page's own sheet made only as far as the recipe's step. */
function upTo(pull: string, limit: number): string {
  const p = decodePull(pull);
  return p ? encodePull({ ...p, upTo: limit }) : pull;
}

/**
 * The bath drawn still: the sheet on view (the one pointed at, or the
 * page's own) pulled into one canvas per frame shape. This is what shows
 * with motion off, without WebGL, before the live bath arrives and on
 * paper; the live bath, when it comes, lies exactly over it. On a page
 * with a recipe it is drawn as far as the reader's step, so the still
 * bath follows the recipe too. Should the live bath go still for good
 * after the reader worked it, their work is shown as it last lay.
 */
export function BathPoster({
  pulls,
  focus,
  crops,
}: {
  pulls: readonly string[];
  focus: number;
  /**
   * Each frame shape the stage takes, with the classes that show it and
   * the page's own sheet pulled small for it on the server.
   */
  crops: readonly {
    crop: CropName;
    className?: string;
    preview?: string | undefined;
  }[];
}) {
  const hovered = React.useSyncExternalStore(subscribe, pageHover, serverHover);
  const shown = hovered >= 0 && hovered < pulls.length ? hovered : focus;
  const limit = React.useSyncExternalStore(onRecipe, limitNow, noLimit);
  const kept = React.useSyncExternalStore(onKept, keptNow, noKept);
  const own = pulls[shown];
  if (!own) return null;
  const pull = shown === focus && limit >= 0 ? upTo(own, limit) : own;
  return (
    <>
      {crops.map(({ crop, className, preview }) => (
        <SheetCanvas
          key={crop}
          pull={pull}
          crop={crop}
          preview={shown === focus && limit < 0 ? preview : undefined}
          covered
          paper={own}
          className={cn("absolute inset-0", className)}
        />
      ))}
      {kept && kept.index === shown ? (
        // The reader's own strokes, as the live bath last lay: lit already.
        <span
          data-print="hide"
          style={{ backgroundImage: `url(${kept.url})` }}
          className="absolute inset-0 z-[1] bg-cover bg-center"
        />
      ) : null}
    </>
  );
}
