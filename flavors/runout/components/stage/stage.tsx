import type * as React from "react";
import { StageArt } from "@/flavors/runout/components/art/stage-art";
import { LazySceneLoader } from "@/flavors/runout/components/scene/lazy-scene-loader";
import {
  encodeBoard,
  type SceneRoute,
  type StageBoard,
} from "@/flavors/runout/lib/stage";
import { cn } from "@/flavors/runout/lib/utils";

import { StageCaption } from "./stage-caption";

/**
 * The turntable: the drawn still plus the loader, which lends the session's
 * one canvas to this slot and hides the still once a frame is on screen.
 * The slot's box is the stage box, so the handoff never moves and CLS stays
 * 0. Under it, the caption names what is showing and, live, offers play and
 * turn over. Everything here but the caption's text is decorative: the page
 * says the same in HTML.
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
  return (
    <div className={cn("min-w-0", className)}>
      <div
        data-scene-slot
        data-scene-route={route}
        data-scene-board={encodeBoard(board)}
        style={{ viewTransitionName: "ro-stage" }}
        className="relative aspect-[1925/1140] w-full"
      >
        <div
          data-scene-poster
          aria-hidden
          className="absolute inset-0 transition-opacity duration-(--duration-ui)"
        >
          <StageArt spec={shown} className="size-full" />
        </div>
        <LazySceneLoader route={route} />
        {children}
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
