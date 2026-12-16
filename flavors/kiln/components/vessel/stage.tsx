"use client";

import * as React from "react";
import { LazySceneLoader } from "@/flavors/kiln/components/scene/lazy-scene-loader";
import { cn } from "@/flavors/kiln/lib/utils";
import { plateOfBoard } from "@/flavors/kiln/lib/vessel/plate";

import { sceneStore } from "@/lib/scene/store";
import { useMotionOn, useRootData } from "@/components/semantic/use-root-data";

import { VesselPlate } from "./vessel-plate";

/**
 * The stage: the studio wall and shelf (CSS, never moving), the pot drawn
 * flat as the poster, and the live scene lent over it. The scene frames
 * itself to the plate's own stage, so the handoff does not move the pot.
 * With motion off, 3D off or on low power the scene is never loaded and the
 * plate stands alone; print always shows the plate.
 */
export function Stage({
  board,
  route,
  className,
  children,
}: {
  board: string;
  route: string;
  className?: string;
  /** Captions or controls laid over the stage, outside the scene host. */
  children?: React.ReactNode;
}) {
  const motion = useMotionOn();
  const scene = useRootData("scene", "auto");
  const plate = plateOfBoard(board);

  React.useLayoutEffect(() => {
    sceneStore.setState({ board });
  }, [board]);

  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={board}
      style={{ viewTransitionName: "stage" }}
      className={cn("stage", className)}
    >
      <div
        data-scene-poster
        aria-hidden
        className="absolute inset-0 transition-opacity duration-(--duration-ui)"
      >
        {plate ? (
          <VesselPlate
            plate={plate}
            id={`stage-${route}`}
            className="size-full"
          />
        ) : null}
      </div>
      {motion && scene === "auto" ? <LazySceneLoader route={route} /> : null}
      {children}
    </div>
  );
}
