"use client";

import * as React from "react";
import { LazySceneLoader } from "@/flavors/kiln/components/scene/lazy-scene-loader";
import { level } from "@/flavors/kiln/lib/look";
import {
  dip,
  setCut,
  setEntrance,
  type Entrance,
} from "@/flavors/kiln/lib/studio-bus";
import { cn } from "@/flavors/kiln/lib/utils";
import type { GlazeId } from "@/flavors/kiln/lib/vessel/glaze";
import { plateOfBoard } from "@/flavors/kiln/lib/vessel/plate";

import { sceneStore } from "@/lib/scene/store";
import { useMotionOn, useRootData } from "@/components/semantic/use-root-data";

import { VesselPlate } from "./vessel-plate";

/**
 * The stage: the studio wall and shelf (CSS, never moving), the pot drawn
 * flat as the poster, and the live scene lent over it. The scene frames
 * itself to the plate's own stage, so the handoff does not move the pot.
 * With motion off or 3D off the scene is never loaded and the plate stands
 * alone; "Low" loads it at the light tier (the plain glaze, a lower pixel
 * ratio, `kiln-monitor.tsx`); print always shows the plate.
 *
 * `bare` drops the wall and shelf (the shelf rail draws its own);
 * `entrance` says how a new pot arrives; `dipped` and `cut` are the wheel's
 * test dip and section cut, drawn on the plate and sent to the scene.
 */
export function Stage({
  board,
  route,
  className,
  bare = false,
  entrance = "throw",
  dipped = null,
  cut = 0,
  children,
}: {
  board: string;
  route: string;
  className?: string;
  bare?: boolean;
  entrance?: Entrance;
  dipped?: GlazeId | null;
  cut?: number;
  /** Captions or controls laid over the stage, outside the scene host. */
  children?: React.ReactNode;
}) {
  const motion = useMotionOn();
  const scene = useRootData("scene", "auto");
  const plate = React.useMemo(
    () => plateOfBoard(board, dipped),
    [board, dipped]
  );

  React.useLayoutEffect(() => {
    setEntrance(entrance);
    // The shelf sets each pot down at the catalogue's angle, as its plate.
    if (entrance === "present") level();
    sceneStore.setState({ board });
  }, [board, entrance]);

  React.useEffect(() => {
    dip(dipped);
  }, [dipped]);

  React.useEffect(() => {
    setCut(cut);
  }, [cut]);

  // Leaving the page puts the pot back whole, in its own glaze, and the
  // view level, so the next page's first live frame is its poster's.
  React.useEffect(
    () => () => {
      dip(null);
      setCut(0);
      level();
    },
    []
  );

  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={board}
      style={bare ? undefined : { viewTransitionName: "stage" }}
      className={cn(bare ? "relative" : "stage", className)}
    >
      {/*
       * No fade of its own: the shared handoff fades it out once, over the
       * first live frame, and puts it back at full strength at once when the
       * scene steps down, so a half-faded plate never shows as a pale,
       * unglazed ghost of the pot.
       */}
      <div data-scene-poster aria-hidden className="absolute inset-0">
        {plate ? (
          <VesselPlate
            plate={plate}
            id={`stage-${route}`}
            className="size-full"
            cut={cut}
          />
        ) : null}
      </div>
      {motion && scene !== "off" ? <LazySceneLoader route={route} /> : null}
      {children}
    </div>
  );
}
