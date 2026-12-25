"use client";

import * as React from "react";
import { shownTurn, turnForDrag } from "@/flavors/ebru/lib/leaf";
import { cssVars } from "@/flavors/ebru/lib/utils";

/** Pixels a press travels before it turns a leaf (a touch: sideways only). */
const SLOP = 8;

type Press = {
  id: number;
  x: number;
  y: number;
  touch: boolean;
  /** The leaf being turned, and whether it goes over (1) or comes back (-1). */
  leaf: number;
  way: 1 | -1;
  turning: boolean;
  moved: boolean;
  turn: number;
  /** Let go upright: the leaf is falling on its own, the hand still down. */
  dropped: boolean;
};

/**
 * The pattern book's hand: the leaves bound at the left edge, one open,
 * those before it turned over (`data-state`), and the open one's controls.
 * A sideways drag on the open leaf takes its edge and lifts it (leftward)
 * or picks the last one up at the spine (rightward), following the hand
 * as far as upright: there it is let go and falls the rest of the way,
 * onto the turned leaves at the spine or back open (a CSS transition, so
 * it settles and stops). Let go sooner, it falls whichever way it leans. A vertical swipe scrolls the page.
 * The buttons and the ribbons do the same from the keyboard; only the open
 * leaf can be reached, the rest are inert. With motion off a leaf turns at
 * once.
 */
export function LeafHand({
  titles,
  leaves,
}: {
  titles: readonly string[];
  leaves: readonly React.ReactNode[];
}) {
  const [at, setAt] = React.useState(0);
  const book = React.useRef<HTMLDivElement>(null);
  const count = leaves.length;
  const atNow = React.useEffectEvent(() => at);

  React.useEffect(() => {
    const host = book.current;
    if (!host) return;
    const el: HTMLDivElement = host;
    let press: Press | null = null;
    const leafEl = (i: number) =>
      el.querySelector<HTMLElement>(`[data-leaf="${i}"]`);

    const end = (commit: boolean) => {
      const p = press;
      press = null;
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("pointermove", move);
      if (!p?.turning) return;
      if (!p.dropped) settle(p, commit && p.turn > 0.3);
      // A mouse that dragged a leaf never also follows a link let go on.
      if (!p.touch && p.moved) {
        const swallow = (e: MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
        };
        el.addEventListener("click", swallow, { capture: true, once: true });
        window.setTimeout(
          () => el.removeEventListener("click", swallow, { capture: true }),
          0
        );
      }
    };
    /** The leaf let go: it falls over (or back) by itself from where it is. */
    function settle(p: Press, over: boolean) {
      el.removeAttribute("data-turning");
      leafEl(p.leaf)?.style.removeProperty("--turn");
      if (over) setAt(p.way === 1 ? p.leaf + 1 : p.leaf);
    }
    function up(e: PointerEvent) {
      if (press && e.pointerId === press.id) end(true);
    }
    function cancel(e: PointerEvent) {
      if (press && e.pointerId === press.id) end(false);
    }
    function move(e: PointerEvent) {
      const p = press;
      if (!p || e.pointerId !== p.id) return;
      // A mouse that moves with no button held was let go unseen.
      if (!p.touch && e.buttons === 0) {
        end(true);
        return;
      }
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      if (!p.moved && Math.hypot(dx, dy) > SLOP) {
        p.moved = true;
        const open = atNow();
        const sideways = !p.touch || Math.abs(dx) > Math.abs(dy);
        const way = dx < 0 ? 1 : -1;
        const leaf = way === 1 ? open : open - 1;
        p.turning =
          sideways && leaf >= 0 && (way === 1 ? open < count - 1 : true);
        p.way = way;
        p.leaf = leaf;
        if (p.turning) el.setAttribute("data-turning", "");
      }
      if (!p.turning || p.dropped) return;
      p.turn = turnForDrag(dx, el.clientWidth, p.way);
      if (p.turn >= 1) {
        // Upright: the hand lets it go, and it falls the rest of the way.
        // The press stays, so a mouse let go later still clicks nothing.
        p.dropped = true;
        settle(p, true);
        return;
      }
      leafEl(p.leaf)?.style.setProperty(
        "--turn",
        String(shownTurn(p.turn, p.way))
      );
    }
    const down = (e: PointerEvent) => {
      if (press || e.button !== 0) return;
      press = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        touch: e.pointerType !== "mouse" && e.pointerType !== "pen",
        leaf: -1,
        way: 1,
        turning: false,
        moved: false,
        turn: 0,
        dropped: false,
      };
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
      window.addEventListener("pointermove", move, { passive: true });
    };
    const noDrag = (e: Event) => e.preventDefault();
    el.addEventListener("pointerdown", down);
    el.addEventListener("dragstart", noDrag);
    return () => {
      end(false);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("dragstart", noDrag);
    };
  }, [count]);

  const title = titles[at] ?? "";
  return (
    <div className="eb-pbook-hand">
      <div
        ref={book}
        className="eb-pbook"
        style={cssVars({
          "--under": String(Math.min(3, count - at - 1)),
          "--over": String(Math.min(3, at)),
        })}
      >
        {leaves.map((leaf, i) => (
          <div
            key={titles[i] ?? i}
            data-leaf={i}
            data-state={i < at ? "turned" : i === at ? "open" : "under"}
            inert={i !== at}
            className="eb-pb-leaf"
            style={{ zIndex: count - i }}
          >
            {leaf}
          </div>
        ))}
      </div>
      <div data-print="hide" className="eb-pbook-controls">
        <button
          type="button"
          // Still focusable at either end, so the keyboard keeps its place.
          aria-disabled={at === 0}
          onClick={() => setAt((n) => Math.max(0, n - 1))}
          className="eb-pbook-turn press"
        >
          <span aria-hidden>←</span> Turn back
        </button>
        <p aria-live="polite" className="text-center text-sm text-soft">
          Leaf {at + 1} of {count}:{" "}
          <span className="text-ink italic">{title}</span>
        </p>
        <button
          type="button"
          aria-disabled={at >= count - 1}
          onClick={() => setAt((n) => Math.min(count - 1, n + 1))}
          className="eb-pbook-turn press justify-self-end"
        >
          Turn over <span aria-hidden>→</span>
        </button>
      </div>
      <ul data-print="hide" aria-label="Patterns" className="eb-ribbons">
        {titles.map((t, i) => (
          <li key={t}>
            <button
              type="button"
              aria-current={i === at ? "true" : undefined}
              onClick={() => setAt(i)}
              className="eb-ribbon press"
            >
              {t}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
