import { LazySceneLoader } from "@/flavors/timetable/components/scene/lazy-scene-loader";
import type { SceneRoute } from "@/flavors/timetable/lib/scene/poses";
import { cn } from "@/flavors/timetable/lib/utils";

import { SceneDock } from "./scene-dock";
import { ScenePoster } from "./scene-poster";

export type { SceneRoute };
export type SceneSize = "hero" | "header" | "mini" | "none";

/**
 * Each size holds its aspect: a short viewport narrows the slot instead of
 * squashing it, so the poster (projected at this aspect) and the live frame
 * always agree.
 */
export const SLOT_ASPECT: Record<Exclude<SceneSize, "none">, number> = {
  hero: 16 / 11,
  header: 16 / 10,
  mini: 16 / 7,
};

const SIZE_CLASS: Record<Exclude<SceneSize, "none">, string> = {
  hero: "aspect-[16/11] w-full max-w-[calc(62svh*16/11)]",
  header: "aspect-[16/10] w-full max-w-[calc(40svh*16/10)]",
  mini: "aspect-[16/7] w-full max-w-[calc(28svh*16/7)]",
};

/**
 * Where the indicator hangs on this page: the route's static drawing plus
 * the loader, which lends the session's one canvas to this slot and fades
 * the drawing once it renders. `board` overrides what it reads at rest;
 * `dock` lets it follow the reader into the page's `SceneDockTarget`, and
 * `live={false}` keeps the drawing only (for a page with its own canvas).
 */
export function SceneSlot({
  route,
  size = "header",
  board,
  dock,
  live = true,
  className,
}: {
  route: SceneRoute;
  size?: SceneSize;
  /** `"TOP|BOTTOM|TAG"`: the page's own resting board. */
  board?: string | undefined;
  dock?: boolean | undefined;
  live?: boolean | undefined;
  className?: string;
}) {
  if (size === "none") return null;
  const scene = (
    <>
      <div
        data-scene-poster
        aria-hidden
        className="absolute inset-0 transition-opacity duration-(--duration-ui)"
      >
        <ScenePoster route={route} board={board} aspect={SLOT_ASPECT[size]} />
      </div>
      {live ? <LazySceneLoader route={route} /> : null}
    </>
  );
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-size={size}
      data-scene-board={board}
      style={{ viewTransitionName: "scene" }}
      // The view-transition name makes the slot a stacking context: z-11
      // lifts it just over the fixed canvas (z-10), so the tilt button
      // (z-20 inside) paints over the indicator, under the sign band.
      className={cn("relative z-11 select-none", SIZE_CLASS[size], className)}
    >
      {dock ? <SceneDock>{scene}</SceneDock> : scene}
    </div>
  );
}
