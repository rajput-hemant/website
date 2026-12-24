"use client";

import * as React from "react";
import { cn } from "@/flavors/benchlight/lib/utils";

/** How far the pull travels before it throws the switch, px. */
const THROW = 26;
/** The furthest the chain gives, px. */
const GIVE = 44;

/**
 * The master transformer's pull chain, hung at the wall's corner: pull it
 * (or click it, or press it from the keyboard) and every sign on the wall
 * strikes, one after another; pull again and the wall goes dark. A mouse
 * or pen can drag the pull down and let go; a finger taps, so a vertical
 * swipe over it still scrolls the page. The state is written on the wall
 * (`data-power`), which the stylesheet lights.
 */
export function PullChain({ className }: { className?: string }) {
  const [on, setOn] = React.useState(false);
  const ref = React.useRef<HTMLButtonElement>(null);
  const pull = React.useRef<HTMLSpanElement>(null);
  const drag = React.useRef({ id: -1, y0: 0, dy: 0, dragged: false });

  React.useEffect(() => {
    const wall = ref.current?.closest<HTMLElement>("[data-bn-wall]");
    if (!wall) return;
    if (on) wall.dataset.power = "on";
    else delete wall.dataset.power;
  }, [on]);

  const place = (dy: number) => {
    const el = pull.current;
    if (el) el.style.translate = dy > 0 ? `0 ${dy}px` : "";
  };

  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={on}
      data-voice={on ? "lamp" : "strike"}
      className={cn("bn-chain", className)}
      onClick={(e) => {
        // A mouse or pen drag already threw it (or was let go short): the
        // click it ends in is not a second pull. A keyboard's click
        // (detail 0) is always a pull.
        const dragged = drag.current.dragged;
        drag.current.dragged = false;
        if (dragged && e.detail > 0) return;
        setOn((v) => !v);
      }}
      onDragStart={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.pointerType === "touch" || e.button !== 0) return;
        drag.current = {
          id: e.pointerId,
          y0: e.clientY,
          dy: 0,
          dragged: false,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.dataset.pulling = "";
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (d.id !== e.pointerId) return;
        d.dy = Math.max(0, Math.min(GIVE, e.clientY - d.y0));
        if (d.dy > 4) d.dragged = true;
        place(d.dy);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        if (d.id !== e.pointerId) return;
        d.id = -1;
        delete e.currentTarget.dataset.pulling;
        place(0);
        if (d.dragged && d.dy >= THROW) setOn((v) => !v);
      }}
      onLostPointerCapture={(e) => {
        // Captured, a press ends here wherever it is let go; if the
        // capture is lost first, the pull falls back unthrown.
        if (drag.current.id !== e.pointerId) return;
        drag.current.id = -1;
        delete e.currentTarget.dataset.pulling;
        place(0);
      }}
      onPointerCancel={(e) => {
        drag.current.id = -1;
        drag.current.dragged = false;
        delete e.currentTarget.dataset.pulling;
        place(0);
      }}
    >
      <span ref={pull} aria-hidden className="bn-chain-drop">
        <span className="bn-chain-beads" />
        <span className="bn-chain-pull" />
      </span>
      <span className="bn-chain-label">
        <span className="bn-chain-kicker">Master switch</span>
        <span className="bn-chain-state">Light every sign</span>
        <span aria-hidden className="bn-chain-pilot">
          {on ? "On" : "Off"}
        </span>
      </span>
    </button>
  );
}
