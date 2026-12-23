"use client";

import * as React from "react";
import {
  currentStop,
  onStop,
  parseStop,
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

/**
 * Drives the walk: whichever station crosses the middle of the screen is
 * where the visitor stands, so the camera (or the drawn plate) goes there.
 * The arrow keys, j and k step from station to station while the walk is
 * on screen, and the two buttons do the same for a pointer or a screen
 * reader. Every station is a real section of the page; this only moves
 * between them.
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
        // The station nearest the middle band wins; ties go to the later one.
        let best: HTMLElement | null = null;
        for (const el of stopsIn(root)) if (visible.has(el)) best = el;
        const next = stopOf(best);
        if (next !== null) setStop(next);
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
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
    (index: number) => {
      const root = ref.current;
      if (!root) return;
      const stops = stopsIn(root);
      const target = stops[Math.max(0, Math.min(stops.length - 1, index))];
      if (!target) return;
      target.scrollIntoView({
        behavior: motion ? "smooth" : "auto",
        block: "center",
      });
      // A station section takes focus itself; a catalogue label hands it to
      // its link, so Enter then opens the entry.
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
    <div ref={ref} className={cn("relative", className)}>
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
