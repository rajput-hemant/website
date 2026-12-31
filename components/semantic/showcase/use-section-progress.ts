"use client";

import * as React from "react";

export type SectionProgress = {
  /** Id of the section that holds the activation line, or the first one before any does. */
  current: string | null;
  /** Its position in `ids`, or -1 when there are none. */
  index: number;
  /** 0 to 1 through the current section, in steps of 1 / `steps`. */
  progress: number;
  /** 0 to 1 through all of them: (index + progress) / count. */
  overall: number;
};

export type SectionProgressOptions = {
  /** Where the activation line sits, as a fraction of the viewport height from the top. 0.35 by default. */
  line?: number | undefined;
  /** How finely progress is reported: one update per 1 / steps of a section. 20 by default. */
  steps?: number | undefined;
};

const EMPTY: SectionProgress = {
  current: null,
  index: -1,
  progress: 0,
  overall: 0,
};

/**
 * Which of a page's sections is current and how far through it the reader
 * is. An IntersectionObserver keeps the set of sections near the viewport;
 * a passive scroll listener, coalesced to one read per frame and only while
 * some section is near, measures just those, and state changes only when a
 * reported value does (progress moves in steps of 1 / `steps`). Nothing runs
 * while the page is still. Pass the section element ids in document order.
 * For continuous scroll-linked visuals, pair it with a CSS scroll-driven
 * animation (`animation-timeline: view()`).
 */
export function useSectionProgress(
  ids: readonly string[],
  { line = 0.35, steps = 20 }: SectionProgressOptions = {}
): SectionProgress {
  const [state, setState] = React.useState<SectionProgress>(EMPTY);
  const key = ids.join("\u0000");

  React.useEffect(() => {
    const list = key ? key.split("\u0000") : [];
    if (list.length === 0 || typeof IntersectionObserver === "undefined") {
      return;
    }
    const elements = list.map((id) => document.getElementById(id));
    const near = new Uint8Array(list.length);
    const indexOf = new Map<Element, number>();
    elements.forEach((el, i) => {
      if (el) indexOf.set(el, i);
    });
    let frame = 0;
    let nearCount = 0;
    let lastIndex = 0;

    const measure = () => {
      frame = 0;
      const at = window.innerHeight * line;
      let index = -1;
      let progressRaw = 0;
      for (let i = 0; i < list.length; i++) {
        const el = elements[i];
        if (!el || !near[i]) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= at) {
          index = i;
          progressRaw = rect.height > 0 ? (at - rect.top) / rect.height : 1;
        }
      }
      // Nothing near has reached the line: keep the last section (scrolled
      // past) or the first (not reached yet).
      if (index === -1) {
        const firstNear = near.indexOf(1);
        index = firstNear === 0 ? 0 : firstNear > 0 ? firstNear - 1 : lastIndex;
        progressRaw = firstNear > 0 ? 1 : 0;
      }
      lastIndex = index;
      const progress =
        Math.round(Math.min(1, Math.max(0, progressRaw)) * steps) / steps;
      const current = list[index] ?? null;
      setState((prev) =>
        prev.current === current && prev.progress === progress
          ? prev
          : {
              current,
              index,
              progress,
              overall: (index + progress) / list.length,
            }
      );
    };
    const schedule = () => {
      if (frame === 0 && nearCount > 0) frame = requestAnimationFrame(measure);
    };

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const i = indexOf.get(entry.target);
        if (i === undefined) continue;
        const was = near[i] === 1;
        near[i] = entry.isIntersecting ? 1 : 0;
        if (was !== entry.isIntersecting)
          nearCount += entry.isIntersecting ? 1 : -1;
      }
      if (frame === 0) frame = requestAnimationFrame(measure);
    });
    for (const el of elements) if (el) observer.observe(el);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame !== 0) cancelAnimationFrame(frame);
    };
  }, [key, line, steps]);

  return state;
}
