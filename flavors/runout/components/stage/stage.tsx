import type * as React from "react";
import {
  StageArt,
  StageSleeve,
} from "@/flavors/runout/components/art/stage-art";
import { LazySceneLoader } from "@/flavors/runout/components/scene/lazy-scene-loader";
import {
  encodeBoard,
  stageTilt,
  type SceneRoute,
  type StageBoard,
} from "@/flavors/runout/lib/stage";
import { cn } from "@/flavors/runout/lib/utils";

import { LazyPosterSwap } from "./lazy-poster-swap";
import { StageCaption } from "./stage-caption";

/**
 * The turntable: the drawn still plus the loader, which lends the session's
 * one canvas to this slot and hides the still once a frame is on screen.
 * The slot's box is the stage box, so the handoff never moves and CLS stays
 * 0. The still is drawn flat and laid on the table at the camera's raking
 * angle in CSS (`stageTilt`), and so is `children`: a layer in table
 * coordinates over the scene, e.g. the tonearm's grip. The sleeve on the
 * table is an element of its own (`StageSleeve`), the one a page change
 * carries a sleeve to and from. Under it, the
 * caption names what is showing and, live, offers play and turn over.
 * Everything here but the caption's text is decorative: the page says the
 * same in HTML.
 */
export function Stage({
  route,
  board,
  className,
  children,
}: {
  route: SceneRoute;
  board: StageBoard;
  className?: string;
  /** Laid over the stage, e.g. a control surface over the record. */
  children?: React.ReactNode;
}) {
  const shown = board.releases[board.current];
  if (!shown) return null;
  const tilt = stageTilt();
  return (
    <div className={cn("min-w-0", className)}>
      <div
        data-scene-slot
        data-scene-route={route}
        data-scene-board={encodeBoard(board)}
        className="@container relative aspect-[1925/1140] w-full"
      >
        <div
          data-scene-poster
          aria-hidden
          className="absolute inset-0 transition-opacity duration-(--duration-ui)"
        >
          <StageArt
            spec={shown}
            sleeve={false}
            className="size-full"
            style={{ transform: tilt }}
          />
          {/* The sleeve is its own element, laid on the same table, and
              named so the sleeve carried from the crate lands on it
              (styles.css, `ro-stage`). */}
          <div
            className="stage-table pointer-events-none absolute inset-0"
            style={{ transform: tilt }}
          >
            <StageSleeve
              spec={shown}
              style={{ viewTransitionName: "ro-stage" }}
            />
          </div>
        </div>
        <LazySceneLoader route={route} />
        <LazyPosterSwap />
        {children ? (
          <div
            className="pointer-events-none absolute inset-0 z-11 overflow-clip"
            style={{ transform: tilt }}
          >
            {children}
          </div>
        ) : null}
      </div>
      <StageCaption
        releases={board.releases.map((r) => ({
          key: r.key,
          catalogue: r.catalogue,
          title: r.title,
        }))}
        current={board.current}
      />
    </div>
  );
}
