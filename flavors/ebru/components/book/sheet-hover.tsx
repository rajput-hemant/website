"use client";

import * as React from "react";
import { itemSheet } from "@/flavors/ebru/lib/marbling/board";
import { setPageHover } from "@/flavors/ebru/lib/marbling/hover";

const PLATE = ".eb-plate-link[data-scene-item]";

/** The newest mounted instance: only it may speak for the page. */
let owner = 0;

const plateOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>(PLATE) : null;

/**
 * Marks the stage's marks for the plate under the pointer or the keyboard
 * (`data-hover`): its ticket on the bath, its line in the caption, and
 * tells the bath (drawn or live) which sheet to show. It is the page's own
 * state: it holds with motion off, without WebGL and while the scene
 * sleeps, and it is cleared when the page goes, so a client-side
 * navigation never carries a mark over.
 */
export function SheetHover() {
  React.useEffect(() => {
    const me = ++owner;
    let marked: Element[] = [];
    let current: string | null = null;
    const mark = (id: string | null) => {
      // While a client-side navigation swaps pages both may listen for a
      // moment: the page that is going must not mark the arriving one's
      // sheets, or it would take the marks with it when it unmounts.
      if (owner !== me || id === current) return;
      current = id;
      for (const el of marked) el.removeAttribute("data-hover");
      marked = id
        ? [
            ...document.querySelectorAll(
              `.eb-mark[data-scene-item="${CSS.escape(id)}"]`
            ),
          ]
        : [];
      for (const el of marked) el.setAttribute("data-hover", "");
      setPageHover(itemSheet(id));
    };
    // A finger has no hover: a tap's pointerover, or one the browser sends
    // when the page scrolls under where the finger last was, would select
    // whatever lies there, so a touch selects by focus. Hover is heard only
    // while the last pointer that really moved was a mouse or a pen: from
    // the start where the device's main pointer hovers, and on a touch
    // first device (a tablet with a trackpad) once one moves.
    let hovering =
      typeof window.matchMedia !== "function" ||
      window.matchMedia("(hover: hover)").matches;
    const ignored = (e: Event) =>
      e instanceof PointerEvent && (!hovering || e.pointerType === "touch");
    const over = (e: Event) => {
      if (ignored(e)) return;
      const id = plateOf(e.target)?.dataset.sceneItem;
      if (id) mark(id);
    };
    const moved = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        hovering = false;
        return;
      }
      if (hovering || (e.movementX === 0 && e.movementY === 0)) return;
      hovering = true;
      over(e);
    };
    const out = (e: PointerEvent | FocusEvent) => {
      if (ignored(e)) return;
      const plate = plateOf(e.target);
      if (!plate) return;
      if (e.relatedTarget instanceof Node && plate.contains(e.relatedTarget))
        return;
      mark(null);
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("pointermove", moved, { passive: true });
    document.addEventListener("pointerdown", moved, { passive: true });
    document.addEventListener("focusin", over);
    document.addEventListener("pointerout", out);
    document.addEventListener("focusout", out);
    // A plate already under the pointer or the keyboard when the page
    // arrives (a client-side navigation lands mid-gesture).
    const already =
      plateOf(document.activeElement) ??
      (hovering ? document.querySelector<HTMLElement>(`${PLATE}:hover`) : null);
    if (already?.dataset.sceneItem) mark(already.dataset.sceneItem);
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointermove", moved);
      document.removeEventListener("pointerdown", moved);
      document.removeEventListener("focusin", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("focusout", out);
      // A page that goes after the next arrived leaves the next's marks and
      // hover be: it may have marked the same nodes while it still owned
      // the page, and the arriving page has marked them since.
      if (owner === me) {
        for (const el of marked) el.removeAttribute("data-hover");
        setPageHover(-1);
      }
      marked = [];
    };
  }, []);
  return null;
}
