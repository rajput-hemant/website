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
 */
export function ListBridge() {
  React.useEffect(() => {
    const itemOf = (target: EventTarget | null) => {
      const row =
        target instanceof Element
          ? target.closest<HTMLElement>("[data-project-list] [data-project]")
          : null;
      const n = Number(row?.dataset.index);
      return row && Number.isInteger(n) ? { row, id: elementItem(n) } : null;
    };
    const over = (e: Event) => {
      const hit = itemOf(e.target);
      if (hit) setHovered(hit.id);
    };
    const out = (e: PointerEvent | FocusEvent) => {
      const hit = itemOf(e.target);
      if (!hit) return;
      if (e.relatedTarget instanceof Node && hit.row.contains(e.relatedTarget))
        return;
      clearHovered(hit.id);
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
    });
    document.addEventListener("pointerover", over);
    document.addEventListener("focusin", over);
    document.addEventListener("pointerout", out);
    document.addEventListener("focusout", out);
    return () => {
      off();
      marked?.removeAttribute("data-scene-active");
      document.removeEventListener("pointerover", over);
      document.removeEventListener("focusin", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("focusout", out);
    };
  }, []);
  return null;
}
