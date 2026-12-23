"use client";

import * as React from "react";
import {
  shownOf,
  tapAt,
  type RunChoice,
} from "@/flavors/broadside/lib/run-pick";

import { usePublicPathname } from "@/lib/public-pathname";
import { clearHovered, setHovered } from "@/lib/scene/store";

/**
 * Wires the run (About) after idle, so the fan answers everywhere, not
 * only in the live scene: pointing at or focusing a row lifts its plate
 * out of the drawn fan too, and a tap or a click on the fan picks the
 * plate under it and holds it lifted (and drawn over the rest, so its
 * title reads) until the next tap; the same plate again lays it back. The
 * held plate is handed to the 3D stack as the scene's hovered item, and
 * the caption under the fan names it with a link to its sheet. The lift
 * is a transition on a custom property: no frame loop.
 */
export function RunLayer() {
  const pathname = usePublicPathname();
  React.useEffect(() => {
    const section = document.querySelector<HTMLElement>("[data-run]");
    const fan = section?.querySelector<HTMLElement>("[data-run-fan]");
    const caption = section?.querySelector<HTMLElement>("[data-run-caption]");
    if (!section || !fan) return;
    const rows = [...section.querySelectorAll<HTMLElement>("[data-run-i]")];
    const n = rows.length;
    if (n === 0) return;
    const drawn = [...fan.querySelectorAll<SVGGElement>("[data-fan-i]")];
    const layer = drawn[0]?.parentNode ?? null;
    const itemOf = (i: number | null) =>
      i === null ? null : (rows[i]?.dataset.sceneItem ?? null);

    let choice: RunChoice = { held: null, pointed: null };
    let shown: number | null = null;

    const say = (i: number | null) => {
      if (!caption) return;
      const row = i === null ? null : rows[i];
      const link = row?.querySelector<HTMLAnchorElement>("a[href]");
      const number = row?.querySelector("[data-run-n]")?.textContent ?? "";
      const title = row?.querySelector("[data-run-title]")?.textContent ?? "";
      caption.replaceChildren();
      if (!row) {
        caption.textContent = caption.dataset.idle ?? "";
        return;
      }
      caption.append(`${number} ${title}, lifted out of the run. `);
      if (link) {
        const open = document.createElement("a");
        open.href = link.href;
        open.textContent = "Read the sheet";
        open.className = "run-open";
        caption.append(open);
      }
    };

    const show = () => {
      const next = shownOf(choice);
      if (next === shown) return;
      shown = next;
      for (const g of drawn)
        g.style.setProperty(
          "--lift",
          g.dataset.fanI === String(next) ? "1" : "0"
        );
      // The lifted plate is drawn over the rest, so its title shows whole.
      if (layer) {
        for (const g of drawn) layer.appendChild(g);
        const top = next === null ? null : drawn[next];
        if (top) layer.appendChild(top);
      }
      for (const [i, row] of rows.entries())
        row.toggleAttribute("data-run-shown", i === next);
      say(choice.held);
    };

    // The held plate is the scene's hovered item whenever no row is in hand.
    const handToScene = () => {
      const held = itemOf(choice.held);
      if (choice.pointed === null && held) setHovered(held);
    };

    const rowOf = (target: EventTarget | null) =>
      target instanceof Element
        ? target.closest<HTMLElement>("[data-run-i]")
        : null;
    const enter = (e: Event) => {
      const row = rowOf(e.target);
      if (!row) return;
      choice = { ...choice, pointed: Number(row.dataset.runI) };
      show();
    };
    const leave = (e: PointerEvent | FocusEvent) => {
      const row = rowOf(e.target);
      if (!row) return;
      if (e.relatedTarget instanceof Node && row.contains(e.relatedTarget))
        return;
      choice = { ...choice, pointed: null };
      show();
      // After the page's own hover hand-off has cleared the row.
      queueMicrotask(handToScene);
    };
    const tap = (e: MouseEvent) => {
      const box = fan.getBoundingClientRect();
      if (box.width <= 0) return;
      const was = itemOf(choice.held);
      choice = tapAt(choice, (e.clientX - box.left) / box.width, n);
      show();
      const now = itemOf(choice.held);
      if (now) setHovered(now);
      else if (was) clearHovered(was);
    };

    section.addEventListener("pointerover", enter);
    section.addEventListener("focusin", enter);
    section.addEventListener("pointerout", leave);
    section.addEventListener("focusout", leave);
    fan.addEventListener("click", tap);
    fan.setAttribute("data-bound", "");
    if (caption) caption.hidden = false;
    return () => {
      section.removeEventListener("pointerover", enter);
      section.removeEventListener("focusin", enter);
      section.removeEventListener("pointerout", leave);
      section.removeEventListener("focusout", leave);
      fan.removeEventListener("click", tap);
      fan.removeAttribute("data-bound");
      const held = itemOf(choice.held);
      if (held) clearHovered(held);
    };
  }, [pathname]);
  return null;
}
