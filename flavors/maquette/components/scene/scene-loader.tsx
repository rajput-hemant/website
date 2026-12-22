"use client";

import type { SceneRoute } from "@/flavors/maquette/lib/scene/poses";
import { cn } from "@/flavors/maquette/lib/utils";

import {
  InspectControl,
  InspectHint,
} from "@/components/semantic/scene/inspect-control";
import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";
import { useCoarsePointer } from "@/components/semantic/use-media-query";

const importScene = () => import("./scene-root");

/** The host the shared mount hook lends the session canvas to. Touch drags sideways only, so the page still scrolls. */
export function SceneLoader({
  route,
  hint,
}: {
  route: SceneRoute;
  /** The edition's own words for the one hint, where the page has any. */
  hint?: string | undefined;
}) {
  const { rootRef, hostRef, live } = useSceneMount(route, importScene);
  // The page's words speak of a mouse; touch keeps the shared swipe hint.
  const coarse = useCoarsePointer();
  const text = coarse ? undefined : hint;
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
        className="pointer-events-none absolute bottom-[1.5%] left-1/2 z-10 flex -translate-x-1/2 gap-1 rounded-full opacity-0 focus-within:pointer-events-auto focus-within:bg-ground/85 focus-within:opacity-100"
        buttonClassName="size-11 rounded-full text-lg text-ink outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus"
      />
      <InspectHint
        target={hostRef}
        {...(text !== undefined && { text })}
        className="pointer-events-none absolute bottom-[3%] left-1/2 z-10 m-0 w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 rounded-[0.75rem] bg-ground/85 px-3 py-1 text-center caps leading-snug text-balance"
      />
    </div>
  );
}
