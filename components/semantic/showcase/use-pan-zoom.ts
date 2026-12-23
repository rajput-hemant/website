"use client";

import * as React from "react";

export type PanZoom = { x: number; y: number; scale: number };

export type PanZoomBounds = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

export type PanZoomOptions = {
  initial?: PanZoom | undefined;
  minScale?: number | undefined;
  maxScale?: number | undefined;
  /** Translate limits in CSS px, or a function of the scale (for content that grows as it zooms). */
  bounds?: PanZoomBounds | ((scale: number) => PanZoomBounds) | undefined;
  /** Arrow key pan step in px. 48 by default. */
  keyStep?: number | undefined;
  /** Scale factor per `+`/`-` press. 1.25 by default. */
  keyZoom?: number | undefined;
  /**
   * Touch: `scroll` (default) keeps one-finger vertical swipes as page scroll
   * (`touch-action: pan-y`), so a finger pans sideways and two fingers pinch.
   * `capture` (`touch-action: none`) for a full-screen canvas that owns
   * every gesture.
   */
  touch?: "scroll" | "capture" | undefined;
  /**
   * Wheel: `modifier` (default) zooms only with Ctrl or Cmd (and trackpad
   * pinch, which arrives as Ctrl+wheel), so the page keeps scrolling;
   * `pan` also pans on a plain wheel, for a viewport that is the page.
   */
  wheel?: "modifier" | "pan" | undefined;
  /** Called after every change, with a live object (copy it to keep it). */
  onChange?: ((transform: Readonly<PanZoom>) => void) | undefined;
};

const IDENTITY: PanZoom = { x: 0, y: 0, scale: 1 };

/**
 * Pan and zoom for a canvas of real DOM: drag (mouse, pen, finger), wheel,
 * pinch, arrow keys, `+` `-` and `0` (reset). Attach `viewportRef` to the
 * focusable frame (spread `viewportProps` on it) and `contentRef` to the
 * layer that moves: its `transform` is written directly, never through React
 * state, so a drag re-renders nothing and allocates no objects per move.
 * Read the live transform with `get()`, or subscribe with `onChange`.
 */
