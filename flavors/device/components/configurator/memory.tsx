"use client";

import * as React from "react";
import { select, unitStore } from "@/flavors/device/lib/unit-store";

/**
 * Binds the server-rendered program list to the unit, as its memory: the
 * selected program's row is marked, and pointing at a row with a mouse
 * tunes the unit there (focus does not: a keyboard user tabbing down the
 * list keeps the program they loaded). Writes attributes only, never
 * layout, and renders nothing of its own.
 */
export function ProgramMemory({ listId = "projects" }: { listId?: string }) {
  React.useEffect(() => {
    const list = document.getElementById(listId);
    if (!list) return;
    const rows = Array.from(
      list.querySelectorAll<HTMLElement>("[data-project]")
    );
    const mark = (index: number) => {
      for (const row of rows) {
        if (Number(row.dataset.index) === index) row.dataset.current = "";
        else delete row.dataset.current;
      }
    };
    mark(unitStore.getState().selected);
    const off = unitStore.subscribe((state, prev) => {
      if (state.selected !== prev.selected) mark(state.selected);
    });
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      if (!(event.target instanceof Element)) return;
      const row = event.target.closest<HTMLElement>("[data-project]");
      if (row?.dataset.index) select(Number(row.dataset.index));
    };
    list.addEventListener("pointerover", onPointer);
    return () => {
      off();
      list.removeEventListener("pointerover", onPointer);
      for (const row of rows) delete row.dataset.current;
    };
  }, [listId]);
  return null;
}
