"use client";

import * as React from "react";
import type { PlateView } from "@/flavors/lens/lib/scene/plate";
import type { SceneRoute } from "@/flavors/lens/lib/scene/pose";

import { clearHovered, setHovered, useSceneStore } from "@/lib/scene/store";

import type { PosterView } from "./poster-view";

type DrawPlate = typeof PosterView;

/** The drawing of a hovered plate, fetched the first time one is wanted. */
let drawn: DrawPlate | null = null;
let loading: Promise<DrawPlate> | null = null;
const loadDrawing = () =>
  (loading ??= import("./poster-view").then((mod) => {
    drawn = mod.PosterView;
    return drawn;
  }));

const itemOf = (target: EventTarget | null) =>
  target instanceof Element
    ? target.closest<HTMLElement>("[data-scene-item]")
    : null;

/**
 * Pointing at or focusing a `data-scene-item` marks it hovered in the scene
 * store, with or without the canvas: the live scene binds the same events,
 * so this keeps the slide tray working on the poster (reduced motion,
 * motion or 3D off, a stepped-down or a lost scene). Setting the same id
 * twice changes nothing, so the two never fight.
 */
function useHoverSource(enabled: boolean, onHover: (draw: DrawPlate) => void) {
  React.useEffect(() => {
    if (!enabled) return;
    let live = true;
    /** The item pointed at while the drawing was still on its way. */
    let waiting: string | null = null;
    const over = (e: Event) => {
      const id = itemOf(e.target)?.dataset.sceneItem;
      if (!id) return;
      // The plate and the drawn glass swap together: until the drawing
      // has arrived, neither does, so the loupe never shows the old name
      // over the new plate.
      if (drawn) {
        setHovered(id);
        onHover(drawn);
        return;
      }
      waiting = id;
      void loadDrawing().then((draw) => {
        if (!live || waiting !== id) return;
        waiting = null;
        setHovered(id);
        onHover(draw);
      });
    };
    const out = (e: PointerEvent | FocusEvent) => {
      const el = itemOf(e.target);
      const id = el?.dataset.sceneItem;
      if (!el || !id) return;
      if (e.relatedTarget instanceof Node && el.contains(e.relatedTarget)) {
        return;
      }
      if (waiting === id) waiting = null;
      clearHovered(id);
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("focusin", over);
    document.addEventListener("pointerout", out);
    document.addEventListener("focusout", out);
    // Fetch the drawing while the page is idle, so the first swap is ready.
    const warm = window.setTimeout(() => void loadDrawing(), 1500);
    return () => {
      live = false;
      window.clearTimeout(warm);
      document.removeEventListener("pointerover", over);
      document.removeEventListener("focusin", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("focusout", out);
    };
  }, [enabled, onHover]);
}

/**
 * The drawn bench, which follows the hovered plate as the live glass does:
 * the page's own plate is the server's drawing (`children`); pointing at a
 * slide draws that plate's instead (`PosterView`), so the slide tray swaps
 * plates whether or not the scene is up. Decorative: every word is also in
 * the page.
 */
export function BenchPoster({
  route,
  base,
  plates = [],
  children,
}: {
  route: SceneRoute;
  base: PlateView;
  plates?: readonly PlateView[];
  children: React.ReactNode;
}) {
  // The first plate is painted as served; only a swap after that fades in.
  const [Draw, setDraw] = React.useState<DrawPlate | null>(null);
  const markSwapped = React.useCallback(
    (draw: DrawPlate) => setDraw(() => draw),
    []
  );
  useHoverSource(plates.length > 0, markSwapped);
  const hovered = useSceneStore((s) => s.hovered);
  // A plate hovered from the live scene before the drawing is here keeps
  // the served one (the poster is under the glass then, unseen).
  const view = (Draw && plates.find((plate) => plate.id === hovered)) || base;
  return (
    <div
      data-scene-poster
      data-poster-plate={view.id}
      aria-hidden
      className="absolute inset-0 transition-opacity duration-(--duration-ui)"
    >
      {Draw === null ? (
        children
      ) : (
        <Draw key={view.id} route={route} view={view} swapped />
      )}
    </div>
  );
}
