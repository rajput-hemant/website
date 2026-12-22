import type { PosterMission } from "@/flavors/mission/lib/scene/drawing";
import {
  SITE,
  type Board,
  type SceneRoute,
} from "@/flavors/mission/lib/scene/poses";
import { cn } from "@/flavors/mission/lib/utils";

import { LiveStage } from "./live-stage";

export type { SceneRoute };

/**
 * Fig. 1 on this page: the drawn globe plus the loader, which lends the
 * session's one canvas to this slot and fades the poster once a frame is on
 * screen. The orbits ride on `data-scene-board`. The inspect hint says how
 * to turn it, and only where it can be turned, so the caption doesn't.
 */
export function SceneSlot({
  route,
  board,
  caption,
  title = "Launch site and phase orbits",
  fill = false,
  missions,
  className,
  stageClassName,
}: {
  /** The missions on the page, in its order, for the poster's satellites. */
  missions?: readonly PosterMission[] | undefined;
  route: SceneRoute;
  board: Board;
  caption: string;
  title?: string;
  /** Fill the parent's height instead of keeping a square. */
  fill?: boolean;
  className?: string;
  /** The stage's own size, in place of the square. */
  stageClassName?: string;
}) {
  return (
    <figure
      data-print="hide"
      className={cn("m-0 flex flex-col gap-3", fill && "h-full", className)}
    >
      <p className="flex flex-wrap justify-between gap-x-4 gap-y-1 label text-ink-soft">
        <span>
          <b className="font-semibold text-ink">Fig. 1</b>&nbsp; {title}
        </span>
        <span>
          {SITE.lat.toFixed(2)}° N {SITE.lon.toFixed(2)}° E
        </span>
      </p>
      <LiveStage
        route={route}
        board={board}
        missions={missions}
        className={
          stageClassName ?? (fill ? "min-h-[18rem] flex-1" : "aspect-square")
        }
      />
      <figcaption className="label">{caption}</figcaption>
    </figure>
  );
}
