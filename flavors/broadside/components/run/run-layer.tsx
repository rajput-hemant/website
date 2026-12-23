"use client";

import * as React from "react";
import {
  emptyChoice,
  leaveFan,
  namedOf,
  pointAt,
  shownOf,
  tapAt,
  type RunChoice,
} from "@/flavors/broadside/lib/run-pick";

import { usePublicPathname } from "@/lib/public-pathname";
import { clearHovered, setHovered } from "@/lib/scene/store";

/**
 * Wires every run of plates on the page after idle (About's, beside its
 * list, and the cover's, beside the name), so the fan answers everywhere,
 * not only in the live scene. A mouse pointing across the fan lifts the
 * plate under it and the caption names it; a tap or a click picks the
 * plate under it and holds it lifted (and drawn over the rest, so its
 * title reads) until the next tap, the same plate again laying it back.
 * On About, pointing at or focusing a row lifts its plate too, and the
 * held plate is handed to the 3D stack as the scene's hovered item. The
 * caption names the plate with a link to its sheet. The lift is a
 * transition on a custom property: no frame loop. There is no press to
 * keep: the fan answers clicks, so a touch drag over it scrolls and picks
 * nothing, and nothing is armed to swallow the click after it.
 */
export function RunLayer() {
  const pathname = usePublicPathname();
  React.useEffect(() => {
    const stops = [...document.querySelectorAll<HTMLElement>("[data-run]")].map(
      bindRun
    );
    return () => {
      for (const stop of stops) stop();
    };
  }, [pathname]);
  return null;
}

function bindRun(section: HTMLElement): () => void {
  const fan = section.querySelector<HTMLElement>("[data-run-fan]");
  const caption = section.querySelector<HTMLElement>("[data-run-caption]");
  if (!fan) return () => {};
  const drawn = [...fan.querySelectorAll<SVGGElement>("[data-fan-i]")];
  const rows = [...section.querySelectorAll<HTMLElement>("[data-run-i]")];
  const n = drawn.length;
  if (n === 0) return () => {};
  const layer = drawn[0]?.parentNode ?? null;
  const itemOf = (i: number | null) =>
    i === null ? null : (rows[i]?.dataset.sceneItem ?? null);

  let choice: RunChoice = emptyChoice();
  let shown: number | null = null;
  let said: number | null = null;

  const say = (i: number | null) => {
    if (!caption || i === said) return;
    said = i;
    const plate = i === null ? null : drawn[i];
    caption.replaceChildren();
    if (!plate) {
      caption.textContent = caption.dataset.idle ?? "";
      return;
    }
    const { fanN = "", fanTitle = "", fanHref } = plate.dataset;
    const tail = caption.dataset.tail ?? ", lifted out of the run.";
    caption.append(`${fanN} ${fanTitle}${tail} `);
    if (fanHref) {
      const open = document.createElement("a");
      open.href = fanHref;
      open.textContent = "Read the sheet";
      open.className = "run-open";
      caption.append(open);
    }
  };

  const show = () => {
    say(namedOf(choice));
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
  };

  // The held plate is the scene's hovered item whenever no row is in hand.
  const handToScene = () => {
    const held = itemOf(choice.held);
    if (choice.pointed === null && held) setHovered(held);
  };

  const across = (e: MouseEvent) => {
    const box = fan.getBoundingClientRect();
    return box.width > 0 ? (e.clientX - box.left) / box.width : null;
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
  // A mouse or a pen pointing across the fan; a finger only taps.
  const point = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const x = across(e);
    if (x === null) return;
    choice = pointAt(choice, x, n);
    show();
  };
  const away = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    choice = leaveFan(choice);
    show();
  };
  const tap = (e: MouseEvent) => {
    const x = across(e);
    if (x === null) return;
    const was = itemOf(choice.held);
    choice = tapAt(choice, x, n);
    show();
    const now = itemOf(choice.held);
    if (now) setHovered(now);
    else if (was) clearHovered(was);
  };
  const noDrag = (e: DragEvent) => e.preventDefault();

  section.addEventListener("pointerover", enter);
  section.addEventListener("focusin", enter);
  section.addEventListener("pointerout", leave);
  section.addEventListener("focusout", leave);
  fan.addEventListener("pointermove", point);
  fan.addEventListener("pointerleave", away);
  fan.addEventListener("click", tap);
  fan.addEventListener("dragstart", noDrag);
  fan.setAttribute("data-bound", "");
  caption?.setAttribute("data-ready", "");
  return () => {
    section.removeEventListener("pointerover", enter);
    section.removeEventListener("focusin", enter);
    section.removeEventListener("pointerout", leave);
    section.removeEventListener("focusout", leave);
    fan.removeEventListener("pointermove", point);
    fan.removeEventListener("pointerleave", away);
    fan.removeEventListener("click", tap);
    fan.removeEventListener("dragstart", noDrag);
    fan.removeAttribute("data-bound");
    caption?.removeAttribute("data-ready");
    const held = itemOf(choice.held);
    if (held) clearHovered(held);
  };
}
