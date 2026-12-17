"use client";

import * as React from "react";
import type { SceneRoute } from "@/flavors/drawing-set/lib/scene/poses";
import { cn } from "@/flavors/drawing-set/lib/utils";

import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";

const importScene = () => import("./scene-root");
const InspectDom = React.lazy(() => import("./inspect-dom"));

/**
 * Renders inside the Shell's scene slot, next to its `[data-scene-poster]`.
 * The shared mount hook picks the tier, loads the scene chunk once the slot
 * nears the viewport, draws the desk over `hostRef` on the session's fixed
 * canvas (z-10) and hides the poster once a frame is on screen; this adds
 * the leaders to the drawers nav (which the slot renders on home), the tag
 * that names a hovered part's destination, and the tilt button, all at z-20
 * so they paint over the canvas.
 */
export function SceneLoader({ route }: { route: SceneRoute }) {
  const { rootRef, hostRef, live, canTilt, enableTilt } = useSceneMount(
    route,
    importScene
  );
  const home = route === "home";

  return (
    <div ref={rootRef} data-scene-root className="absolute inset-0">
      <div
        ref={hostRef}
        aria-hidden
        className={cn(
          "absolute inset-0 touch-pan-y",
          home && "md:right-[190px]",
          live && "cursor-grab data-[inspect=drag]:cursor-grabbing"
        )}
      />
      {/* Loaded once the desk is live, so the pages' own JS stays small. */}
      {live && (
        <React.Suspense fallback={null}>
          <InspectDom target={hostRef} home={home} />
        </React.Suspense>
      )}
      <svg
        data-scene-leaders
        aria-hidden
        className="pointer-events-none absolute inset-0 z-20 size-full overflow-visible"
      />
      {/* The world names the hovered part's destination here (world.tsx). */}
      <span
        data-scene-tag
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 z-20 border border-accent bg-ground px-2 py-1 font-mono text-mono-xs tracking-[0.08em] whitespace-nowrap text-accent uppercase opacity-0 transition-opacity duration-(--duration-ui) data-[on]:opacity-100"
      />
      {canTilt && (
        <button
          type="button"
          onClick={enableTilt}
          aria-label="Tilt to turn"
          className="absolute top-2 right-2 z-20 grid size-11 place-items-center border border-line-strong bg-ground text-ink-soft"
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="size-5 fill-none stroke-current [stroke-width:1.5]"
          >
            <rect x="7" y="3" width="10" height="18" rx="1.5" />
            <path d="M3 9a9 9 0 0 0 0 6M21 9a9 9 0 0 1 0 6" />
          </svg>
        </button>
      )}
    </div>
  );
}
