"use client";

import * as React from "react";
import {
  currentStop,
  landing,
  onStop,
  parseStop,
  setDrag,
  setStop,
  type WalkStop,
} from "@/flavors/enfilade/lib/scene/walk";
import { cn } from "@/flavors/enfilade/lib/utils";
import { createPortal } from "react-dom";

import { useMotionOn } from "@/components/semantic/use-root-data";

const stopsIn = (root: Element) => [
  ...root.querySelectorAll<HTMLElement>("[data-stop], [data-project]"),
];

/** A station's stop: its `data-stop`, or a catalogue item's number (`data-index` from 0). */
const stopOf = (el: HTMLElement | null | undefined) =>
  el?.dataset.stop !== undefined
    ? parseStop(el.dataset.stop)
    : el?.dataset.index !== undefined
      ? parseStop(String(Number(el.dataset.index) + 1))
      : null;

const isField = (el: EventTarget | null) =>
  el instanceof HTMLElement &&
  (el.isContentEditable ||
    el.closest("input, textarea, select, [role=combobox], [role=dialog]") !==
      null);

/** Where a press may not start a walk: the controls keep their own gestures. */
const keepsPress = (el: EventTarget | null) =>
  el instanceof Element &&
  el.closest(
    "button, input, textarea, select, label, summary, [contenteditable], [role=slider], [role=dialog]"
  ) !== null;

/** How far a press travels before it is a drag, in CSS pixels. */
const SLOP = 10;

/**
 * Drives the walk: whichever station crosses the middle of the screen is
 * where the visitor stands, so the camera (or the drawn plate) goes there.
 * The arrow keys, j and k step from station to station while the walk is
 * on screen, and the two buttons do the same for a pointer or a screen
 * reader. A sideways drag anywhere on the walk (mouse, pen or touch) walks
 * the hall by hand: the rooms follow the hand between stops, and on letting
 * go the throw carries on a moment and settles on the nearest stop, which
 * the page then scrolls to. Vertical swipes still scroll. Every station is
 * a real section of the page; this only moves between them.
 */
