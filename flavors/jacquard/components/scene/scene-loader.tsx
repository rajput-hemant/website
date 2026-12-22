"use client";

import * as React from "react";
import type { SceneRoute } from "@/flavors/jacquard/lib/scene/poses";
import { cn } from "@/flavors/jacquard/lib/utils";
import { createPortal } from "react-dom";

import {
  InspectControl,
  InspectHint,
} from "@/components/semantic/scene/inspect-control";
import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";
import { useCoarsePointer } from "@/components/semantic/use-media-query";

const importScene = () => import("./scene-root");

/** The host the shared mount hook lends the session canvas to. */
export function SceneLoader({ route }: { route: SceneRoute }) {
  const { rootRef, hostRef, live } = useSceneMount(route, importScene);
  // The one-time hint lives on its own line under the cloth (the slot's
  // `data-scene-hint`), never on the cloth: short enough for one line in
  // the narrowest aside, and on a mouse shown only while the figure is
  // pointed at or focused.
  const [hintLine, setHintLine] = React.useState<HTMLElement | null>(null);
  const findHintLine = React.useCallback((el: HTMLElement | null) => {
    setHintLine(
      el?.closest("figure")?.querySelector<HTMLElement>("[data-scene-hint]") ??
        null
    );
  }, []);
  const coarse = useCoarsePointer();
  const words = coarse
    ? "swipe to turn · pinch to zoom"
    : `drag to turn · ${/Mac/i.test(navigator.userAgent) ? "cmd" : "ctrl"} + scroll zooms`;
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
        className="pointer-events-none absolute bottom-0 left-1/2 z-10 flex -translate-x-1/2 gap-1 rounded-full opacity-0 focus-within:bg-ground/80 focus-within:opacity-100"
        buttonClassName="size-11 rounded-full text-lg text-ink outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus"
      />
      <span ref={findHintLine} hidden />
      {hintLine
        ? createPortal(
            <InspectHint
              target={hostRef}
              text={words}
              className="m-0 truncate label text-[0.625rem] leading-5 fine:opacity-0 fine:transition-opacity fine:duration-(--duration-ui) fine:[figure:focus-within_&]:opacity-100 fine:[figure:hover_&]:opacity-100"
            />,
            hintLine
          )
        : null}
    </div>
  );
}
