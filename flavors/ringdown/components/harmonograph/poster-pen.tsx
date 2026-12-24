"use client";

import * as React from "react";
import {
  dialFigureNow,
  onDialFigure,
} from "@/flavors/ringdown/lib/harmonograph/dial";
import { arcAt } from "@/flavors/ringdown/lib/harmonograph/path";
import {
  drawnAfter,
  drawSeconds,
  onPenDone,
  penDone,
  penSeconds,
  posterRuns,
  posterStarts,
} from "@/flavors/ringdown/lib/harmonograph/pen-clock";

import { sceneStore } from "@/lib/scene/store";
import { useMotionOn } from "@/components/semantic/use-root-data";

/** Keyframes per drawing: enough that the hurry reads as a curve. */
const STEPS = 48;

/**
 * The page's own drawing on the poster. With motion on, the engraving's
 * card opens blank (CSS, before any script) and this inks the figure on
 * the page's pen clock (pen-clock.ts), slow at first and then hurrying,
 * exactly as the live scene does. When the scene arrives it picks up the
 * clock where the poster has got to, and the poster rests (paused, as it
 * is hidden); if the scene steps down to the poster, the poster carries
 * on from the scene's time. The ink follows the line's length, so the
 * time is mapped through the figure's arc profile. Once the drawing is
 * done, or another figure replaces it, the stage is marked
 * `data-intro-done` and the finished figure shows.
 */
export function PosterPen({
  swings,
  arc,
}: {
  /** The page figure's swings. */
  swings: number;
  /** Its arc profile (path.ts `arcProfile`). */
  arc: readonly number[];
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const motion = useMotionOn();
  const profile = arc.join(" ");

  React.useLayoutEffect(() => {
    const slot = ref.current?.closest<HTMLElement>("[data-scene-slot]");
    if (!slot) return;
    if (!motion) {
      slot.setAttribute("data-intro-done", "");
      return;
    }
    const key = slot.dataset.sceneBoard ?? "";
    const shares = profile.split(" ").map(Number);
    const total = drawSeconds(swings);
    const frames: Keyframe[] = [];
    for (let k = 0; k <= STEPS; k++) {
      const share = Math.min(
        1,
        drawnAfter((total * k) / STEPS, swings) / swings
      );
      frames.push({
        offset: k / STEPS,
        strokeDashoffset: String(1 - arcAt(shares, share)),
      });
    }
    const inks = slot.querySelectorAll<SVGPathElement>(".rd-intro-ink");
    const anims: Animation[] = [];
    for (const ink of inks) {
      if (typeof ink.animate !== "function") continue;
      anims.push(
        ink.animate(frames, {
          duration: total * 1000,
          fill: "forwards",
          easing: "linear",
        })
      );
    }
    slot.removeAttribute("data-intro-done");
    posterStarts(key);

    const finish = () => {
      slot.setAttribute("data-intro-done", "");
      for (const a of anims) a.cancel();
    };
    const first = anims[0];
    if (first) first.onfinish = () => penDone(key);
    const live = (on: boolean) => {
      if (on) {
        // Hidden behind the live scene, which now holds the clock.
        for (const a of anims) a.pause();
        return;
      }
      const at = penSeconds(key);
      if (at === null) {
        finish();
        return;
      }
      posterRuns(key, at);
      for (const a of anims) {
        a.currentTime = Math.min(total, at) * 1000;
        a.play();
      }
    };
    if (sceneStore.getState().live) live(true);
    const offStore = sceneStore.subscribe((s, prev) => {
      if (s.live !== prev.live) live(s.live);
    });
    const offDone = onPenDone(finish);
    // Turning the dials sets a new figure: the page's drawing is over.
    const offDial = onDialFigure(() => {
      if (dialFigureNow()) penDone(key);
    });
    return () => {
      offStore();
      offDone();
      offDial();
      for (const a of anims) a.cancel();
      slot.setAttribute("data-intro-done", "");
    };
  }, [motion, swings, profile]);

  return <span ref={ref} hidden />;
}
