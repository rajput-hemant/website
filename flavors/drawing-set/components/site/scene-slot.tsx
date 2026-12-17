import { LazySceneLoader } from "@/flavors/drawing-set/components/scene/lazy-scene-loader";
import { SceneNav } from "@/flavors/drawing-set/components/scene/scene-nav";
import type { SceneRoute } from "@/flavors/drawing-set/lib/scene/poses";
import { cn } from "@/flavors/drawing-set/lib/utils";

import { ScenePoster } from "./scene-posters";

export type { SceneRoute };

export type SceneSize = "hero" | "fill" | "window" | "band" | "none";

const SIZE_CLASS: Record<Exclude<SceneSize, "none">, string> = {
  hero: "h-[56svh] md:h-[78svh]",
  fill: "h-full min-h-[40svh]",
  window: "h-[40svh] md:h-[44vh]",
  band: "h-[40svh] md:h-[55vh]",
};

/**
 * Where the scene sits on this page: the route's linework poster plus the
 * loader, which lends the session's one canvas to this slot and fades the
 * poster once it renders. Without WebGL the poster stays as the fallback.
 * The loader is lazy (it waits for load and idle anyway); on home the
 * drawers nav is not, since it is the page's way into each section.
 *
 * The view-transition name makes the slot a stacking context, so it sits at
 * z-11, just over the session's fixed canvas (z-10) and under the header and
 * dock (z-20): the loader's inspect hint, part tag and leaders then paint
 * over the linework, as their z-20 means them to.
 */
export function SceneSlot({
  route,
  size = "window",
  callouts,
  className,
}: {
  route: SceneRoute;
  size?: SceneSize;
  /** Home only: the drawer callouts' meta lines, keyed by href. */
  callouts?: Partial<Record<string, string>>;
  className?: string;
}) {
  if (size === "none") return null;

  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-size={size}
      style={{ viewTransitionName: "scene" }}
      className={cn("relative z-11 w-full", SIZE_CLASS[size], className)}
    >
      <div
        data-scene-poster
        aria-hidden
        className="absolute inset-0 p-4 transition-opacity duration-(--duration-ui) md:p-8"
      >
        <ScenePoster route={route} />
      </div>
      <LazySceneLoader route={route} />
      {/* Real links, so they render with the page, not with the loader. */}
      {route === "home" && <SceneNav meta={callouts} />}
    </div>
  );
}