export function usePanZoom({
  initial = IDENTITY,
  minScale = 0.5,
  maxScale = 4,
  bounds,
  keyStep = 48,
  keyZoom = 1.25,
  touch = "scroll",
  wheel = "modifier",
  onChange,
}: PanZoomOptions = {}) {
  const viewportEl = React.useRef<HTMLElement | null>(null);
  const contentEl = React.useRef<HTMLElement | null>(null);
  // Bumped when either element attaches or detaches, so the effects rebind.
  const [attached, setAttached] = React.useState(0);
  const viewportRef = React.useCallback((el: HTMLElement | null) => {
    viewportEl.current = el;
    setAttached((n) => n + 1);
  }, []);
  const contentRef = React.useCallback((el: HTMLElement | null) => {
    contentEl.current = el;
    setAttached((n) => n + 1);
  }, []);
  const state = React.useRef<PanZoom>({ ...initial });

  const writeNow = () => {
    const t = state.current;
    t.scale = Math.min(maxScale, Math.max(minScale, t.scale));
    if (bounds) {
      const box = typeof bounds === "function" ? bounds(t.scale) : bounds;
      t.x = Math.min(box.maxX, Math.max(box.minX, t.x));
      t.y = Math.min(box.maxY, Math.max(box.minY, t.y));
    }
    const content = contentEl.current;
    if (content) {
      content.style.transform = `translate3d(${t.x}px, ${t.y}px, 0) scale(${t.scale})`;
      content.style.transformOrigin = "0 0";
    }
    onChange?.(t);
  };

  /** Scales by `factor` keeping the viewport point (`cx`, `cy`) still. */
  const zoomAtNow = (factor: number, cx: number, cy: number) => {
    const t = state.current;
    const next = Math.min(maxScale, Math.max(minScale, t.scale * factor));
    const ratio = next / t.scale;
    t.x = cx - (cx - t.x) * ratio;
    t.y = cy - (cy - t.y) * ratio;
    t.scale = next;
    writeNow();
  };

  const write = React.useEffectEvent(writeNow);
  const zoomAt = React.useEffectEvent(zoomAtNow);

  React.useEffect(() => {
    write();
  }, [attached]);

  React.useEffect(() => {
    const viewport = viewportEl.current;
    if (!viewport) return;
    viewport.style.touchAction = touch === "capture" ? "none" : "pan-y";
    // A press here pans, never a text selection or a native drag and drop:
    // either would take the pointer's later events.
    viewport.style.userSelect = "none";
    viewport.style.webkitUserSelect = "none";

    // Up to two pointers, in flat slots: no per-move allocation.
    let idA = -1;
    let idB = -1;
    let ax = 0;
    let ay = 0;
    let bx = 0;
    let by = 0;
    let lastDistance = 0;
    let left = 0;
    let top = 0;
    let moved = false;
    // Armed by a mouse or pen drag only: a click follows their release on
    // the viewport, never a finger's, so a touch drag must not arm it.
    let swallow = false;

    // Every press starts clean, even one a child stops before it bubbles here
    // (a link or button inside the content), so a flag left by an earlier
    // gesture can never take that press's click.
    const fresh = () => {
      if (idA !== -1) return;
      moved = false;
      swallow = false;
    };

    const listen = (on: boolean) => {
      if (on) {
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", up);
      } else {
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
      }
    };

    const down = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (idA === -1) {
        idA = event.pointerId;
        ax = event.clientX;
        ay = event.clientY;
        moved = false;
        // The release can land anywhere, captured or not: listen on the
        // window until the gesture ends.
        listen(true);
      } else if (idB === -1) {
        idB = event.pointerId;
        bx = event.clientX;
        by = event.clientY;
        lastDistance = Math.hypot(bx - ax, by - ay);
        const rect = viewport.getBoundingClientRect();
        left = rect.left;
        top = rect.top;
      } else {
        return;
      }
      try {
        viewport.setPointerCapture(event.pointerId);
      } catch {
        // Already released; nothing to capture.
      }
    };

    const move = (event: PointerEvent) => {
      if (event.pointerId !== idA && event.pointerId !== idB) return;
      // No button held on a pointer still marked down: its release was lost
      // (outside the window, or swallowed), so the gesture is over.
      if (event.buttons === 0) {
        up(event);
        return;
      }
      const t = state.current;
      if (event.pointerId === idA && idB === -1) {
        const dx = event.clientX - ax;
        const dy = event.clientY - ay;
        if (!moved && Math.hypot(dx, dy) < 3) return;
        moved = true;
        t.x += dx;
        t.y += dy;
        ax = event.clientX;
        ay = event.clientY;
        write();
        return;
      }
      if (event.pointerId === idA) {
        ax = event.clientX;
        ay = event.clientY;
      } else {
        bx = event.clientX;
        by = event.clientY;
      }
      const distance = Math.hypot(bx - ax, by - ay);
      if (lastDistance > 0 && distance > 0) {
        zoomAt(
          distance / lastDistance,
          (ax + bx) / 2 - left,
          (ay + by) / 2 - top
        );
      }
      lastDistance = distance;
      moved = true;
    };

    function up(event: PointerEvent) {
      if (event.pointerId === idB) {
        idB = -1;
      } else if (event.pointerId === idA) {
        idA = idB;
        ax = bx;
        ay = by;
        idB = -1;
      } else {
        return;
      }
      if (idA !== -1) return;
      listen(false);
      // Only a mouse or pen release is followed by a click to swallow.
      swallow =
        moved && event.type === "pointerup" && event.pointerType !== "touch";
      moved = false;
    }

    const click = (event: MouseEvent) => {
      if (!swallow) return;
      swallow = false;
      event.preventDefault();
      event.stopPropagation();
    };

    const noNativeDrag = (event: DragEvent) => event.preventDefault();

    const onWheel = (event: WheelEvent) => {
      const zooming = event.ctrlKey || event.metaKey;
      if (!zooming && wheel !== "pan") return;
      event.preventDefault();
      if (zooming) {
        const rect = viewport.getBoundingClientRect();
        zoomAt(
          Math.exp(-event.deltaY * 0.0025),
          event.clientX - rect.left,
          event.clientY - rect.top
        );
      } else {
        const t = state.current;
        t.x -= event.deltaX;
        t.y -= event.deltaY;
        write();
      }
    };

    viewport.addEventListener("pointerdown", fresh, true);
    viewport.addEventListener("pointerdown", down);
    viewport.addEventListener("pointermove", move);
    viewport.addEventListener("click", click, true);
    viewport.addEventListener("dragstart", noNativeDrag);
    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      viewport.removeEventListener("pointerdown", fresh, true);
      viewport.removeEventListener("pointerdown", down);
      viewport.removeEventListener("pointermove", move);
      listen(false);
      viewport.removeEventListener("click", click, true);
      viewport.removeEventListener("dragstart", noNativeDrag);
      viewport.removeEventListener("wheel", onWheel);
      viewport.style.touchAction = "";
      viewport.style.userSelect = "";
      viewport.style.webkitUserSelect = "";
    };
  }, [attached, touch, wheel]);

  const set = (next: Partial<PanZoom>) => {
    Object.assign(state.current, next);
    writeNow();
  };
  const reset = () => set(initial);
  const zoomBy = (factor: number) => {
    const rect = viewportEl.current?.getBoundingClientRect();
    zoomAtNow(factor, (rect?.width ?? 0) / 2, (rect?.height ?? 0) / 2);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.target !== event.currentTarget) return;
    const t = state.current;
    switch (event.key) {
      case "ArrowLeft":
        set({ x: t.x + keyStep });
        break;
      case "ArrowRight":
        set({ x: t.x - keyStep });
        break;
      case "ArrowUp":
        set({ y: t.y + keyStep });
        break;
      case "ArrowDown":
        set({ y: t.y - keyStep });
        break;
      case "+":
      case "=":
        zoomBy(keyZoom);
        break;
      case "-":
      case "_":
        zoomBy(1 / keyZoom);
        break;
      case "0":
      case "Home":
        reset();
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  return {
    viewportRef,
    contentRef,
    /** The live transform. */
    get: () => state.current,
    set,
    reset,
    zoomBy,
    viewportProps: {
      tabIndex: 0,
      onKeyDown,
      "aria-keyshortcuts": "ArrowUp ArrowDown ArrowLeft ArrowRight + - 0",
    },
  };
}
