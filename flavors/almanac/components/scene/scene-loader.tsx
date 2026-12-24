"use client";

import * as React from "react";
import type { SkyRoute } from "@/flavors/almanac/lib/plate";
import {
  setLive,
  setLook,
  setZoom,
  skyStore,
} from "@/flavors/almanac/lib/scene/sky-store";
import { cn } from "@/flavors/almanac/lib/utils";

import { useSceneMount } from "@/components/semantic/scene/use-scene-mount";

const importScene = () => import("./scene-root");

export type SkyLabel = { con: number; name: string };

/** Degrees of sky per CSS pixel of drag, at the plate's own field. */
const LOOK_PER_PX = 0.09;
/** A release faster than this (px per ms) lets the dome coast on. */
const COAST_MIN = 0.15;
/** The coast's decay time, ms, and the speed it stops under (px per ms). */
const COAST_TAU = 260;
const COAST_STOP = 0.015;

/**
 * Turning the dome by hand: a drag across the live sky looks east and west
 * (all the way round), and (mouse or pen) up and down; two fingers pinch,
 * or a trackpad pinch (a wheel with ctrl), opens or closes the field. A
 * single finger only turns it sideways and lets go when it moves mostly up
 * or down, so a vertical swipe scrolls the page. The range inputs beside
 * the plate do the same from the keyboard. A brisk release lets the dome
 * coast on a little, easing to rest within about a second (frames run only
 * while it coasts; a new press stops it).
 */
function useLookDrag(
  ref: React.RefObject<HTMLElement | null>,
  enabled: boolean
) {
  React.useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    el.style.touchAction = "pan-y";
    // A press here turns the sky: never a text selection or a native drag,
    // either of which would take the pointer's later events.
    el.style.userSelect = "none";
    el.style.webkitUserSelect = "none";
    let id = -1;
    let touch = false;
    let active = false;
    let x0 = 0;
    let y0 = 0;
    let ra0 = 0;
    let dec0 = 0;
    let per = LOOK_PER_PX;
    // A second finger: the pinch's own pointer and the spread it started at.
    let pinchId = -1;
    let px = 0;
    let py = 0;
    let spread0 = 0;
    let zoom0 = 1;
    let x1 = 0;
    let y1 = 0;
    // The release's speed, px per ms, smoothed over the last moves.
    let vx = 0;
    let vy = 0;
    let lastT = 0;
    let pinched = false;
    let coastId = 0;
    const stopCoast = () => {
      if (coastId) cancelAnimationFrame(coastId);
      coastId = 0;
    };
    const coast = (sideways: boolean) => {
      let prev = performance.now();
      const step = (now: number) => {
        const dt = Math.min(48, now - prev);
        prev = now;
        const decay = Math.exp(-dt / COAST_TAU);
        vx *= decay;
        vy *= decay;
        const state = skyStore.getState();
        const k = LOOK_PER_PX * state.zoom * dt;
        setLook(
          state.look.ra + vx * k,
          sideways ? state.look.dec : state.look.dec + vy * k
        );
        coastId =
          Math.hypot(vx, vy) < COAST_STOP ? 0 : requestAnimationFrame(step);
      };
      coastId = requestAnimationFrame(step);
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      stopCoast();
      if (id !== -1) {
        if (pinchId !== -1 || e.pointerType !== "touch" || !touch) return;
        pinchId = e.pointerId;
        pinched = true;
        px = e.clientX;
        py = e.clientY;
        spread0 = Math.max(1, Math.hypot(px - x1, py - y1));
        zoom0 = skyStore.getState().zoom;
        active = true;
        el.dataset.looking = "";
        try {
          el.setPointerCapture(pinchId);
        } catch {
          // Gone already.
        }
        return;
      }
      id = e.pointerId;
      touch = e.pointerType === "touch";
      // A mouse press that wanders off the plate before the drag is taken
      // (the top edge, say) must not start a selection in the page beyond.
      if (!touch) e.preventDefault();
      // The release can land anywhere: a press that leaves the plate before
      // its first move is never captured, so its pointerup would miss the
      // plate and leave the gesture open. Listen on the window until it ends.
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
      active = false;
      x0 = x1 = e.clientX;
      y0 = y1 = e.clientY;
      vx = 0;
      vy = 0;
      lastT = e.timeStamp;
      pinched = false;
      const state = skyStore.getState();
      ra0 = state.look.ra;
      dec0 = state.look.dec;
      per = LOOK_PER_PX * state.zoom;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId === pinchId) {
        px = e.clientX;
        py = e.clientY;
      } else if (e.pointerId === id) {
        // A mouse or pen back over the plate with no button held lost its
        // release somewhere the page never heard: the gesture is over.
        if (!touch && e.buttons === 0) {
          end();
          return;
        }
        const dt = e.timeStamp - lastT;
        if (dt > 0) {
          vx = 0.7 * ((e.clientX - x1) / dt) + 0.3 * vx;
          vy = 0.7 * ((e.clientY - y1) / dt) + 0.3 * vy;
          lastT = e.timeStamp;
        }
        x1 = e.clientX;
        y1 = e.clientY;
      } else return;
      if (pinchId !== -1) {
        // Fingers apart narrow the field (closer), together widen it.
        setZoom((zoom0 * spread0) / Math.max(1, Math.hypot(px - x1, py - y1)));
        return;
      }
      const dx = x1 - x0;
      const dy = y1 - y0;
      if (!active) {
        if (Math.hypot(dx, dy) < (touch ? 10 : 4)) return;
        if (touch && Math.abs(dy) > Math.abs(dx)) {
          end();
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
      setLook(ra0 + dx * per, touch ? dec0 : dec0 + dy * per);
    };
    const end = () => {
      id = -1;
      pinchId = -1;
      active = false;
      delete el.dataset.looking;
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    function up(e: PointerEvent) {
      if (e.pointerId === pinchId) {
        pinchId = -1;
        // The remaining finger carries on turning from here.
        x0 = x1;
        y0 = y1;
        ra0 = skyStore.getState().look.ra;
        dec0 = skyStore.getState().look.dec;
        return;
      }
      if (e.pointerId !== id) return;
      // Only a turn released on the move coasts: not a pinch, not a pause.
      const fling =
        active &&
        !pinched &&
        e.type === "pointerup" &&
        e.timeStamp - lastT < 100 &&
        Math.hypot(vx, touch ? 0 : vy) > COAST_MIN &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const sideways = touch;
      end();
      if (fling) coast(sideways);
    }
    const noNativeDrag = (e: DragEvent) => e.preventDefault();
    // A trackpad pinch arrives as a wheel with ctrl; a plain wheel scrolls.
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      setZoom(skyStore.getState().zoom * Math.exp(e.deltaY * 0.01));
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("dragstart", noNativeDrag);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      stopCoast();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      el.removeEventListener("dragstart", noNativeDrag);
      el.removeEventListener("wheel", wheel);
      el.style.touchAction = "";
      el.style.userSelect = "";
      el.style.webkitUserSelect = "";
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
