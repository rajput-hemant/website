import { LazySceneLoader } from "@/flavors/press/components/scene/lazy-scene-loader";
import type { SceneRoute } from "@/flavors/press/lib/scene/poses";
import { cn } from "@/flavors/press/lib/utils";

import { SceneCallouts } from "./scene-callouts";
import { ScenePoster } from "./scene-poster";

export type { SceneRoute };

/**
 * Where the press sits on this page: the drawn poster plus the loader, which
 * lends the session's one canvas to this slot and fades the poster once a
 * frame is on screen. The caption keeps its room (invisible) until then, so
 * the page does not shift when the canvas goes live.
 */
export function SceneSlot({
  route,
  caption,
  compact = false,
  className,
}: {
  route: SceneRoute;
  /** What the press does on this page; the home hero's when left out. */
  caption?: string;
  /** In an inner sheet's rail: the callouts are dropped, the caption is shorter type. */
  compact?: boolean;
  className?: string;
}) {
  return (
    <figure className={cn("group/fig relative m-0", className)}>
      <div
        data-scene-slot
        data-scene-route={route}
        style={{ viewTransitionName: "scene" }}
        className="relative aspect-[560/460] w-full select-none"
      >
        <div
          data-scene-poster
          aria-hidden
          className="absolute inset-0 transition-opacity duration-(--duration-ui)"
        >
          <ScenePoster route={route} callouts={!compact} />
        </div>
        <LazySceneLoader route={route} />
      </div>
      {compact ? null : <SceneCallouts route={route} />}
      {caption ? (
        <figcaption aria-hidden className="mt-2 slug max-sm:hidden">
          {caption}
          <span className="hidden fine:group-has-[[data-scene-live]]/fig:inline">
            {" "}
            Drag the corner to peel; all the way turns the sheet.
          </span>
        </figcaption>
      ) : (
        <figcaption
          aria-hidden
          className="mt-2 hidden slug fine:invisible fine:block fine:group-has-[[data-scene-live]]/fig:visible"
        >
          Fig. 1 &nbsp;The press: P1 and P2 drums. Drag the corner to peel it;
          all the way turns the page.
        </figcaption>
      )}
    </figure>
  );
}
