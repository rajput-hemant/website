"use client";

import * as React from "react";

type Bender = typeof import("./plate-bend-math");

/** The same test as the scene clock's `motionOn`, without loading the clock. */
const motionOn = () => document.documentElement.dataset.motion === "on";

/**
 * The still answers the pointer too. While the live chamber is not on the
 * plate (before it starts, after a step down to the poster), moving across
 * the drawing bends the field under the pointer the way the live scene
 * does: the same energy, the same field maths and the same stepping
 * (`stepPaths`), written into the drawing's own paths. It runs a frame
 * only while the bend lasts and puts the drawing back exactly as it was
 * once the field relaxes, so a still plate costs nothing at rest. With
 * motion off it does nothing, as the live scene does.
 */
export function PlateBend() {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const slot = ref.current?.closest<HTMLElement>("[data-scene-slot]");
    if (!slot) return;
    let math: Bender | null = null;
    let loading = false;
    let raf = 0;
    let last = 0;
    let state: ReturnType<Bender["createStillBend"]> | null = null;
    const pointer = {
      u: 0.5,
      v: 0.5,
      inside: false,
      travel: 0,
      pressed: false,
    };

    // The live flag sits on the scene's own root inside the slot, as the
    // reconstruction's reader reads it.
    const live = () => slot.querySelector("[data-scene-live]") !== null;
    const drawing = () => {
      for (const svg of slot.querySelectorAll<SVGSVGElement>(
        "[data-scene-poster] [data-plate-drawing]"
      )) {
        if (svg.getBoundingClientRect().width > 0) return svg;
      }
      return null;
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
      last = now;
      if (!state) return;
      if (live()) {
        // The scene took the plate mid-bend: the drawing under it goes back
        // to rest and stops being written.
        state.restore();
        last = 0;
        return;
      }
      const going = state.frame(pointer, dt);
      pointer.travel = 0;
      if (going) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => {
      if (raf || !math) return;
      const svg = drawing();
      if (!svg) return;
      if (!state || state.svg !== svg) {
        state?.restore();
        state = math.createStillBend(svg, slot.dataset.sceneBoard ?? null);
      }
      if (state) raf = requestAnimationFrame(tick);
    };

    const place = (e: PointerEvent) => {
      const r = slot.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const u = (e.clientX - r.left) / r.width;
      const v = (e.clientY - r.top) / r.height;
      if (pointer.inside) {
        pointer.travel += Math.hypot(
          u - pointer.u,
          (v - pointer.v) / (r.width / r.height)
        );
      }
      pointer.u = u;
      pointer.v = v;
      pointer.inside = true;
    };
    let touchDown = false;
    const move = (e: PointerEvent) => {
      if (live() || !motionOn()) return;
      if (e.pointerType === "touch" && !touchDown) return;
      if (pointer.pressed && e.buttons === 0) pointer.pressed = false;
      place(e);
      if (!math && !loading) {
        loading = true;
        void import("./plate-bend-math").then((m) => {
          math = m;
          wake();
        });
        return;
      }
      wake();
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (e.pointerType === "touch") {
        touchDown = true;
        pointer.inside = false;
      } else pointer.pressed = true;
    };
    const up = (e: PointerEvent) => {
      pointer.pressed = false;
      if (e.pointerType === "touch") {
        touchDown = false;
        pointer.inside = false;
      }
    };
    const leave = () => {
      pointer.inside = false;
      pointer.pressed = false;
      touchDown = false;
    };
    // The still is never dragged out as an image (CSS keeps text unselected).
    const noDrag = (e: DragEvent) => e.preventDefault();
    slot.addEventListener("dragstart", noDrag);
    slot.addEventListener("pointermove", move, { passive: true });
    slot.addEventListener("pointerdown", down, { passive: true });
    slot.addEventListener("pointerleave", leave, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", up, { passive: true });
    return () => {
      slot.removeEventListener("dragstart", noDrag);
      slot.removeEventListener("pointermove", move);
      slot.removeEventListener("pointerdown", down);
      slot.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (raf) cancelAnimationFrame(raf);
      state?.restore();
    };
  }, []);
  return <span ref={ref} hidden />;
}
