"use client";

import * as React from "react";
import {
  enlargement,
  enlargerText,
  heightAt,
  setEnlargerHeight,
} from "@/flavors/darkroom/lib/scene/enlarger";

/** Pixels a press must travel before it counts as a drag rather than a tap. */
const THRESHOLD = 4;

/**
 * Wires the server-rendered enlarger: the range input is the value, and the
 * column drives it. A mouse, a pen or a finger drags the head up and down
 * the column (the column alone takes the touch, `touch-action: none`, so a
 * vertical swipe there raises the head while the page still scrolls
 * everywhere else); a tap puts the head where you tapped. Every change goes
 * through the input, so it stays the one source of truth.
 */
export function EnlargerDrive() {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const root = ref.current?.closest<HTMLElement>("[data-enlarger]");
    const input = root?.querySelector<HTMLInputElement>(".enlarger-input");
    const column = root?.querySelector<HTMLElement>("[data-enlarger-column]");
    const head = column?.querySelector<HTMLElement>(".enlarger-head");
    const output = root?.querySelector<HTMLOutputElement>("output");
    if (!root || !input || !column || !head || !output) return;

    const apply = () => {
      const value = Number(input.value);
      const scale = enlargement(value / 100);
      input.setAttribute("aria-valuetext", enlargerText(value));
      output.textContent = `×${scale.toFixed(1)}`;
      root.style.setProperty("--enlarge", scale.toFixed(3));
      column.style.setProperty("--head", String(value / 100));
      setEnlargerHeight(value / 100);
    };
    const setValue = (value: number) => {
      if (String(value) === input.value) return;
      input.value = String(value);
      apply();
    };

    let pointer: number | null = null;
    let startY = 0;
    let moved = false;
    const travel = () => column.clientHeight - head.offsetHeight;
    const valueAt = (y: number) => {
      const box = column.getBoundingClientRect();
      // The middle of the head follows the pointer.
      return heightAt(y - head.offsetHeight / 2, box.top, travel());
    };

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      pointer = event.pointerId;
      startY = event.clientY;
      moved = false;
      event.preventDefault();
      try {
        column.setPointerCapture(event.pointerId);
      } catch {
        // A pointer the browser no longer tracks; moves still arrive here.
      }
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      if (!moved && Math.abs(event.clientY - startY) < THRESHOLD) return;
      if (!moved) {
        moved = true;
        column.dataset.dragging = "";
      }
      setValue(valueAt(event.clientY));
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      pointer = null;
      delete column.dataset.dragging;
      if (column.hasPointerCapture(event.pointerId))
        column.releasePointerCapture(event.pointerId);
      // A tap puts the head where it landed.
      if (!moved && event.type === "pointerup")
        setValue(valueAt(event.clientY));
      input.focus({ preventScroll: true });
    };

    // The arrows move the head 5 steps, Page Up and Down 25; a drag keeps 1.
    const keys: Record<string, number> = {
      ArrowUp: 5,
      ArrowRight: 5,
      ArrowDown: -5,
      ArrowLeft: -5,
      PageUp: 25,
      PageDown: -25,
    };
    const onKey = (event: KeyboardEvent) => {
      const by = keys[event.key];
      if (by === undefined || event.metaKey || event.ctrlKey || event.altKey)
        return;
      event.preventDefault();
      setValue(Math.min(100, Math.max(0, Number(input.value) + by)));
    };

    column.style.touchAction = "none";
    input.addEventListener("keydown", onKey);
    input.addEventListener("input", apply);
    column.addEventListener("pointerdown", onDown);
    column.addEventListener("pointermove", onMove);
    column.addEventListener("pointerup", onUp);
    column.addEventListener("pointercancel", onUp);
    // A value the keyboard set before the drive arrived still applies.
    apply();
    return () => {
      column.style.touchAction = "";
      input.removeEventListener("input", apply);
      input.removeEventListener("keydown", onKey);
      column.removeEventListener("pointerdown", onDown);
      column.removeEventListener("pointermove", onMove);
      column.removeEventListener("pointerup", onUp);
      column.removeEventListener("pointercancel", onUp);
      setEnlargerHeight(0);
    };
  }, []);
  return <span ref={ref} hidden />;
}
