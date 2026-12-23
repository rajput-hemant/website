"use client";

import * as React from "react";

import { useMotionOn } from "@/components/semantic/use-root-data";

/** Stiffness and damping of a pegged sheet (per second squared, per second). */
const STIFF = 38;
const DAMP = 3.2;
/** Degrees a sheet may lift off the line. */
const MOST = 26;
/** Below these the sheet hangs still and the loop stops. */
const REST_ANGLE = 0.05;
const REST_SPEED = 0.2;

type Hung = { el: HTMLElement; angle: number; speed: number };

/**
 * The air of a hand passing the drying line: a pointer moving over a
 * pegged sheet (or a tap on one) pushes it, and it swings out of the
 * line about its pegs and settles, lit as it turns. Each sheet is a
 * damped spring; frames run only while one is moving, then stop. With
 * motion off nothing swings.
 */
export function SwayHand() {
  const here = React.useRef<HTMLSpanElement>(null);
  const motion = useMotionOn();

  React.useEffect(() => {
    const line = here.current?.closest<HTMLElement>("[data-eb-line]");
    if (!line || !motion) return;
    const sheets: Hung[] = [
      ...line.querySelectorAll<HTMLElement>(".eb-hung-sheet"),
    ].map((el) => ({ el, angle: 0, speed: 0 }));
    let frame = 0;
    let last = 0;

    const write = (h: Hung) => {
      if (h.angle === 0 && h.speed === 0) {
        h.el.style.removeProperty("--sway");
        return;
      }
      h.el.style.setProperty("--sway", h.angle.toFixed(2));
    };
    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(1 / 30, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      let moving = false;
      for (const h of sheets) {
        if (h.angle === 0 && h.speed === 0) continue;
        h.speed += (-STIFF * h.angle - DAMP * h.speed) * dt;
        h.angle = Math.max(-MOST, Math.min(MOST, h.angle + h.speed * dt));
        if (Math.abs(h.angle) < REST_ANGLE && Math.abs(h.speed) < REST_SPEED) {
          h.angle = 0;
          h.speed = 0;
        } else moving = true;
        write(h);
      }
      if (moving) frame = requestAnimationFrame(tick);
      else last = 0;
    };
    const push = (h: Hung, by: number) => {
      h.speed = Math.max(-260, Math.min(260, h.speed + by));
      if (h.angle === 0) h.angle = Math.sign(by) * REST_ANGLE * 2;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const sheetOf = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return null;
      const el = target.closest<HTMLElement>(".eb-hung-sheet");
      return sheets.find((h) => h.el === el) ?? null;
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const h = sheetOf(e.target);
      if (!h) return;
      // The hand's breath: faster passes push harder; down lifts the foot
      // away, up draws it back.
      const by = e.movementY * 5 + Math.abs(e.movementX) * 1.6;
      if (Math.abs(by) > 1) push(h, by);
    };
    const tap = (e: PointerEvent) => {
      const h = sheetOf(e.target);
      if (h) push(h, 150);
    };
    line.addEventListener("pointermove", move, { passive: true });
    line.addEventListener("pointerdown", tap, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      line.removeEventListener("pointermove", move);
      line.removeEventListener("pointerdown", tap);
      for (const h of sheets) h.el.style.removeProperty("--sway");
    };
  }, [motion]);

  return <span ref={here} hidden />;
}
