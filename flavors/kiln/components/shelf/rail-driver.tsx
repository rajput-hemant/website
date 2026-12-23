"use client";

import * as React from "react";
import { turnBy } from "@/flavors/kiln/components/scene/turn";
import { Stage } from "@/flavors/kiln/components/vessel/stage";
import { createPortal } from "react-dom";

/** How long the shelf must be still before the middle pot goes on the wheel. */
const SETTLE_MS = 180;
/** A press that moves less than this is a click, not a drag. */
const CLICK_PX = 6;
/** How far a let-go drag carries on, in ms of its last speed. */
const CARRY_MS = 260;
/** A key's turn of the middle pot: an eighth of a turn. */
const TURN_STEP = Math.PI / 4;

const behavior = (): ScrollBehavior =>
  document.documentElement.dataset.motion === "on" ? "smooth" : "auto";

/**
 * Scrolls the rail, and only the rail, so `item` stands in its middle;
 * `scrollIntoView` would also scroll the page to show the whole bay.
 */
function centre(rail: HTMLElement, item: HTMLElement) {
  const box = rail.getBoundingClientRect();
  const r = item.getBoundingClientRect();
  const by = r.left + r.width / 2 - (box.left + box.width / 2);
  rail.scrollTo({ left: rail.scrollLeft + by, behavior: behavior() });
}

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
  const [{ rail, items, controls, scale }] = React.useState(() => {
    const el = document.querySelector<HTMLElement>("[data-rail]");
    return {
      rail: el,
      controls: document.querySelector<HTMLElement>("[data-rail-controls]"),
      scale: document.querySelector<HTMLElement>("[data-rail-scale]"),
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
    // Only keyboard focus centres its lot: a mouse press is a click or a drag.
    const onFocus = (e: FocusEvent) => {
      const item =
        e.target instanceof Element && e.target.matches(":focus-visible")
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

  // Left and Right on a lot card step the shelf with the focus, so the
  // ring and the raised card stay on one lot. With Shift they turn the
  // live pot in the middle instead, an eighth of a turn a press.
  React.useEffect(() => {
    if (!rail) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const item =
        e.target instanceof Element
          ? e.target.closest<HTMLElement>("[data-project]")
          : null;
      const at = item ? items.indexOf(item) : -1;
      if (at < 0) return;
      const by = e.key === "ArrowRight" ? 1 : -1;
      if (e.shiftKey) {
        if (!document.documentElement.hasAttribute("data-scene-live")) return;
        e.preventDefault();
        turnBy(by * TURN_STEP, behavior() === "smooth");
        return;
      }
      e.preventDefault();
      const next = items[at + by];
      next?.querySelector<HTMLElement>("a")?.focus();
    };
    rail.addEventListener("keydown", onKey);
    return () => rail.removeEventListener("keydown", onKey);
  }, [rail, items]);

  // A mouse drags the plank (a finger already scrolls it), carries on a
  // little when let go and snaps to the nearest lot; a press that did not
  // move is still a click. On the middle pot, once live, a drag turns the
  // pot instead (the scene's own handler) and a click opens the piece.
  React.useEffect(() => {
    if (!rail) return;
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    rail.setAttribute("data-draggable", "");
    let press: {
      x: number;
      y: number;
      left: number;
      id: number;
      onPot: boolean;
    } | null = null;
    let dragged = false;
    /** Set only by a mouse drag that ended on the rail: its click opens nothing. */
    let swallow = false;
    let lastX = 0;
    let lastT = 0;
    let speed = 0;
    const onPot = (target: EventTarget | null) =>
      target instanceof Element && target.closest("[data-scene-root]") !== null;

    const down = (e: PointerEvent) => {
      swallow = false;
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      press = {
        x: e.clientX,
        y: e.clientY,
        left: rail.scrollLeft,
        id: e.pointerId,
        onPot: onPot(e.target),
      };
      dragged = false;
      lastX = e.clientX;
      lastT = e.timeStamp;
      speed = 0;
      // On the window, so a press released off the shelf still ends here.
      addEventListener("pointerup", up);
      addEventListener("pointercancel", up);
    };
    /** Ends the gesture: no drag state, no window listeners. */
    const end = () => {
      press = null;
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      rail.removeAttribute("data-dragging");
    };
    const move = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return;
      // Moving with no button held: the release was lost, the drag is over.
      if (e.buttons === 0) {
        dragged = false;
        end();
        return;
      }
      if (press.onPot) return;
      const dx = e.clientX - press.x;
      if (!dragged) {
        if (Math.abs(dx) < CLICK_PX) return;
        dragged = true;
        rail.setPointerCapture(e.pointerId);
        rail.setAttribute("data-dragging", "");
      }
      const ms = e.timeStamp - lastT;
      if (ms > 0) speed = speed * 0.3 + ((e.clientX - lastX) / ms) * 0.7;
      lastX = e.clientX;
      lastT = e.timeStamp;
      rail.scrollTo({ left: press.left - dx, behavior: "instant" });
    };
    const up = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return;
      const wasPot = press.onPot;
      const moved = Math.hypot(e.clientX - press.x, e.clientY - press.y);
      end();
      if (wasPot) {
        // A click on the live pot opens its piece, as the plate's would.
        if (e.type === "pointerup" && moved < CLICK_PX) {
          const item =
            e.target instanceof Element
              ? e.target.closest<HTMLElement>("[data-project]")
              : null;
          item?.querySelector<HTMLElement>("a")?.click();
        }
        return;
      }
      if (!dragged) return;
      dragged = false;
      // The click that follows this release, if any, is the drag's own.
      swallow = e.type === "pointerup";
      window.setTimeout(() => {
        swallow = false;
      });
      const held = e.timeStamp - lastT > 80;
      const carry = held ? 0 : speed * CARRY_MS;
      const box = rail.getBoundingClientRect();
      const aim = box.left + box.width / 2 - carry;
      let best: HTMLElement | null = null;
      let gap = Infinity;
      for (const item of items) {
        const r = item.getBoundingClientRect();
        const d = Math.abs(r.left + r.width / 2 - aim);
        if (d < gap) {
          gap = d;
          best = item;
        }
      }
      if (best) centre(rail, best);
    };
    const click = (e: MouseEvent) => {
      if (!swallow) return;
      swallow = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const noDrag = (e: DragEvent) => e.preventDefault();

    rail.addEventListener("pointerdown", down);
    rail.addEventListener("pointermove", move);
    rail.addEventListener("click", click, true);
    rail.addEventListener("dragstart", noDrag);
    return () => {
      end();
      rail.removeEventListener("pointerdown", down);
      rail.removeEventListener("pointermove", move);
      rail.removeEventListener("click", click, true);
      rail.removeEventListener("dragstart", noDrag);
      rail.removeAttribute("data-draggable");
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
    if (!next || !rail) return;
    stepped.current = true;
    centre(rail, next);
  };

  // The position rule: a press or a drag along it brings that lot to the middle.
  const scrub = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (!(box.width > 0) || items.length === 0) return;
    const k = (e.clientX - box.left) / box.width;
    const at = Math.round(k * (items.length - 1));
    const item = items[Math.min(items.length - 1, Math.max(0, at))];
    if (!item || !rail || item.dataset.slug === middle) return;
    centre(rail, item);
  };
  const place = (i: number) =>
    `${items.length > 1 ? (i / (items.length - 1)) * 100 : 50}%`;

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
      {scale
        ? createPortal(
            <div
              aria-hidden
              className="rail-scale"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                scrub(e);
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) scrub(e);
              }}
            >
              {items.map((item, i) => (
                <React.Fragment key={item.dataset.slug ?? i}>
                  <span className="rail-tick" style={{ left: place(i) }} />
                  <span
                    className="rail-tick-n"
                    data-on={i === index ? "" : undefined}
                    style={{ left: place(i) }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </React.Fragment>
              ))}
              {index >= 0 ? (
                <span className="rail-thumb" style={{ left: place(index) }} />
              ) : null}
            </div>,
            scale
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
