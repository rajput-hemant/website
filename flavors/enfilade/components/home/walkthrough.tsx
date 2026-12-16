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

import { useMotionOn } from "@/components/semantic/use-root-data";

const stopsIn = (root: Element) => [
  ...root.querySelectorAll<HTMLElement>("[data-stop]"),
];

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
  className,
}: {
  children: React.ReactNode;
  /** Each stop's key and name, in walking order, for the counter and the announcement. */
  labels: ReadonlyArray<readonly [string, string]>;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const motion = useMotionOn();
  const [stop, setLocal] = React.useState<WalkStop>("entrance");
  const [inView, setInView] = React.useState(false);

  React.useEffect(() => onStop(setLocal), []);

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
        const next = parseStop(best?.dataset.stop);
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

  const go = React.useCallback(
    (delta: 1 | -1) => {
      const root = ref.current;
      if (!root) return;
      const stops = stopsIn(root);
      const at = stops.findIndex(
        (el) => parseStop(el.dataset.stop) === currentStop()
      );
      const target = stops[Math.max(0, Math.min(stops.length - 1, at + delta))];
      if (!target) return;
      target.scrollIntoView({
        behavior: motion ? "smooth" : "auto",
        block: "center",
      });
      target.focus({ preventScroll: true });
    },
    [motion]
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
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [inView, go]);

  const index = labels.findIndex(([key]) => key === String(stop));
  const label = labels[index]?.[1] ?? "";

  return (
    <div ref={ref} className={cn("relative", className)}>
      {children}
      <div
        data-print="hide"
        className={cn(
          "pointer-events-none sticky bottom-5 z-10 mt-[-4.5rem] hidden justify-center lg:flex",
          "transition-opacity duration-(--duration-ui)",
          inView ? "opacity-100" : "opacity-0"
        )}
      >
        <nav
          aria-label="Walk through the works"
          className="panel pointer-events-auto flex items-center gap-1 py-1 pr-1 pl-4"
        >
          <p
            aria-live="polite"
            className="mr-3 min-w-[15ch] smallcaps text-ink"
          >
            <span className="sr-only">Now at </span>
            {label}
            <span className="ml-2 text-faint" aria-hidden>
              {index + 1}/{labels.length}
            </span>
          </p>
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={index <= 0}
            aria-label="Previous station"
            aria-keyshortcuts="ArrowLeft k"
            className="press inline-grid size-11 place-items-center text-soft transition-colors duration-(--duration-ui) disabled:opacity-35 fine:hover:text-ink"
          >
            <span aria-hidden>←</span>
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            disabled={index >= labels.length - 1}
            aria-label="Next station"
            aria-keyshortcuts="ArrowRight j"
            className="press inline-grid size-11 place-items-center text-soft transition-colors duration-(--duration-ui) disabled:opacity-35 fine:hover:text-ink"
          >
            <span aria-hidden>→</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
