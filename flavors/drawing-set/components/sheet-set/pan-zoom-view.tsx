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
export type DrawingModel = {
  /** The drawing's own width and height, in its units (SVG units, image px). */
  width: number;
  height: number;
  /** How it sits in the frame: `contain` inside a padding of `inset` (a fraction of the frame width, as CSS % padding) or `cover`. */
  fit: "contain" | "cover";
  inset?: number;
  /** What one unit is, for the rule's caption: "drawing units", "px". */
  unit: string;
};

/** CSS px per model unit at zoom 1, for a drawing laid in a frame of this size. */
export function pxPerUnit(model: DrawingModel, width: number, height: number) {
  if (model.width <= 0 || model.height <= 0) return 0;
  if (model.fit === "cover")
    return Math.max(width / model.width, height / model.height);
  // CSS percentage padding is a fraction of the width on both axes.
  const pad = 2 * (model.inset ?? 0) * width;
  return Math.max(
    0,
    Math.min((width - pad) / model.width, (height - pad) / model.height)
  );
}

/** Units per division of the scale rule: 1, 2, 5 or 10 times a power of ten, at least `minPx` apart. */
export function ruleStep(pxPerUnitNow: number, minPx = 9): number {
  if (!(pxPerUnitNow > 0)) return 10;
  const raw = minPx / pxPerUnitNow;
  const pow = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 5, 10]) if (m * pow >= raw) return m * pow;
  return 10 * pow;
}

const RULE_DIVISIONS = 20;

export function PanZoomView({
  label,
  model,
  className,
  children,
}: {
  label: string;
  /** The drawing's size, so the scale rule reads in its units. No rule without it. */
  model?: DrawingModel | undefined;
  className?: string;
  children: React.ReactNode;
}) {
  const frame = React.useRef<HTMLDivElement | null>(null);
  const readout = React.useRef<HTMLSpanElement>(null);
  const rule = React.useRef<HTMLDivElement>(null);
  const controls = React.useRef<HTMLDivElement>(null);
  const ruleCaption = React.useRef<HTMLSpanElement>(null);
  const zoom = React.useRef(1);
  const place = React.useRef({ x: 24, y: 24 });
  const [ruleOn, setRuleOn] = React.useState(false);

  /** Re-marks the rule for the current zoom: division spacing and caption. Writes styles only. */
  const markRule = React.useCallback(() => {
    const el = rule.current;
    const box = frame.current;
    if (!el || !box || !model) return;
    const unitPx =
      pxPerUnit(model, box.clientWidth, box.clientHeight) * zoom.current;
    const step = ruleStep(unitPx);
    el.style.setProperty("--div", `${(step * unitPx).toFixed(3)}px`);
    if (ruleCaption.current)
      ruleCaption.current.textContent = `1 div = ${step} ${model.unit} · ${RULE_DIVISIONS * step} total`;
  }, [model]);

  React.useEffect(() => {
    if (!ruleOn) return;
    const el = rule.current;
    if (el)
      el.style.transform = `translate3d(${place.current.x}px, ${place.current.y}px, 0)`;
    markRule();
  }, [ruleOn, markRule]);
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
      zoom.current = t.scale;
      if (readout.current)
        readout.current.textContent = `${t.scale.toFixed(1)}×`;
      markRule();
    },
  });
  const setFrame = React.useCallback(
    (el: HTMLDivElement | null) => {
      frame.current = el;
      viewportRef(el);
    },
    [viewportRef]
  );
  const drag = React.useRef<{ id: number; dx: number; dy: number } | null>(
    null
  );
  const moveRule = (x: number, y: number) => {
    const el = rule.current;
    const box = frame.current;
    if (!el || !box) return;
    place.current.x = Math.min(
      Math.max(x, -el.offsetWidth + 40),
      box.clientWidth - 40
    );
    // Above the zoom controls, so the rule never covers them.
    const floor =
      box.clientHeight -
      el.offsetHeight -
      (controls.current?.offsetHeight ?? 0);
    place.current.y = Math.min(Math.max(y, 0), Math.max(0, floor));
    el.style.transform = `translate3d(${place.current.x}px, ${place.current.y}px, 0)`;
  };
  const onRuleDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      dx: event.clientX - place.current.x,
      dy: event.clientY - place.current.y,
    };
  };
  const onRuleMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    moveRule(event.clientX - d.dx, event.clientY - d.dy);
  };
  const onRuleUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id === event.pointerId) drag.current = null;
  };
  const onRuleKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 32 : 8;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    event.stopPropagation();
    moveRule(place.current.x + move[0], place.current.y + move[1]);
  };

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
      {model && ruleOn ? (
        <div
          ref={rule}
          role="group"
          tabIndex={0}
          aria-label="Scale rule: drag it, or use the arrow keys, to lay it on the drawing"
          data-scale-rule
          onPointerDown={onRuleDown}
          onPointerMove={onRuleMove}
          onPointerUp={onRuleUp}
          onPointerCancel={onRuleUp}
          onKeyDown={onRuleKey}
          className="scale-rule absolute top-0 left-0 z-2"
        >
          <span ref={ruleCaption} className="scale-rule-caption" />
        </div>
      ) : null}
      <div
        ref={controls}
        data-print="hide"
        className="absolute right-0 bottom-0 z-1 flex items-center border-t border-l border-line-strong bg-sheet-deep font-mono text-[0.6875rem]"
      >
        <span
          ref={readout}
          aria-hidden
          className="px-2 text-ink-faint tabular-nums"
        >
          1.0×
        </span>
        {model ? (
          <button
            type="button"
            aria-pressed={ruleOn}
            onClick={() => setRuleOn((on) => !on)}
            className={cn(
              button,
              "w-auto px-2 aria-pressed:text-accent fine:w-auto"
            )}
          >
            Rule
          </button>
        ) : null}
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
