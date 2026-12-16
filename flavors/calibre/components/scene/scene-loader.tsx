"use client";

import type { SceneRoute } from "@/flavors/calibre/lib/scene/poses";
import { cn } from "@/flavors/calibre/lib/utils";

import {
  InspectControl,
  InspectHint,
} from "@/components/semantic/scene/inspect-control";
import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";

const importScene = () => import("./scene-root");

/**
 * The host the shared mount hook lends the session canvas to. Dragging turns
 * the movement all the way round (on touch, a sideways move or two fingers,
 * so the page still scrolls), pinch or ctrl + scroll zooms, and a double
 * click or tap resets. The keyboard twin and the one-time hint sit beside
 * the host, never inside it, and appear once the scene is live. The hint
 * stacks over the slot's jewel tags (z-10, later in the DOM) so it reads
 * on phones, where the tags crowd the lower half of the dial.
 */
export function SceneLoader({ route }: { route: SceneRoute }) {
  const { rootRef, hostRef, live } = useSceneMount(route, importScene);
  return (
    <div
      ref={rootRef}
      data-scene-root
      data-scene-live={live ? "" : undefined}
      className="absolute inset-0"
    >
      <div
        ref={hostRef}
        aria-hidden
        className={cn(
          "absolute inset-0 touch-pan-y",
          live && "cursor-grab data-[inspect=drag]:cursor-grabbing"
        )}
      />
      <InspectControl
        target={hostRef}
        className="pointer-events-none absolute bottom-[6%] left-1/2 z-10 flex -translate-x-1/2 gap-1 rounded-full opacity-0 focus-within:bg-ground/80 focus-within:opacity-100"
        buttonClassName="size-11 rounded-full text-lg text-ink outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus"
      />
      <InspectHint
        target={hostRef}
        className="pointer-events-none absolute bottom-[14%] left-1/2 z-20 m-0 w-max max-w-[62%] -translate-x-1/2 rounded-2xl bg-ground/95 px-3 py-1 text-center spec text-balance sm:max-w-none sm:rounded-full sm:whitespace-nowrap"
      />
    </div>
  );
}
