"use client";

import type { SceneRoute } from "@/flavors/darkroom/lib/scene/poses";
import { cn } from "@/flavors/darkroom/lib/utils";

import {
  InspectControl,
  InspectHint,
} from "@/components/semantic/scene/inspect-control";
import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";
import { useCoarsePointer } from "@/components/semantic/use-media-query";

const importScene = () => import("./scene-root");

/** One instruction for the tray, in the edition's words: it ripples and turns. */
function hintFor(coarse: boolean) {
  if (coarse) return "swipe sideways to turn · pinch to zoom";
  const key = /Mac/i.test(navigator.userAgent) ? "cmd" : "ctrl";
  return `move to ripple · drag to turn · ${key} + scroll to zoom`;
}

/** The host the shared mount hook lends the session canvas to. Touch drags sideways only, so the page still scrolls. */
export function SceneLoader({ route }: { route: SceneRoute }) {
  const { rootRef, hostRef, live } = useSceneMount(route, importScene);
  const coarse = useCoarsePointer();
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
      {/* Under the tray, at the right of the caption row: never over the print. */}
      <InspectHint
        target={hostRef}
        text={hintFor(coarse)}
        className="pointer-events-none absolute top-full right-0 z-10 m-0 pt-2 text-right edge text-[0.75rem] whitespace-nowrap max-sm:max-w-[40%] max-sm:whitespace-normal"
      />
    </div>
  );
}
