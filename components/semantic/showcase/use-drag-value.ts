"use client";

import * as React from "react";

export type DragAxis = "x" | "y" | "angle";

export type DragValueOptions = {
  min: number;
  max: number;
  step?: number | undefined;
  defaultValue?: number | undefined;
  /** Controlled value; pair with `onChange`. */
  value?: number | undefined;
  onChange?: ((value: number) => void) | undefined;
  /**
   * What a mouse or pen drag reads: `x` (right raises), `y` (up raises) or
   * `angle` (clockwise around the surface's centre raises, for a dial or
   * crown). A finger always reads `x`, so a vertical swipe stays a page
   * scroll (the surface gets `touch-action: pan-y`).
   */
  axis?: DragAxis | undefined;
  /** Pixels of drag (x, y and touch) for the whole range. 200 by default. */
  span?: number | undefined;
  /** Degrees of turn (`angle`) for the whole range. 270 by default. */
  angleSpan?: number | undefined;
  /** Movement in px before a press becomes a drag, so a tap never drags. 4 for a mouse, 10 for a finger. */
  threshold?: number | undefined;
};

const snap = (value: number, min: number, max: number, step: number) => {
  const stepped =
    step > 0 ? min + Math.round((value - min) / step) * step : value;
  const clamped = Math.min(max, Math.max(min, stepped));
  // Drops float noise such as 0.30000000000000004 without a string round trip.
  return Math.round(clamped * 1e9) / 1e9;
};

/**
 * A value behind any dial, crown, fader, jog wheel or plane, owned by a
 * native `<input type="range">` (keyboard, screen readers, form semantics)
 * that the visual surface drives by pointer drag. Spread `inputProps` on the
 * range input (it may be visually hidden, never `display: none`) and attach
 * `surfaceRef` to the visual. The surface should be `aria-hidden`: the input
 * is the control.
 *
 * A press becomes a drag only past `threshold`, so a tap stays a click; the
 * click right after a real mouse or pen drag is swallowed (a finger drag is
 * never followed by one). Move handlers allocate nothing.
 */
export function useDragValue({
  min,
  max,
  step = 1,
  defaultValue,
  value: controlled,
  onChange,
  axis = "x",
  span = 200,
  angleSpan = 270,
  threshold,
}: DragValueOptions) {
  const [uncontrolled, setUncontrolled] = React.useState(
    () => defaultValue ?? min
  );
  const value = controlled ?? uncontrolled;
  const [dragging, setDragging] = React.useState(false);
  const surfaceEl = React.useRef<HTMLElement | null>(null);
  const [attached, setAttached] = React.useState(0);
  const surfaceRef = React.useCallback((el: HTMLElement | null) => {
    surfaceEl.current = el;
    setAttached((n) => n + 1);
  }, []);

  const setValue = (raw: number) => {
    const next = snap(raw, min, max, step);
    if (next === value) return;
    if (controlled === undefined) setUncontrolled(next);
    onChange?.(next);
  };
  const commit = React.useEffectEvent(setValue);
  const read = React.useEffectEvent(() => ({
    value,
    axis,
    perPx: (max - min) / span,
    perDeg: (max - min) / angleSpan,
    threshold,
  }));

  React.useEffect(() => {
    const surface = surfaceEl.current;
    if (!surface) return;
    surface.style.touchAction = "pan-y";
    // A press here is a drag of the value, never a text selection or a
    // native drag and drop: either would take the pointer's later events.
    surface.style.userSelect = "none";
    surface.style.webkitUserSelect = "none";

    let pointerId = -1;
    let touch = false;
    let active = false;
    let startX = 0;
    let startY = 0;
    let startValue = 0;
    let lastAngle = 0;
    let turned = 0;
    let centreX = 0;
    let centreY = 0;
    let swallowClick = false;
    let mode: DragAxis = "x";
    let perPx = 0;
    let perDeg = 0;
    let limit = 4;

    const angleAt = (x: number, y: number) =>
      (Math.atan2(y - centreY, x - centreX) * 180) / Math.PI;

    const down = (event: PointerEvent) => {
      // A new press starts fresh: a swallow left armed by a drag whose click
      // never came (released off the surface) must not eat this one.
      swallowClick = false;
      if (pointerId !== -1 || event.button !== 0) return;
      const state = read();
      pointerId = event.pointerId;
      touch = event.pointerType === "touch";
      mode = touch ? "x" : state.axis;
      perPx = state.perPx;
      perDeg = state.perDeg;
      limit = state.threshold ?? (touch ? 10 : 4);
      startX = event.clientX;
      startY = event.clientY;
      startValue = state.value;
      active = false;
      if (mode === "angle") {
        const rect = surface.getBoundingClientRect();
        centreX = rect.left + rect.width / 2;
        centreY = rect.top + rect.height / 2;
        lastAngle = angleAt(startX, startY);
        turned = 0;
      }
      // The release can land anywhere: a press that leaves the surface before
      // its first move is never captured, so its pointerup would miss the
      // surface and leave the gesture open. Listen on the window until it ends.
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    };

    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (!active) {
        if (Math.hypot(dx, dy) < limit) return;
        // A finger moving mostly up or down is a scroll the browser already owns.
        if (touch && Math.abs(dy) > Math.abs(dx)) {
          end();
          return;
        }
        active = true;
        setDragging(true);
        try {
          surface.setPointerCapture(pointerId);
        } catch {
          // The pointer is already gone; the drag simply ends on its own.
        }
      }
      if (mode === "angle") {
        const angle = angleAt(event.clientX, event.clientY);
        let delta = angle - lastAngle;
        if (delta > 180) delta -= 360;
        else if (delta < -180) delta += 360;
        turned += delta;
        lastAngle = angle;
        commit(startValue + turned * perDeg);
      } else {
        commit(startValue + (mode === "x" ? dx : -dy) * perPx);
      }
    };

    const end = () => {
      pointerId = -1;
      active = false;
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };

    function up(event: PointerEvent) {
      if (event.pointerId !== pointerId) return;
      if (active) {
        // A mouse or pen drag ends in a click to swallow; a finger drag never
        // does, so arming it then would eat the next real tap.
        swallowClick = event.type === "pointerup" && !touch;
        setDragging(false);
      }
      end();
    }

    const noNativeDrag = (event: DragEvent) => event.preventDefault();

    const click = (event: MouseEvent) => {
      if (!swallowClick) return;
      swallowClick = false;
      event.preventDefault();
      event.stopPropagation();
    };

    surface.addEventListener("pointerdown", down);
    surface.addEventListener("pointermove", move);
    surface.addEventListener("click", click, true);
    surface.addEventListener("dragstart", noNativeDrag);
    return () => {
      surface.removeEventListener("pointerdown", down);
      surface.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      surface.removeEventListener("click", click, true);
      surface.removeEventListener("dragstart", noNativeDrag);
      surface.style.touchAction = "";
      surface.style.userSelect = "";
      surface.style.webkitUserSelect = "";
    };
  }, [attached]);

  const fraction = max > min ? (value - min) / (max - min) : 0;

  return {
    value,
    /** 0 to 1 across the range, for a needle, fill or rotation. */
    fraction,
    dragging,
    setValue,
    surfaceRef,
    inputProps: {
      type: "range",
      min,
      max,
      step,
      value,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
        setValue(Number(event.currentTarget.value)),
    },
  };
}
