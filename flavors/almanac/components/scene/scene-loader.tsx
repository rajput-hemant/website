"use client";

import * as React from "react";
import type { SkyRoute } from "@/flavors/almanac/lib/plate";
import {
  setLive,
  setLook,
  skyStore,
} from "@/flavors/almanac/lib/scene/sky-store";
import { cn } from "@/flavors/almanac/lib/utils";

import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";

const importScene = () => import("./scene-root");

export type SkyLabel = { con: number; name: string };

/** Degrees of sky per CSS pixel of drag. */
const LOOK_PER_PX = 0.09;

/**
 * Turning the dome by hand: a drag across the live sky looks east and west,
 * and (mouse or pen) up and down. A finger only turns it sideways and lets
 * go when it moves mostly up or down, so a vertical swipe scrolls the page.
 * The range inputs beside the plate do the same from the keyboard.
 */
function useLookDrag(
  ref: React.RefObject<HTMLElement | null>,
  enabled: boolean
) {
  React.useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    el.style.touchAction = "pan-y";
    let id = -1;
    let touch = false;
    let active = false;
    let x0 = 0;
    let y0 = 0;
    let ra0 = 0;
    let dec0 = 0;
    const down = (e: PointerEvent) => {
      if (id !== -1 || e.button !== 0) return;
      id = e.pointerId;
      touch = e.pointerType === "touch";
      active = false;
      x0 = e.clientX;
      y0 = e.clientY;
      ({ ra: ra0, dec: dec0 } = skyStore.getState().look);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (!active) {
        if (Math.hypot(dx, dy) < (touch ? 10 : 4)) return;
        if (touch && Math.abs(dy) > Math.abs(dx)) {
          id = -1;
          return;
        }
        active = true;
        el.dataset.looking = "";
        try {
          el.setPointerCapture(id);
        } catch {
          // The pointer is gone already; the drag ends by itself.
        }
      }
      // Dragging the sky to the right brings the east (left) into view.
      setLook(ra0 + dx * LOOK_PER_PX, touch ? dec0 : dec0 + dy * LOOK_PER_PX);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      active = false;
      delete el.dataset.looking;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.style.touchAction = "";
    };
  }, [ref, enabled]);
}

/**
 * The host the shared mount hook lends the session canvas to, and the live
 * figure names: one span per constellation, placed by the scene once a slew
 * has settled (the poster draws its own), and the magnitudes overlay. With
 * `look`, the reader can turn the dome by dragging.
 */
export function SceneLoader({
  route,
  labels,
  look = false,
}: {
  route: SkyRoute;
  labels: readonly SkyLabel[];
  look?: boolean;
}) {
  const { rootRef, hostRef, live } = useSceneMount(route, importScene);
  useLookDrag(rootRef, look && live);

  React.useEffect(() => {
    setLive(live);
    return () => setLive(false);
  }, [live]);

  return (
    <div
      ref={rootRef}
      data-scene-root
      data-scene-live={live ? "" : undefined}
      className={cn(
        "absolute inset-0",
        look && live && "cursor-grab data-looking:cursor-grabbing"
      )}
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
      <div
        data-sky-mags
        aria-hidden
        className={cn(
          "sky-mags pointer-events-none absolute inset-0 z-[11] overflow-hidden",
          !live && "hidden"
        )}
      />
    </div>
  );
}
