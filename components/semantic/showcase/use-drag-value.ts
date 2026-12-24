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
 * click right after a mouse or pen drag is swallowed (a finger never clicks
 * after a drag, so nothing is swallowed on touch). The press is heard on the
 * window until it ends: on a release or cancel anywhere, or on a move with
 * no button held (a release lost off the page). While it lasts the page
 * selects no text, and a native dragstart on the surface is cancelled.
 * Move handlers allocate nothing.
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
    const attachedSurface = surfaceEl.current;
    if (!attachedSurface) return;
    // Kept as a non-null binding for the hoisted move handler below.
    const surface: HTMLElement = attachedSurface;
    const root = document.documentElement;
    surface.style.touchAction = "pan-y";
    // A press here drags the value, never a text selection.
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
    let rootSelect = "";
    let rootWebkitSelect = "";

    const angleAt = (x: number, y: number) =>
      (Math.atan2(y - centreY, x - centreX) * 180) / Math.PI;

    // The press is heard on the window from down to release, wherever the
    // pointer goes, so a release off the surface (or off the page) ends it.
    const listen = () => {
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    };
    const unlisten = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };

    const end = (released: boolean) => {
      if (pointerId === -1) return;
      unlisten();
      if (active) {
        // A mouse or pen click right after a drag would act on the surface; a
        // finger never clicks after a drag, so its next tap is left alone.
        swallowClick = released && !touch;
        setDragging(false);
      }
      root.style.userSelect = rootSelect;
      root.style.webkitUserSelect = rootWebkitSelect;
      pointerId = -1;
      active = false;
    };

    const down = (event: PointerEvent) => {
      // A new press starts fresh: no swallow left from an earlier drag.
      if (pointerId === -1) swallowClick = false;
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
      // No text selection anywhere on the page while a press lasts.
      rootSelect = root.style.userSelect;
      rootWebkitSelect = root.style.webkitUserSelect;
      root.style.userSelect = "none";
      root.style.webkitUserSelect = "none";
      if (mode === "angle") {
        const rect = surface.getBoundingClientRect();
        centreX = rect.left + rect.width / 2;
        centreY = rect.top + rect.height / 2;
        lastAngle = angleAt(startX, startY);
        turned = 0;
      }
      listen();
    };

    function move(event: PointerEvent) {
      if (event.pointerId !== pointerId) return;
      // No button held: the release was lost (off the page, a dialog, a
      // context menu), so the press is over.
      if (event.buttons === 0) {
        end(false);
        return;
      }
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (!active) {
        if (Math.hypot(dx, dy) < limit) return;
        // A finger moving mostly up or down is a scroll the browser already owns.
        if (touch && Math.abs(dy) > Math.abs(dx)) {
          end(false);
          return;
        }
        active = true;
        setDragging(true);
        try {
          surface.setPointerCapture(pointerId);
        } catch {
          // The pointer is already gone; the window listeners still end it.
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
    }

    function up(event: PointerEvent) {
      if (event.pointerId !== pointerId) return;
      end(event.type === "pointerup");
    }

    const click = (event: MouseEvent) => {
      if (!swallowClick) return;
      swallowClick = false;
      event.preventDefault();
      event.stopPropagation();
    };

    // A drag on the surface never becomes a native drag of a link or image in it.
    const dragStart = (event: DragEvent) => event.preventDefault();

    surface.addEventListener("pointerdown", down);
    surface.addEventListener("click", click, true);
    surface.addEventListener("dragstart", dragStart);
    return () => {
      end(false);
      surface.removeEventListener("pointerdown", down);
      surface.removeEventListener("click", click, true);
      surface.removeEventListener("dragstart", dragStart);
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
