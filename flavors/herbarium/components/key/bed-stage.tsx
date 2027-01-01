"use client";

import * as React from "react";
import { LazySceneLoader } from "@/flavors/herbarium/components/scene/lazy-scene-loader";
import { LazyBedPoster } from "@/flavors/herbarium/components/specimen/lazy-drawn";
import { bedStore, markBed } from "@/flavors/herbarium/lib/bed";
import { cn } from "@/flavors/herbarium/lib/utils";

import { sceneStore } from "@/lib/scene/store";
import { useMotionOn } from "@/components/semantic/use-root-data";

/**
 * The bed in the round: every specimen growing in one row in the live
 * scene, wilting as the key rules it out and drawn up round the last one
 * left. Its poster (and its whole self with motion off, 3D off or no WebGL)
 * is the same row drawn flat at true size on the same soil (drawn into the
 * page by the server, hydrated once the grower loads), framed as the
 * scene frames it, and it follows the key too: the plants ruled out dry and
 * lean, and the one determined is lifted out (the key presses it on its
 * sheet), leaving its place empty in the whole row. Decorative: the plots
 * below are the list.
 */
export function BedStage({
  plants,
  board,
  className,
}: {
  plants: readonly { slug: string; board: string }[];
  /** The bed's board for the live scene (`encodeBed(plants)`, on the server). */
  board: string;
  className?: string;
}) {
  const motion = useMotionOn();
  const posterRef = React.useRef<HTMLDivElement>(null);
  const alive = React.useSyncExternalStore(
    bedStore.subscribe,
    () => bedStore.getState().alive,
    () => null
  );
  const only = alive?.length === 1 ? alive[0] : undefined;

  React.useLayoutEffect(() => {
    sceneStore.setState({ board });
  }, [board]);

  // The poster's plants follow the key as the live bed's do, and the one
  // determined is lifted out (the key presses it on its sheet).
  React.useEffect(() => {
    markBed(posterRef.current, alive);
    for (const plant of posterRef.current?.querySelectorAll<SVGElement>(
      "[data-slug]"
    ) ?? []) {
      plant.toggleAttribute("data-lifted", plant.dataset.slug === only);
    }
  }, [alive, only]);

  return (
    <div aria-hidden className={cn("bed-stage", className)}>
      <div data-scene-slot data-scene-board={board} className="bed-stage__slot">
        <div ref={posterRef} data-scene-poster className="bed-stage__poster">
          <LazyBedPoster plants={plants} />
        </div>
        {motion ? <LazySceneLoader route="projects" /> : null}
      </div>
    </div>
  );
}
