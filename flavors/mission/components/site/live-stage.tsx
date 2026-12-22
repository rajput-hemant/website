"use client";

import * as React from "react";
import { LazySceneLoader } from "@/flavors/mission/components/scene/lazy-scene-loader";
import type { PosterMission } from "@/flavors/mission/lib/scene/drawing";
import {
  advanceBoard,
  encodeBoard,
  type Board,
  type SceneRoute,
} from "@/flavors/mission/lib/scene/poses";
import { useToday } from "@/flavors/mission/lib/today";
import { cn } from "@/flavors/mission/lib/utils";

import { ScenePoster } from "./scene-poster";

/**
 * The slot itself: the drawn globe, and the loader that lends the session's
 * canvas to it. Prerendered with the build's day, then read on the real one
 * after hydration, so the poster, the scene and the plot all agree on today.
 */
export function LiveStage({
  route,
  board,
  missions,
  className,
}: {
  route: SceneRoute;
  board: Board;
  missions?: readonly PosterMission[] | undefined;
  className?: string;
}) {
  const today = useToday();
  const live = React.useMemo(
    () => (today ? advanceBoard(board, today) : board),
    [board, today]
  );
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={encodeBoard(live)}
      style={{ viewTransitionName: "scene" }}
      className={cn("relative w-full", className)}
    >
      <div
        data-scene-poster
        aria-hidden
        className="absolute inset-0 transition-opacity duration-(--duration-ui)"
      >
        <ScenePoster route={route} board={live} missions={missions} />
      </div>
      <LazySceneLoader route={route} />
    </div>
  );
}
