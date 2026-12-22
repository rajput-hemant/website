"use client";

import * as React from "react";
import { cn } from "@/flavors/drawing-set/lib/utils";

import { usePanZoom } from "@/components/semantic/showcase/use-pan-zoom";

/** Translate limits that keep a zoomed drawing covering its viewport. */
export function coverBounds(width: number, height: number, scale: number) {
  return {
    minX: Math.min(0, width * (1 - scale)),
    maxX: 0,
    minY: Math.min(0, height * (1 - scale)),
    maxY: 0,
  };
}

/**
 * Paper space you can work in: the viewport pans (drag, arrow keys) and
 * zooms (pinch, Ctrl or Cmd with the wheel, `+` `-`, the buttons) on the
 * drawing it frames, never past its edges, and `0` or the reset button puts
 * it back. A plain wheel and a vertical swipe still scroll the page. The
 * transform is written straight to the drawing, so nothing re-renders.
 */
export function PanZoomView({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  const frame = React.useRef<HTMLDivElement | null>(null);
  const readout = React.useRef<HTMLSpanElement>(null);
  const { viewportRef, contentRef, viewportProps, zoomBy, reset } = usePanZoom({
    minScale: 1,
    maxScale: 4,
    bounds: (scale) =>
      coverBounds(
        frame.current?.clientWidth ?? 0,
        frame.current?.clientHeight ?? 0,
        scale
      ),
    onChange: (t) => {
      if (readout.current)
        readout.current.textContent = `${t.scale.toFixed(1)}×`;
    },
  });
  const setFrame = React.useCallback(
    (el: HTMLDivElement | null) => {
      frame.current = el;
      viewportRef(el);
    },
    [viewportRef]
  );
  const button =
    "grid size-11 place-items-center border-l border-line-strong text-ink-soft first:border-l-0 fine:size-8 fine:hover:text-accent";

  return (
    <div className={cn("relative size-full", className)}>
      <div
        ref={setFrame}
        {...viewportProps}
        role="group"
        aria-label={`${label}: drag to pan, Ctrl and scroll or + and - to zoom, 0 to reset`}
        data-cursor="Pan"
        className="size-full cursor-grab overflow-hidden outline-offset-[-2px] focus-visible:outline-2 focus-visible:outline-accent active:cursor-grabbing"
      >
        <div ref={contentRef} className="size-full">
          {children}
        </div>
      </div>
      <div className="absolute right-0 bottom-0 z-1 flex items-center border-t border-l border-line-strong bg-sheet-deep font-mono text-[0.6875rem]">
        <span
          ref={readout}
          aria-hidden
          className="px-2 text-ink-faint tabular-nums"
        >
          1.0×
        </span>
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => zoomBy(0.8)}
          className={cn(button, "border-l")}
        >
          −
        </button>
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => zoomBy(1.25)}
          className={button}
        >
          +
        </button>
        <button
          type="button"
          aria-label="Reset view"
          onClick={() => reset()}
          className={button}
        >
          ⟲
        </button>
      </div>
    </div>
  );
}
