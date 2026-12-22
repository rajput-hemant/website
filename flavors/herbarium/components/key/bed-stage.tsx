"use client";

import * as React from "react";
import { LazySceneLoader } from "@/flavors/herbarium/components/scene/lazy-scene-loader";
import { Plate } from "@/flavors/herbarium/components/specimen/plate";
import { encodeBed } from "@/flavors/herbarium/lib/specimen/bed-layout";
import { plateOfBoard } from "@/flavors/herbarium/lib/specimen/plate";

import { sceneStore } from "@/lib/scene/store";
import { useMotionOn } from "@/components/semantic/use-root-data";

/**
 * The bed in the round: every specimen growing in one row in the live
 * scene, wilting as the key rules it out and drawn up round the last one
 * left. Its poster (and its whole self with motion off, 3D off or no WebGL)
 * is the same row as flat plates. Decorative: the plots below are the list.
 */
export function BedStage({
  plants,
}: {
  plants: readonly { slug: string; board: string }[];
}) {
  const motion = useMotionOn();
  const board = encodeBed(plants);

  React.useLayoutEffect(() => {
    sceneStore.setState({ board });
  }, [board]);

  return (
    <div aria-hidden className="bed-stage">
      <div data-scene-slot data-scene-board={board} className="bed-stage__slot">
        <div data-scene-poster className="bed-stage__poster">
          {plants.map((plant) => {
            const drawing = plateOfBoard(plant.board, "thumb");
            return (
              <span key={plant.slug} className="bed-stage__plant">
                {drawing ? <Plate drawing={drawing} /> : null}
              </span>
            );
          })}
        </div>
        {motion ? <LazySceneLoader route="projects" /> : null}
      </div>
    </div>
  );
}
