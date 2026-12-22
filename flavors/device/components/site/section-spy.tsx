"use client";

import * as React from "react";

import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

/**
 * Marks which of a page's sections is being read: the section itself and
 * every element pointing at it (`data-spy="<id>"`, such as its bar on a
 * chart) get `data-current`. Attributes only, so it never moves layout and
 * a still page does nothing.
 */
export function SectionSpy({
  ids,
  line = 0.4,
}: {
  ids: readonly string[];
  line?: number;
}) {
  const { current } = useSectionProgress(ids, { line });
  React.useEffect(() => {
    for (const id of ids) {
      const on = id === current;
      const targets = [
        document.getElementById(id),
        ...document.querySelectorAll<HTMLElement>(
          `[data-spy="${CSS.escape(id)}"]`
        ),
      ];
      for (const el of targets) {
        if (!el) continue;
        if (on) el.dataset.current = "";
        else delete el.dataset.current;
      }
    }
  }, [current, ids]);
  return null;
}
