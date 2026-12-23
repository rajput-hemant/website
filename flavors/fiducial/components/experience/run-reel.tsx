"use client";

import * as React from "react";
import { cn, cssVars } from "@/flavors/fiducial/lib/utils";

export type ReelFrame = {
  id: string;
  run: string;
  company: string;
  title: string;
  dates: string;
  tenure: string;
  current: boolean;
};

/** Pixels of drag that turn the reel by one frame. */
const PER_FRAME = 150;

/**
 * The runs wound on a reel: one frame of film per role, newest first, set
 * round a drum in 3D so the frame being read faces you and its neighbours
 * curve away. Turn it with the lever (the buttons), the arrow keys, a drag
 * or by tabbing through the frames; each frame links to its run below.
 * Without script it stands at the newest run, every link still there; a
 * still reel draws nothing, and with motion off it turns without the ease.
 */
export function RunReel({
  frames,
  label,
}: {
  frames: readonly ReelFrame[];
  label: string;
}) {
  const [at, setAt] = React.useState(0);
  const strip = React.useRef<HTMLOListElement>(null);
  const drag = React.useRef({
    id: -1,
    x: 0,
    dx: 0,
    moved: false,
    touch: false,
  });
  /** The next click is the end of a mouse or pen drag: it is eaten. */
  const swallow = React.useRef(false);
  const endDrag = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => endDrag.current?.(), []);
  const n = frames.length;

  const turnTo = (i: number, focus = false) => {
    const next = Math.max(0, Math.min(n - 1, i));
    setAt(next);
    if (focus)
      strip.current
        ?.querySelectorAll<HTMLAnchorElement>("[data-reel-link]")
        [next]?.focus({ preventScroll: true });
  };

  /** Ends the gesture; with its pointerup, a real drag turns the reel. */
  const stop = (stage: HTMLElement, up: PointerEvent | null) => {
    const d = drag.current;
    endDrag.current?.();
    if (d.id === -1) return;
    d.id = -1;
    stage.toggleAttribute("data-dragging", false);
    strip.current?.style.setProperty("--drag", "0");
    if (d.moved && up) {
      if (!d.touch) swallow.current = true;
      turnTo(at + Math.round(-d.dx / PER_FRAME));
    }
    d.moved = false;
  };

  if (n === 0) return null;
  const current = frames[at];

  return (
    <div className="fd-reel" aria-label={label} role="group">
      <div
        className="fd-reel-stage"
        onPointerDown={(event) => {
          if (event.pointerType === "mouse" && event.button !== 0) return;
          swallow.current = false;
          endDrag.current?.();
          const stage = event.currentTarget;
          const d = {
            id: event.pointerId,
            x: event.clientX,
            dx: 0,
            moved: false,
            touch: event.pointerType === "touch",
          };
          drag.current = d;
          // The release can land anywhere: the window hears it, so a press
          // that leaves before it is captured still ends.
          const finish = (e: PointerEvent) => {
            if (e.pointerId !== d.id) return;
            stop(stage, e.type === "pointerup" ? e : null);
          };
          window.addEventListener("pointerup", finish);
          window.addEventListener("pointercancel", finish);
          endDrag.current = () => {
            window.removeEventListener("pointerup", finish);
            window.removeEventListener("pointercancel", finish);
            endDrag.current = null;
          };
        }}
        onPointerMove={(event) => {
          const d = drag.current;
          if (d.id !== event.pointerId) return;
          // No button held: a release the page never heard.
          if (event.buttons === 0) {
            stop(event.currentTarget, null);
            return;
          }
          d.dx = event.clientX - d.x;
          if (!d.moved && Math.abs(d.dx) > 6) {
            d.moved = true;
            try {
              event.currentTarget.setPointerCapture(event.pointerId);
            } catch {
              // The pointer is already gone.
            }
            event.currentTarget.toggleAttribute("data-dragging", true);
          }
          if (d.moved)
            strip.current?.style.setProperty(
              "--drag",
              String(-d.dx / PER_FRAME)
            );
        }}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={(event) => {
          // Only the click a mouse or pen drag ends with; a touch drag fires none.
          if (!swallow.current) return;
          swallow.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowDown") {
            event.preventDefault();
            turnTo(at + 1, true);
          } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
            event.preventDefault();
            turnTo(at - 1, true);
          } else if (event.key === "Home") {
            event.preventDefault();
            turnTo(0, true);
          } else if (event.key === "End") {
            event.preventDefault();
            turnTo(n - 1, true);
          }
        }}
      >
        <ol
          ref={strip}
          className="fd-reel-strip"
          style={cssVars({ "--at": String(at) })}
        >
          {[-2, -1].map((i) => (
            <li
              key={`leader${i}`}
              aria-hidden
              className="fd-reel-frame is-leader"
              data-far={Math.abs(i - at) > 3 ? "" : undefined}
              style={cssVars({ "--i": String(i) })}
            >
              <span className="fd-reel-link">
                <span className="fd-reel-edge">
                  <span>Leader</span>
                  <span>{i === -1 ? "Newest first" : "Roll start"}</span>
                </span>
                <span className="fd-reel-leader">
                  {i === -1 ? "Runs →" : ""}
                </span>
              </span>
            </li>
          ))}
          {frames.map((f, i) => (
            <li
              key={f.id}
              className="fd-reel-frame"
              data-current={i === at ? "" : undefined}
              data-far={Math.abs(i - at) > 3 ? "" : undefined}
              style={cssVars({ "--i": String(i) })}
            >
              <a
                href={`#${f.id}`}
                data-reel-link
                aria-current={i === at ? "true" : undefined}
                onFocus={() => setAt(i)}
                onClick={(event) => {
                  if (i !== at) {
                    event.preventDefault();
                    turnTo(i);
                  }
                }}
                className="fd-reel-link"
              >
                <span aria-hidden className="fd-reel-edge">
                  <span>{f.run}</span>
                  <span>{f.current ? "Exposing" : "Exposed"}</span>
                </span>
                <span className="fd-reel-window">
                  <span className="fd-reel-company">{f.company}</span>
                  <span className="fd-reel-title">{f.title}</span>
                  <span className="fd-reel-dates">
                    {f.dates} · {f.tenure}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
      <div className="fd-reel-controls">
        <button
          type="button"
          onClick={() => turnTo(at - 1)}
          disabled={at === 0}
          aria-label="Wind back a run"
          data-voice="pluck"
          className="fd-reel-lever"
        >
          <span aria-hidden>←</span>
        </button>
        <p aria-live="polite" className="fd-reel-count">
          <span className="figures">
            {String(at + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
          </span>
          <span className="fd-reel-now">{current?.company}</span>
        </p>
        <button
          type="button"
          onClick={() => turnTo(at + 1)}
          disabled={at === n - 1}
          aria-label="Wind on a run"
          data-voice="pluck"
          className={cn("fd-reel-lever")}
        >
          <span aria-hidden>→</span>
        </button>
      </div>
    </div>
  );
}