export function Walkthrough({
  children,
  labels,
  dock,
  className,
}: {
  children: React.ReactNode;
  /** Each stop's key and name, in walking order, for the counter and the announcement. */
  labels: ReadonlyArray<readonly [string, string]>;
  /**
   * The id of a strip under the room's band, where a narrow screen docks the
   * walk's controls (as a catalogue entry docks its stops), so the labels
   * pass under the band and the strip, never under a floating bar.
   */
  dock?: string;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const motion = useMotionOn();
  const [stop, setLocal] = React.useState<WalkStop>("entrance");
  const [inView, setInView] = React.useState(false);
  /** Until when the scroll observer stands aside: a drag has just said where to go. */
  const steering = React.useRef(0);
  /** Sets the stop from the stations on screen now (the observer's own pick). */
  const pick = React.useRef<() => void>(() => {});

  React.useEffect(() => onStop(setLocal), []);

  const [docked, setDocked] = React.useState<HTMLElement | null>(null);
  React.useEffect(() => {
    if (!dock) return;
    const narrow = window.matchMedia("(width < 64rem)");
    const update = () =>
      setDocked(narrow.matches ? document.getElementById(dock) : null);
    update();
    narrow.addEventListener("change", update);
    return () => narrow.removeEventListener("change", update);
  }, [dock]);

  React.useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const visible = new Map<Element, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting)
            visible.set(entry.target, entry.intersectionRatio);
          else visible.delete(entry.target);
        }
        // A drag has already set the stop it lands on; the stations the
        // page scrolls past on the way there must not walk the rooms back.
        if (performance.now() < steering.current) return;
        pick.current();
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    pick.current = () => {
      // The station nearest the middle band wins; ties go to the later one.
      let best: HTMLElement | null = null;
      for (const el of stopsIn(root)) if (visible.has(el)) best = el;
      const next = stopOf(best);
      if (next !== null) setStop(next);
    };
    for (const el of stopsIn(root)) io.observe(el);
    const presence = new IntersectionObserver((entries) => {
      setInView(entries.some((entry) => entry.isIntersecting));
    });
    presence.observe(root);
    return () => {
      io.disconnect();
      presence.disconnect();
      setStop("entrance");
    };
  }, []);

  const goTo = React.useCallback(
    (index: number, focus = true) => {
      const root = ref.current;
      if (!root) return;
      const stops = stopsIn(root);
      const target = stops[Math.max(0, Math.min(stops.length - 1, index))];
      if (!target) return;
      // A key or a button walks by the scroll again, even straight after a drag.
      steering.current = 0;
      target.scrollIntoView({
        behavior: motion ? "smooth" : "auto",
        block: "center",
      });
      // A station section takes focus itself; a catalogue label hands it to
      // its link, so Enter then opens the entry. A drag by hand leaves focus
      // where it was: the live region still names the stop.
      if (!focus) return;
      const focusable = target.hasAttribute("tabindex")
        ? target
        : target.querySelector<HTMLElement>("a[href]");
      focusable?.focus({ preventScroll: true });
    },
    [motion]
  );

  const go = React.useCallback(
    (delta: 1 | -1) => {
      const root = ref.current;
      if (!root) return;
      const at = stopsIn(root).findIndex((el) => stopOf(el) === currentStop());
      goTo(at + delta);
    },
    [goTo]
  );

  // The walk by hand. No frame loop of its own: each move tells the rooms
  // where the hand stands, and the scene draws only when told.
  React.useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let id: number | null = null;
    let touch = false;
    let engaged = false;
    let x0 = 0;
    let y0 = 0;
    let start = 0;
    let count = 0;
    let per = 300;
    let at = 0;
    let lastX = 0;
    let lastT = 0;
    /** Stops a second, smoothed over the last few moves. */
    let velocity = 0;

    const release = () => {
      id = null;
      engaged = false;
      delete root.dataset.walkArmed;
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onCancel);
    };

    // A mouse or pen drag that began on a label's link must not open it;
    // a touch drag never arms this (a moved touch fires no click anyway,
    // and the next tap must work).
    const swallow = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    const armSwallow = () => {
      addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(
        () => removeEventListener("click", swallow, { capture: true }),
        0
      );
    };

    const land = (throwing: boolean) => {
      const stops = stopsIn(root);
      const target = landing(at, throwing ? velocity : 0, stops.length);
      if (!touch) armSwallow();
      const next = stopOf(stops[target]);
      if (next !== null) setStop(next);
      setDrag(null);
      goTo(target, false);
      // Until the scroll there ends, the stations it passes must not walk
      // the rooms back; then the observer picks up from where it landed.
      const until = performance.now() + 1600;
      steering.current = until;
      const settled = () => {
        removeEventListener("scrollend", settled);
        if (steering.current !== until) return;
        steering.current = 0;
        pick.current();
      };
      addEventListener("scrollend", settled, { once: true });
      setTimeout(settled, 1600);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      // A press let go outside the window: end it where it stands.
      if (e.buttons === 0) {
        if (engaged) land(false);
        release();
        return;
      }
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (!engaged) {
        if (Math.abs(dy) > SLOP && Math.abs(dy) >= Math.abs(dx)) {
          // A vertical swipe: the page scrolls, the walk stays out of it.
          release();
          return;
        }
        if (Math.abs(dx) <= SLOP || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        const stops = stopsIn(root);
        count = stops.length;
        if (count < 2) return;
        engaged = true;
        start = Math.max(
          0,
          stops.findIndex((el) => stopOf(el) === currentStop())
        );
        // A third of the window walks one bay, within reason.
        per = Math.min(420, Math.max(180, innerWidth * 0.32));
        // Only the slop is lost to telling a drag from a press.
        x0 += Math.sign(dx) * SLOP;
        lastX = e.clientX;
        lastT = e.timeStamp;
        velocity = 0;
        try {
          root.setPointerCapture(e.pointerId);
        } catch {
          // The pointer is already gone; the window listeners still end it.
        }
      }
      e.preventDefault();
      // Dragging the hall toward you walks on, as a map pans.
      at = Math.max(0, Math.min(count - 1, start - (e.clientX - x0) / per));
      const dt = e.timeStamp - lastT;
      if (dt > 0) {
        const now = (-(e.clientX - lastX) / per / dt) * 1000;
        velocity = velocity * 0.5 + now * 0.5;
        lastX = e.clientX;
        lastT = e.timeStamp;
      }
      setDrag(at);
      const near = stopOf(stopsIn(root)[Math.round(at)]);
      if (near !== null) setStop(near);
    };

    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      // A hand that stopped before letting go throws nothing.
      if (engaged) land(e.timeStamp - lastT < 90);
      release();
    };

    const onCancel = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      if (engaged) land(false);
      release();
    };

    const onDown = (e: PointerEvent) => {
      if (id !== null || !e.isPrimary || e.button !== 0) return;
      if (keepsPress(e.target)) return;
      id = e.pointerId;
      touch = e.pointerType === "touch";
      engaged = false;
      x0 = e.clientX;
      y0 = e.clientY;
      // No text selection may start under a drag.
      root.dataset.walkArmed = "";
      addEventListener("pointermove", onMove, { passive: false });
      addEventListener("pointerup", onUp);
      addEventListener("pointercancel", onCancel);
    };
    const noDrag = (e: DragEvent) => e.preventDefault();

    root.addEventListener("pointerdown", onDown);
    root.addEventListener("dragstart", noDrag);
    return () => {
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("dragstart", noDrag);
      release();
      setDrag(null);
    };
  }, [goTo]);

  React.useEffect(() => {
    if (!inView) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || isField(e.target)) return;
      if (e.key === "ArrowRight" || e.key === "j") {
        e.preventDefault();
        go(1);
      } else if (e.key === "ArrowLeft" || e.key === "k") {
        e.preventDefault();
        go(-1);
      } else if (e.key === "Home") {
        // Back to the door, where every doorway lines up.
        e.preventDefault();
        goTo(0);
      } else if (e.key === "End") {
        e.preventDefault();
        goTo(labels.length - 1);
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [inView, go, goTo, labels.length]);

  const index = labels.findIndex(([key]) => key === String(stop));
  const label = labels[index]?.[1] ?? "";

  const bar = (
    <nav
      aria-label="Walk through the rooms"
      className={
        docked
          ? "flex h-full items-center gap-1 pr-[calc(var(--spacing-gutter)-0.75rem)] pl-gutter"
          : "panel pointer-events-auto flex max-w-full items-center gap-1 py-1 pr-1 pl-4"
      }
    >
      <p
        aria-live="polite"
        className={cn(
          "mr-2 min-w-0 truncate smallcaps text-ink sm:min-w-[14ch]",
          docked && "flex-1"
        )}
      >
        <span className="sr-only">Now at </span>
        {label}
      </p>
      <ol
        aria-label="Rooms on the axis"
        className="mx-1 flex items-center max-sm:hidden"
      >
        {labels.map(([key, name], i) => (
          <li key={key}>
            <button
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Walk to ${name}`}
              aria-current={i === index ? "location" : undefined}
              className="group grid h-11 w-6 place-items-center"
            >
              <span
                aria-hidden
                className={cn(
                  "block w-px bg-line-strong transition-[height,background-color] duration-(--duration-ui) group-aria-[current=location]:bg-patina fine:group-hover:bg-ink",
                  i === 0 || i === labels.length - 1 ? "h-5" : "h-3",
                  "group-aria-[current=location]:h-6 group-aria-[current=location]:w-0.5"
                )}
              />
            </button>
          </li>
        ))}
      </ol>
      <span className="mr-1 smallcaps text-faint" aria-hidden>
        {index + 1}/{labels.length}
      </span>
      <button
        type="button"
        onClick={() => go(-1)}
        disabled={index <= 0}
        aria-label="Previous room"
        aria-keyshortcuts="ArrowLeft k"
        className="press inline-grid size-11 place-items-center text-soft transition-colors duration-(--duration-ui) disabled:opacity-35 fine:hover:text-ink"
      >
        <span aria-hidden>←</span>
      </button>
      <button
        type="button"
        onClick={() => go(1)}
        disabled={index >= labels.length - 1}
        aria-label="Next room"
        aria-keyshortcuts="ArrowRight j"
        className="press inline-grid size-11 place-items-center text-soft transition-colors duration-(--duration-ui) disabled:opacity-35 fine:hover:text-ink"
      >
        <span aria-hidden>→</span>
      </button>
    </nav>
  );

  return (
    <div
      ref={ref}
      className={cn(
        "relative touch-pan-y touch-pinch-zoom data-walk-armed:select-none",
        className
      )}
    >
      {children}
      {docked ? (
        createPortal(bar, docked)
      ) : (
        <div
          data-print="hide"
          className={cn(
            "pointer-events-none sticky bottom-3 z-10 mt-[-4.5rem] flex justify-center px-3 sm:bottom-5",
            "transition-opacity duration-(--duration-ui)",
            inView ? "opacity-100" : "opacity-0"
          )}
        >
          {bar}
        </div>
      )}
    </div>
  );
}
