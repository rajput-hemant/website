"use client";

import * as React from "react";
import { LazySceneLoader } from "@/flavors/herbarium/components/scene/lazy-scene-loader";
import { bedStore, markBed } from "@/flavors/herbarium/lib/bed";
import { encodeBed } from "@/flavors/herbarium/lib/specimen/bed-layout";
import {
  bedFocus,
  drawBed,
  type BedPlate,
} from "@/flavors/herbarium/lib/specimen/bed-plate";
import { cn, cssVars } from "@/flavors/herbarium/lib/utils";

import { sceneStore } from "@/lib/scene/store";
import { useMotionOn } from "@/components/semantic/use-root-data";

/** The slot's shape (width over height), the same at every width. */
const ASPECT = 3;

function BedPoster({
  plate,
  focus,
}: {
  plate: BedPlate;
  focus: number | null;
}) {
  const f = bedFocus(plate.shape, plate.aspect, focus);
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox={plate.viewBox}
      preserveAspectRatio="xMidYMid meet"
      className="plate bed-poster"
    >
      <g
        className="bed-poster__row"
        style={cssVars({
          "--focus": `translate(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px) scale(${f.k.toFixed(4)})`,
        })}
      >
        {plate.plants.map((plant) => (
          <g
            key={plant.slug}
            data-slug={plant.slug}
            className="bed-poster__plant"
          >
            {plant.lines.map((line) => (
              <path
                key={line.tone}
                d={line.d}
                data-tone={line.tone}
                className="line"
              />
            ))}
            {plant.stems.map((stem) => (
              <path
                key={stem.width}
                d={stem.d}
                strokeWidth={stem.width}
                className="stem"
              />
            ))}
            {plant.blades.map((blade, i) => (
              <path
                key={i}
                d={blade.d}
                data-tone={blade.tone}
                className="blade"
              />
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}

/**
 * The bed in the round: every specimen growing in one row in the live
 * scene, wilting as the key rules it out and drawn up round the last one
 * left. Its poster (and its whole self with motion off, 3D off or no WebGL)
 * is the same row drawn flat at true size on the same soil, framed as the
 * scene frames it, and it follows the key too: the plants ruled out dry and
 * lean, and the bed draws up round the one left. Decorative: the plots
 * below are the list.
 */
export function BedStage({
  plants,
  className,
}: {
  plants: readonly { slug: string; board: string }[];
  className?: string;
}) {
  const motion = useMotionOn();
  const board = encodeBed(plants);
  const posterRef = React.useRef<HTMLDivElement>(null);
  const plate = React.useMemo(() => drawBed(plants, ASPECT), [plants]);
  const alive = React.useSyncExternalStore(
    bedStore.subscribe,
    () => bedStore.getState().alive,
    () => null
  );
  const only = alive?.length === 1 ? alive[0] : undefined;
  const at = plate.plants.findIndex((p) => p.slug === only);
  const focus = at >= 0 ? at : null;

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
          <BedPoster plate={plate} focus={focus} />
        </div>
        {motion ? <LazySceneLoader route="projects" /> : null}
      </div>
    </div>
  );
}
