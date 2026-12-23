"use client";

import * as React from "react";
import { orbit } from "@/flavors/device/lib/scene/orbit";
import { select, unitStore } from "@/flavors/device/lib/unit-store";

/**
 * Binds the server-rendered program list to the unit, as its memory: the
 * selected program's row is marked, and pointing at a row with a mouse
 * tunes the unit there (focus does not: a keyboard user tabbing down the
 * list keeps the program they loaded, and a turn of the unit let go over a
 * row is not a point at it). Writes attributes only, never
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
    const rowOf = (target: EventTarget | null) =>
      target instanceof Element
        ? target.closest<HTMLElement>("[data-project]")
        : null;
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || orbit.dragging) return;
      const row = rowOf(event.target);
      // A turn of the unit let go over this row: not a hover.
      if (row && orbit.landed && row.contains(orbit.landed)) return;
      if (row?.dataset.index) select(Number(row.dataset.index));
    };
    const onOut = (event: PointerEvent) => {
      const row = rowOf(event.target);
      if (!row || !orbit.landed || !row.contains(orbit.landed)) return;
      const to = event.relatedTarget;
      if (to instanceof Node && row.contains(to)) return;
      orbit.landed = null;
    };
    list.addEventListener("pointerover", onPointer);
    list.addEventListener("pointerout", onOut);
    return () => {
      off();
      list.removeEventListener("pointerover", onPointer);
      list.removeEventListener("pointerout", onOut);
      for (const row of rows) delete row.dataset.current;
    };
  }, [listId]);
  return null;
}
