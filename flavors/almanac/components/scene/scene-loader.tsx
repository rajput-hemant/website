"use client";

import type { SkyRoute } from "@/flavors/almanac/lib/plate";
import { cn } from "@/flavors/almanac/lib/utils";

import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";

const importScene = () => import("./scene-root");

export type SkyLabel = { con: number; name: string };

/**
 * The host the shared mount hook lends the session canvas to, and the live
 * figure names: one span per constellation, placed by the scene once a slew
 * has settled (the poster draws its own). The pointer only leans the view,
 * so the host never takes a drag and the page scrolls through it.
 */
export function SceneLoader({
  route,
  labels,
}: {
  route: SkyRoute;
  labels: readonly SkyLabel[];
}) {
  const { rootRef, hostRef, live } = useSceneMount(route, importScene);
  return (
    <div
      ref={rootRef}
      data-scene-root
      data-scene-live={live ? "" : undefined}
      className="absolute inset-0"
    >
      <div ref={hostRef} aria-hidden className="absolute inset-0" />
      <div
        data-sky-labels
        data-moving=""
        aria-hidden
        className={cn(
          "sky-labels pointer-events-none absolute inset-0 z-[11] overflow-hidden",
          !live && "hidden"
        )}
      >
        {labels.map((label) => (
          <span key={label.con} data-con={label.con} hidden>
            {label.name}
          </span>
        ))}
      </div>
    </div>
  );
}
