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
  const drag = React.useRef({ id: -1, x: 0, dx: 0, moved: false });
  const n = frames.length;

  const turnTo = (i: number, focus = false) => {
    const next = Math.max(0, Math.min(n - 1, i));
    setAt(next);
    if (focus)
      strip.current
        ?.querySelectorAll<HTMLAnchorElement>("[data-reel-link]")
        [next]?.focus({ preventScroll: true });
  };

  if (n === 0) return null;
  const current = frames[at];

  return (
    <div className="fd-reel" aria-label={label} role="group">
      <div
        className="fd-reel-stage"
        onPointerDown={(event) => {
          if (event.pointerType === "mouse" && event.button !== 0) return;
          drag.current = {
            id: event.pointerId,
            x: event.clientX,
            dx: 0,
            moved: false,
          };
        }}
        onPointerMove={(event) => {
          const d = drag.current;
          if (d.id !== event.pointerId) return;
          d.dx = event.clientX - d.x;
          if (!d.moved && Math.abs(d.dx) > 6) {
            d.moved = true;
            event.currentTarget.setPointerCapture(event.pointerId);
            event.currentTarget.toggleAttribute("data-dragging", true);
          }
          if (d.moved)
            strip.current?.style.setProperty(
              "--drag",
              String(-d.dx / PER_FRAME)
            );
        }}
        onPointerUp={(event) => {
          const d = drag.current;
          if (d.id !== event.pointerId) return;
          d.id = -1;
          event.currentTarget.toggleAttribute("data-dragging", false);
          strip.current?.style.setProperty("--drag", "0");
          if (d.moved) turnTo(at + Math.round(-d.dx / PER_FRAME));
        }}
        onPointerCancel={(event) => {
          drag.current.id = -1;
          event.currentTarget.toggleAttribute("data-dragging", false);
          strip.current?.style.setProperty("--drag", "0");
        }}
        onClickCapture={(event) => {
          if (!drag.current.moved) return;
          drag.current.moved = false;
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
