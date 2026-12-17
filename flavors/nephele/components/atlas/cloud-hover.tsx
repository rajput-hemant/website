"use client";

import * as React from "react";
import { itemCloud } from "@/flavors/nephele/lib/atlas/board";
import { setPageHover } from "@/flavors/nephele/lib/atlas/hover";

const PLATE = ".nf-plate-link[data-scene-item]";

const plateOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>(PLATE) : null;

/**
 * Marks the stage's marks for the plate under the pointer or the keyboard
 * (`data-hover`): its cloud in the poster, its letters, its bracket on the
 * altitude scale and its line in the caption, and tells the live sky which
 * cloud to form. It is the page's own state: it holds with motion off,
 * without WebGL and while the scene sleeps, and it is cleared when the
 * page goes, so a client-side navigation never carries a mark over.
 */
export function CloudHover() {
  React.useEffect(() => {
    let marked: Element[] = [];
    let current: string | null = null;
    const mark = (id: string | null) => {
      if (id === current) return;
      current = id;
      for (const el of marked) el.removeAttribute("data-hover");
      marked = id
        ? [
            ...document.querySelectorAll(
              `.nf-mark[data-scene-item="${CSS.escape(id)}"]`
            ),
          ]
        : [];
      for (const el of marked) el.setAttribute("data-hover", "");
      setPageHover(itemCloud(id));
    };
    const over = (e: Event) => {
      const id = plateOf(e.target)?.dataset.sceneItem;
      if (id) mark(id);
    };
    const out = (e: PointerEvent | FocusEvent) => {
      const plate = plateOf(e.target);
      if (!plate) return;
      if (e.relatedTarget instanceof Node && plate.contains(e.relatedTarget))
        return;
      mark(null);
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
      mark(null);
    };
  }, []);
  return null;
}
