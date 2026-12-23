"use client";

import * as React from "react";
import {
  figureItem,
  itemFigure,
} from "@/flavors/ringdown/lib/harmonograph/board";
import {
  onPageHover,
  pageHover,
  setPageHover,
} from "@/flavors/ringdown/lib/harmonograph/hover";

const PLATE = ".rd-plate-link[data-scene-item]";

const plateOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>(PLATE) : null;

/**
 * Marks the instrument's marks for the figure the page points at
 * (`data-hover`): its figure on the card and its line in the caption. A
 * plate under the pointer or the keyboard sets it here; the projects
 * index's rows set it through the same page state, so the caption always
 * names the plate being drawn. It is the page's own state: it holds with
 * motion off, without WebGL and while the scene sleeps, and it is cleared
 * when the page goes.
 */
export function FigureHover() {
  React.useEffect(() => {
    let marked: Element[] = [];
    let current = -1;
    const mark = () => {
      const index = pageHover();
      if (index === current) return;
      current = index;
      for (const el of marked) el.removeAttribute("data-hover");
      marked =
        index >= 0
          ? [
              ...document.querySelectorAll(
                `.rd-mark[data-scene-item="${CSS.escape(figureItem(index))}"]`
              ),
            ]
          : [];
      for (const el of marked) el.setAttribute("data-hover", "");
    };
    const stop = onPageHover(mark);
    mark();
    const over = (e: Event) => {
      const id = plateOf(e.target)?.dataset.sceneItem;
      if (id) setPageHover(itemFigure(id));
    };
    const out = (e: PointerEvent | FocusEvent) => {
      const plate = plateOf(e.target);
      if (!plate) return;
      if (e.relatedTarget instanceof Node && plate.contains(e.relatedTarget))
        return;
      setPageHover(-1);
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("focusin", over);
    document.addEventListener("pointerout", out);
    document.addEventListener("focusout", out);
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("focusin", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("focusout", out);
      stop();
      setPageHover(-1);
      for (const el of marked) el.removeAttribute("data-hover");
    };
  }, []);
  return null;
}
