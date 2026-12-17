"use client";

import * as React from "react";
import { setPageHover } from "@/flavors/fiducial/lib/chamber/hover";
import { itemEvent } from "@/flavors/fiducial/lib/chamber/model";

const ROW = ".fd-key-row[data-scene-item]";

const rowOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>(ROW) : null;

/**
 * Marks the plate's annotation for the key row under the pointer or the
 * keyboard (`data-hover`), and tells the live scene which event that is.
 * It is the page's own state: it holds with motion off, without WebGL and
 * while the scene sleeps, and it is cleared when the page goes.
 */
export function PlateHover() {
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
              `.fd-mark[data-scene-item="${CSS.escape(id)}"]`
            ),
          ]
        : [];
      for (const el of marked) el.setAttribute("data-hover", "");
      setPageHover(itemEvent(id));
    };
    const over = (e: Event) => {
      const id = rowOf(e.target)?.dataset.sceneItem;
      if (id) mark(id);
    };
    const out = (e: PointerEvent | FocusEvent) => {
      const row = rowOf(e.target);
      if (!row) return;
      if (e.relatedTarget instanceof Node && row.contains(e.relatedTarget))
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
