"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { carryPlate } from "@/flavors/broadside/components/run/carry";
import {
  emptyChoice,
  leaveFan,
  namedOf,
  pointAt,
  shownOf,
  stepTo,
  tapAt,
  type RunChoice,
} from "@/flavors/broadside/lib/run-pick";
import { onCanvasHolder } from "@/flavors/broadside/lib/scene/canvas-holder";
import { fanHit } from "@/flavors/broadside/lib/scene/fan";

import { usePublicPathname } from "@/lib/public-pathname";
import { clearHovered, setHovered } from "@/lib/scene/store";

/** Mouse travel (px) between press and release past which a click picks nothing. */
const CLICK_SLOP = 6;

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
 * nothing, and nothing is armed to swallow the click after it; a mouse
 * press released more than a few pixels away picks nothing either.
 * Opening a plate's sheet (the caption's link, or Enter) carries the
 * plate into it (`carryPlate`): it flies to the sheet's title panel.
 *
 * The plate under the pointer is the plate drawn there (`fanHit`): over
 * the empty corners of the fan's box nothing is picked. On the cover,
 * which has no list beside it, the fan is one tab stop: the arrow keys
 * step the lift through the run, Enter opens the plate's sheet and Escape
 * lays it back; and the plate shown is handed to the live stack.
 */
export function RunLayer() {
  const pathname = usePublicPathname();
  const router = useRouter();
  React.useEffect(() => {
    const go = (href: string) => router.push(href);
    const stops = [...document.querySelectorAll<HTMLElement>("[data-run]")].map(
      (section) => bindRun(section, go)
    );
    return () => {
      for (const stop of stops) stop();
    };
  }, [pathname, router]);
  return null;
}

function bindRun(section: HTMLElement, go: (href: string) => void): () => void {
  const fan = section.querySelector<HTMLElement>("[data-run-fan]");
  const caption = section.querySelector<HTMLElement>("[data-run-caption]");
  if (!fan) return () => {};
  const drawn = [...fan.querySelectorAll<SVGGElement>("[data-fan-i]")];
  const rows = [...section.querySelectorAll<HTMLElement>("[data-run-i]")];
  const n = drawn.length;
  if (n === 0) return () => {};
  const layer = drawn[0]?.parentNode ?? null;
  // The cover has no list: the fan is its own control and tells the stack.
  const cover = rows.length === 0;
  const itemOf = (i: number | null) => {
    if (i === null) return null;
    if (!cover) return rows[i]?.dataset.sceneItem ?? null;
    const slug = drawn[i]?.dataset.fanSlug;
    return slug ? `plate:${slug}` : null;
  };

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
    if (cover) {
      if (published) clearHovered(published);
      published = itemOf(next);
      if (published) setHovered(published);
    }
  };
  /** The cover's plate last handed to the stack. */
  let published: string | null = null;

  // The held plate is the scene's hovered item whenever no row is in hand.
  const handToScene = () => {
    const held = itemOf(choice.held);
    if (choice.pointed === null && held) setHovered(held);
  };

  /** The plate drawn under the pointer, or null over the fan's empty space. */
  const hit = (e: MouseEvent) => {
    const box = fan.getBoundingClientRect();
    if (!(box.width > 0 && box.height > 0)) return null;
    return fanHit(
      (e.clientX - box.left) / box.width,
      (e.clientY - box.top) / box.height,
      box.width / box.height,
      n,
      1,
      shown
    );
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
    choice = pointAt(choice, hit(e));
    show();
  };
  const away = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    choice = leaveFan(choice);
    show();
  };
  let downX = 0;
  let downY = 0;
  let downMouse = false;
  const press = (e: PointerEvent) => {
    downX = e.clientX;
    downY = e.clientY;
    downMouse = e.pointerType !== "touch";
  };
  const tap = (e: MouseEvent) => {
    // A mouse press dragged across the fan and released picks nothing.
    if (
      downMouse &&
      Math.hypot(e.clientX - downX, e.clientY - downY) > CLICK_SLOP
    )
      return;
    const pick = hit(e);
    if (pick === null) return;
    const was = itemOf(choice.held);
    choice = tapAt(choice, pick);
    show();
    if (cover) return;
    const now = itemOf(choice.held);
    if (now) setHovered(now);
    else if (was) clearHovered(was);
  };
  // The cover's keys: step the lift through the run, open, lay back.
  const key = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const at = shownOf(choice) ?? choice.named;
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown")
      next = at === null ? 0 : Math.min(n - 1, at + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp")
      next = at === null ? n - 1 : Math.max(0, at - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    else if (e.key === "Enter") {
      const plate = at === null ? undefined : drawn[at];
      const href = plate?.dataset.fanHref;
      if (!href) return;
      e.preventDefault();
      carryPlate(plate);
      go(href);
      return;
    } else if (e.key === "Escape") {
      if (shownOf(choice) === null) return;
      e.preventDefault();
      choice = { ...emptyChoice(), named: choice.named };
      show();
      return;
    } else return;
    e.preventDefault();
    choice = stepTo(choice, next);
    show();
  };
  const blur = () => {
    choice = leaveFan(choice);
    show();
  };
  // The caption's link is a page of this site: a client navigation.
  const open = (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
      return;
    const link =
      e.target instanceof Element
        ? e.target.closest<HTMLAnchorElement>("a.run-open")
        : null;
    const href = link?.getAttribute("href");
    if (!href) return;
    e.preventDefault();
    // The plate the caption names is carried into its sheet.
    carryPlate(said === null ? undefined : drawn[said]);
    go(href);
  };
  // A claimed canvas going back to the index takes the cover's plate with it.
  const offHolder = cover
    ? onCanvasHolder(() => {
        if (published) clearHovered(published);
        published = null;
      })
    : () => {};
  const noDrag = (e: DragEvent) => e.preventDefault();

  section.addEventListener("pointerover", enter);
  section.addEventListener("focusin", enter);
  section.addEventListener("pointerout", leave);
  section.addEventListener("focusout", leave);
  fan.addEventListener("pointermove", point);
  fan.addEventListener("pointerleave", away);
  fan.addEventListener("pointerdown", press);
  fan.addEventListener("click", tap);
  fan.addEventListener("dragstart", noDrag);
  caption?.addEventListener("click", open);
  if (cover) {
    fan.setAttribute("tabindex", "0");
    fan.setAttribute("role", "group");
    fan.setAttribute("aria-label", "The run of plates");
    fan.addEventListener("keydown", key);
    fan.addEventListener("blur", blur);
  }
  fan.setAttribute("data-bound", "");
  caption?.setAttribute("data-ready", "");
  return () => {
    offHolder();
    if (cover) {
      fan.removeAttribute("tabindex");
      fan.removeAttribute("role");
      fan.removeAttribute("aria-label");
      fan.removeEventListener("keydown", key);
      fan.removeEventListener("blur", blur);
      if (published) clearHovered(published);
    }
    caption?.removeEventListener("click", open);
    fan.removeEventListener("pointerdown", press);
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
