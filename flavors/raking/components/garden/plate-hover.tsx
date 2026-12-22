"use client";

import * as React from "react";

const ROW = "[data-scene-item]:not(.rl-tag)";

const rowOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>(ROW) : null;

/**
 * Marks the plate's figure for the key row under the pointer or the
 * keyboard (`data-hover`). The live scene rings the stone itself, but only
 * while it is drawing; this keeps the figure in step with the key when the
 * plate shows its drawing (motion off, no WebGL) or has scrolled away and
 * the scene sleeps.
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
              `.rl-tag[data-scene-item="${CSS.escape(id)}"]`
            ),
          ]
        : [];
      for (const el of marked) el.setAttribute("data-hover", "");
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
