"use client";

import * as React from "react";
import { elementItem } from "@/flavors/equipoise/lib/mobile/model";

import { clearHovered, sceneStore, setHovered } from "@/lib/scene/store";

/**
 * The checklist (the shared `ProjectList`) carries no scene items of its
 * own, so this ties its rows to the mobile: pointing at or focusing a row
 * turns that element's sheet to you, and the row of whichever sheet is
 * turned is marked `data-scene-active`. Rows are in catalogue order, the
 * order the mobile hangs them, so a row's `data-index` is its element.
 *
 * While the scene is not live (motion off, no WebGL, or after it stepped
 * down) nothing turns, but the page still answers: pointing at a row, a
 * key entry or a sheet of the drawing (`data-eq-sheet`) marks that element
 * active itself, so its wall label hangs and its row and tag light, as the
 * scene would have them.
 */
export function ListBridge() {
  React.useEffect(() => {
    const itemOf = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return null;
      const row = target.closest<HTMLElement>(
        "[data-project-list] [data-project]"
      );
      const n = Number(row?.dataset.index);
      if (row && Number.isInteger(n)) return { el: row, id: elementItem(n) };
      const sheet = target.closest<HTMLElement>("[data-eq-sheet]");
      const k = Number(sheet?.dataset.eqSheet);
      if (sheet && Number.isInteger(k))
        return { el: sheet, id: elementItem(k) };
      const item = target.closest<HTMLElement>("[data-scene-item]");
      const id = item?.dataset.sceneItem;
      return item && id?.startsWith("el:") ? { el: item, id } : null;
    };

    // Marks of our own, only while the scene is not live.
    let still: Element[] = [];
    const markStill = (id: string | null) => {
      for (const el of still) el.removeAttribute("data-scene-active");
      still = [];
      if (!id) return;
      const n = Number(id.slice(3));
      still = [
        ...document.querySelectorAll(`[data-scene-item="${CSS.escape(id)}"]`),
        ...document.querySelectorAll(
          `[data-project-list] [data-project][data-index="${n}"], [data-eq-sheet="${n}"]`
        ),
      ];
      for (const el of still) el.setAttribute("data-scene-active", "");
    };

    const over = (e: Event) => {
      const hit = itemOf(e.target);
      if (!hit) return;
      setHovered(hit.id);
      if (!sceneStore.getState().live) markStill(hit.id);
    };
    const out = (e: PointerEvent | FocusEvent) => {
      const hit = itemOf(e.target);
      if (!hit) return;
      if (e.relatedTarget instanceof Node && hit.el.contains(e.relatedTarget))
        return;
      clearHovered(hit.id);
      if (!sceneStore.getState().live) markStill(null);
    };
    let marked: HTMLElement | null = null;
    const mirror = () => {
      const { active } = sceneStore.getState();
      marked?.removeAttribute("data-scene-active");
      marked = null;
      const n = active?.startsWith("el:") ? Number(active.slice(3)) : -1;
      if (n < 0) return;
      marked = document.querySelector<HTMLElement>(
        `[data-project-list] [data-project][data-index="${n}"]`
      );
      marked?.setAttribute("data-scene-active", "");
    };
    const off = sceneStore.subscribe((s, prev) => {
      if (s.active !== prev.active) mirror();
      // The scene takes the marks over when it comes up, and leaves none.
      if (s.live !== prev.live) markStill(null);
    });
    document.addEventListener("pointerover", over);
    document.addEventListener("focusin", over);
    document.addEventListener("pointerout", out);
    document.addEventListener("focusout", out);
    return () => {
      off();
      marked?.removeAttribute("data-scene-active");
      markStill(null);
      document.removeEventListener("pointerover", over);
      document.removeEventListener("focusin", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("focusout", out);
    };
  }, []);
  return null;
}
