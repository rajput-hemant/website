"use client";

import * as React from "react";
import {
  clampHold,
  liftClear,
  onGlass,
  setHold,
} from "@/flavors/lens/lib/scene/hold";
import { GLASS_SHARE } from "@/flavors/lens/lib/scene/pose";

/**
 * The glass can be picked up. Press on it and drag (a mouse at once, a
 * finger once it moves sideways, so an upright swipe still scrolls) and it
 * slides over the plate, bending the graticule, the spectrum and the
 * title as it passes; let go and it settles back. From the keyboard the
 * grip takes focus: arrow keys slide the glass (Shift for longer steps),
 * Enter, Escape or leaving sets it home.
 *
 * Writes the offset to `hold` for the live glass and to `--dx` and `--dy`
 * on the bench for the drawn one, and nothing else: no frames run while
 * the glass rests.
 */
export function GlassGrip() {
  const grip = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    const button = grip.current;
    const found = button?.closest<HTMLElement>(".bench");
    if (!button || !found) return;
    const bench: HTMLElement = found;
    let x = 0;
    let y = 0;
    let carried = false;
    // A warp served without its profile (the 404's) is drawn now.
    if (bench.querySelector("[data-profile]:not([href])")) {
      void import("./carried-warp").then((warps) =>
        warps.addDeferredProfiles(bench)
      );
    }

    /** The bench, the glass's home (from the bench's centre) and its size, now. */
    const measure = () => {
      const r = bench.getBoundingClientRect();
      const plate = bench.querySelector<HTMLElement>("[data-lens-plate]");
      const field = plate?.querySelector<HTMLElement>(".plate-matter");
      const f = field?.getBoundingClientRect();
      const stretch = Number(plate?.dataset.plateStretch) || 1;
      const side = GLASS_SHARE * Math.min(r.width, r.height);
      return {
        rect: r,
        home: f
          ? {
              x: f.left + f.width / 2 - (r.left + r.width / 2),
              y: f.top + f.height / 2 - (r.top + r.height / 2),
            }
          : { x: 0, y: 0 },
        glass: { width: side * stretch, height: side },
      };
    };

    const write = (nx: number, ny: number, held: boolean) => {
      x = nx;
      y = ny;
      setHold(x, y, held);
      bench.style.setProperty("--dx", `${x.toFixed(1)}px`);
      bench.style.setProperty("--dy", `${y.toFixed(1)}px`);
      if (held) bench.dataset.held = "";
      else delete bench.dataset.held;
      // Off its home, the drawn glass eases over its wider rim (styles.css),
      // a filter built the first time it is wanted.
      carried = held && (x !== 0 || y !== 0);
      if (!carried) delete bench.dataset.carried;
      else {
        void import("./carried-warp").then((warps) => {
          if (!carried) return;
          warps.addDeferredProfiles(bench);
          warps.addCarriedWarps(bench);
          bench.dataset.carried = "";
        });
      }
    };

    const moveTo = (nx: number, ny: number, held: boolean) => {
      const m = measure();
      const c = clampHold(
        nx,
        ny,
        { width: m.rect.width, height: m.rect.height },
        m.glass,
        m.home
      );
      // Never under what the page sets over the bench (the home's tray).
      const keepOut = [
        ...(bench.parentElement?.closest("section") ?? bench).querySelectorAll(
          "[data-glass-keepout]"
        ),
      ].map((el) => el.getBoundingClientRect());
      const cx = m.rect.left + m.rect.width / 2 + m.home.x + c.x;
      const cy = m.rect.top + m.rect.height / 2 + m.home.y + c.y;
      write(c.x, c.y + (liftClear(cx, cy, m.glass, keepOut) - cy), held);
    };

    /** Whether a point on the page lies on the glass where it is now. */
    const hit = (clientX: number, clientY: number) => {
      const m = measure();
      const cx = m.rect.left + m.rect.width / 2 + m.home.x + x;
      const cy = m.rect.top + m.rect.height / 2 + m.home.y + y;
      return onGlass(clientX - cx, clientY - cy, m.glass.width, m.glass.height);
    };

    let id = -1;
    let startX = 0;
    let startY = 0;
    let fromX = 0;
    let fromY = 0;
    let dragging = false;

    function release() {
      id = -1;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    }

    function up(event: PointerEvent) {
      if (event.pointerId !== id) return;
      release();
      if (!dragging) return;
      dragging = false;
      write(0, 0, false);
    }

    function move(event: PointerEvent) {
      if (event.pointerId !== id) return;
      // No button held: the release was lost (off the window, say).
      if (event.pointerType !== "touch" && event.buttons === 0) {
        up(event);
        return;
      }
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (!dragging) {
        // A finger picks the glass up only by moving sideways; an upright
        // swipe is the page's, and scrolls.
        const limit = 10;
        if (Math.abs(dx) < limit) {
          if (Math.abs(dy) > limit) release();
          return;
        }
        dragging = true;
        try {
          bench.setPointerCapture(id);
        } catch {
          // The pointer is gone; the gesture ends on its own.
        }
      }
      moveTo(fromX + dx, fromY + dy, true);
    }

    const down = (event: PointerEvent) => {
      if (id !== -1 || event.button !== 0 || !event.isPrimary) return;
      if (
        event.target instanceof Element &&
        event.target.closest("a, button, input, select, textarea, label")
      ) {
        return;
      }
      if (!hit(event.clientX, event.clientY)) return;
      id = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      fromX = x;
      fromY = y;
      dragging = false;
      if (event.pointerType !== "touch") {
        // A mouse or pen holds the glass at once, and selects nothing.
        event.preventDefault();
        dragging = true;
        write(x, y, true);
      }
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    };

    // The grab cursor shows only over the glass itself.
    const hover = (event: PointerEvent) => {
      if (event.pointerType === "touch" || id !== -1) return;
      const over = hit(event.clientX, event.clientY);
      if (over === "overGlass" in bench.dataset) return;
      if (over) bench.dataset.overGlass = "";
      else delete bench.dataset.overGlass;
    };
    const leave = () => delete bench.dataset.overGlass;
    const noNativeDrag = (event: DragEvent) => event.preventDefault();

    const key = (event: KeyboardEvent) => {
      const m = measure();
      const step =
        Math.min(m.rect.width, m.rect.height) * (event.shiftKey ? 0.12 : 0.04);
      const moves: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      };
      const by = moves[event.key];
      if (by) {
        event.preventDefault();
        moveTo(x + by[0], y + by[1], true);
        return;
      }
      if (event.key === "Escape" || event.key === "Home") {
        if (x === 0 && y === 0) return;
        event.preventDefault();
        // Set down: the bench is no longer held (no grabbing cursor, text
        // selectable) until an arrow picks the glass up again.
        write(0, 0, false);
      }
    };
    // The focus ring is drawn round the glass as it is cut now.
    const focus = () => {
      const plate = bench.querySelector<HTMLElement>("[data-lens-plate]");
      button.style.setProperty(
        "--grip-stretch",
        String(Number(plate?.dataset.plateStretch) || 1)
      );
    };
    const home = () => write(0, 0, false);
    const blur = () => write(0, 0, false);

    bench.addEventListener("pointerdown", down);
    bench.addEventListener("pointermove", hover);
    bench.addEventListener("pointerleave", leave);
    bench.addEventListener("dragstart", noNativeDrag);
    button.addEventListener("focus", focus);
    button.addEventListener("keydown", key);
    button.addEventListener("click", home);
    button.addEventListener("blur", blur);
    return () => {
      release();
      bench.removeEventListener("pointerdown", down);
      bench.removeEventListener("pointermove", hover);
      bench.removeEventListener("pointerleave", leave);
      bench.removeEventListener("dragstart", noNativeDrag);
      button.removeEventListener("focus", focus);
      button.removeEventListener("keydown", key);
      button.removeEventListener("click", home);
      button.removeEventListener("blur", blur);
      write(0, 0, false);
    };
  }, []);

  return (
    <button
      ref={grip}
      type="button"
      className="glass-grip"
      aria-label="The glass: arrow keys slide it over the plate, Enter or Escape sets it back"
    />
  );
}
