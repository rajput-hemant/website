"use client";

import * as React from "react";
import { Stage } from "@/flavors/kiln/components/vessel/stage";
import { createPortal } from "react-dom";

/** How long the shelf must be still before the middle pot goes on the wheel. */
const SETTLE_MS = 180;

const behavior = (): ScrollBehavior =>
  document.documentElement.dataset.motion === "on" ? "smooth" : "auto";

/** The item whose middle is nearest the rail's middle. */
function middleOf(rail: HTMLElement, items: readonly HTMLElement[]) {
  const box = rail.getBoundingClientRect();
  const mid = box.left + box.width / 2;
  let best: HTMLElement | null = null;
  let gap = Infinity;
  for (const item of items) {
    const r = item.getBoundingClientRect();
    const d = Math.abs(r.left + r.width / 2 - mid);
    if (d < gap) {
      gap = d;
      best = item;
    }
  }
  return best;
}

/**
 * Drives the shelf: marks the pot nearest the middle (its lot card rises,
 * in CSS), and once the shelf is still, lends the live wheel to that pot so
 * it turns round to its best side. Adds the along-the-shelf buttons and
 * keeps a focused lot card in the middle. Every link already works
 * without it.
 */
export function RailDriver({
  boards,
  names,
}: {
  boards: Record<string, string>;
  names: Record<string, string>;
}) {
  // Loaded with ssr: false after idle, so the server-rendered rail is there.
  const [{ rail, items, controls }] = React.useState(() => {
    const el = document.querySelector<HTMLElement>("[data-rail]");
    return {
      rail: el,
      controls: document.querySelector<HTMLElement>("[data-rail-controls]"),
      items: el ? [...el.querySelectorAll<HTMLElement>("[data-project]")] : [],
    };
  });
  const [middle, setMiddle] = React.useState<string | null>(null);
  const [settled, setSettled] = React.useState<string | null>(null);
  const [said, setSaid] = React.useState("");
  const stepped = React.useRef(false);

  React.useEffect(() => {
    if (!rail || items.length === 0) return;
    let frame = 0;
    let timer = 0;
    const held: { marked: HTMLElement | null } = { marked: null };
    const mark = () => {
      frame = 0;
      const item = middleOf(rail, items);
      if (item === held.marked) return;
      held.marked?.removeAttribute("data-centre");
      item?.setAttribute("data-centre", "");
      held.marked = item;
      setMiddle(item?.dataset.slug ?? null);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(mark);
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        setSettled(held.marked?.dataset.slug ?? null);
      }, SETTLE_MS);
    };
    const onFocus = (e: FocusEvent) => {
      const item =
        e.target instanceof Element
          ? e.target.closest<HTMLElement>("[data-project]")
          : null;
      if (!item) return;
      item.scrollIntoView({
        inline: "center",
        block: "nearest",
        behavior: behavior(),
      });
    };
    frame = requestAnimationFrame(() => {
      mark();
      setSettled(held.marked?.dataset.slug ?? null);
    });
    rail.addEventListener("scroll", onScroll, { passive: true });
    rail.addEventListener("focusin", onFocus);
    addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      rail.removeEventListener("scroll", onScroll);
      rail.removeEventListener("focusin", onFocus);
      removeEventListener("resize", onScroll);
      held.marked?.removeAttribute("data-centre");
    };
  }, [rail, items]);

  // Only a button press speaks; scrolling stays quiet.
  React.useEffect(() => {
    if (!stepped.current || !settled) return;
    stepped.current = false;
    setSaid(`${names[settled] ?? ""} in the middle of the shelf.`);
  }, [settled, names]);

  const index = items.findIndex((item) => item.dataset.slug === middle);
  const step = (by: number) => {
    const next = items[Math.min(items.length - 1, Math.max(0, index + by))];
    if (!next) return;
    stepped.current = true;
    next.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: behavior(),
    });
  };

  const slot = settled
    ? (items
        .find((item) => item.dataset.slug === settled)
        ?.querySelector<HTMLElement>("[data-rail-slot]") ?? null)
    : null;
  const board = settled ? boards[settled] : undefined;

  return (
    <>
      {slot && board
        ? createPortal(
            <Stage
              key={settled}
              board={board}
              route="shelf"
              bare
              entrance="present"
              className="absolute inset-0"
            />,
            slot
          )
        : null}
      {controls
        ? createPortal(
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-voice="set"
                className="rail-step"
                disabled={index <= 0}
                onClick={() => step(-1)}
              >
                <span aria-hidden>←</span>
                <span className="sr-only">Previous piece</span>
              </button>
              <p className="min-w-[6.5rem] text-center label figures">
                {index >= 0 ? `${index + 1} of ${items.length}` : ""}
              </p>
              <button
                type="button"
                data-voice="set"
                className="rail-step"
                disabled={index < 0 || index >= items.length - 1}
                onClick={() => step(1)}
              >
                <span aria-hidden>→</span>
                <span className="sr-only">Next piece</span>
              </button>
              <p aria-live="polite" className="sr-only">
                {said}
              </p>
            </div>,
            controls
          )
        : null}
    </>
  );
}
