"use client";

import * as React from "react";
import { onScreen, plainClickWithMotion } from "@/flavors/runout/lib/carry";
import {
  clampIndex,
  FLIP_PX,
  flipsFor,
  keyTarget,
} from "@/flavors/runout/lib/crate";
import { voices } from "@/flavors/runout/lib/sound/voices";

import { isSoundOn, playVoice } from "@/lib/sound";

/** The flip's paper sound, only after a gesture, with sound on. */
function rustle() {
  if (
    isSoundOn() &&
    "userActivation" in navigator &&
    navigator.userActivation.hasBeenActive
  ) {
    playVoice(voices.sleeve);
  }
}

/**
 * Digging through the crate. It drives the server-rendered crate by its id
 * and never re-renders it: the front sleeve is one custom property,
 * `--current`, and a `data-front` mark on the sleeve and its card.
 *
 * - A pointer drag flips sleeves: down for a mouse or pen, sideways for a
 *   finger (vertical swipes still scroll the page). A sideways wheel or
 *   trackpad flips too; a plain wheel always scrolls.
 * - A click on a sleeve behind the front one brings it forward; a click on
 *   the front sleeve opens it.
 * - Keyboard focus on a sleeve's link brings it forward, and the arrow keys,
 *   Home and End move through the crate from any sleeve.
 * - The range input and the two step buttons do the same for anyone.
 * - List lays the crate out as a plain catalogue list.
 */
export function CrateDig({ id }: { id: string }) {
  React.useEffect(() => {
    const root = document.getElementById(id);
    const crate = root?.querySelector<HTMLElement>("[data-crate]");
    if (!root || !crate) return;
    const items = Array.from(
      root.querySelectorAll<HTMLElement>("li[data-project]")
    );
    const links = items.map((li) =>
      li.querySelector<HTMLAnchorElement>("a[data-project-link]")
    );
    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-card]"));
    const range = root.querySelector<HTMLInputElement>(".crate-dig input");
    const toggle = root.querySelector<HTMLButtonElement>("[data-view-toggle]");
    const count = items.length;
    const names = items.map(
      (li) => li.querySelector("[data-project-name]")?.textContent?.trim() ?? ""
    );
    // The front sleeve as served, or as a sleeve brought back from its
    // release left it (crate-return.tsx).
    let current = Math.max(
      0,
      items.findIndex((li) => li.hasAttribute("data-front"))
    );

    const listView = () => root.dataset.view === "list";

    const set = (target: number, focus = false) => {
      const next = clampIndex(target, count);
      if (next !== current) {
        current = next;
        root.style.setProperty("--current", String(next));
        items.forEach((li, i) => li.toggleAttribute("data-front", i === next));
        cards.forEach((card, i) =>
          card.toggleAttribute("data-front", i === next)
        );
        if (range) {
          range.value = String(next + 1);
          range.setAttribute(
            "aria-valuetext",
            `${next + 1} of ${count}, ${names[next] ?? ""}`
          );
        }
        rustle();
      }
      if (focus) links[next]?.focus({ preventScroll: true });
    };

    items[current]?.setAttribute("data-front", "");
    root.toggleAttribute("data-dug", true);

    // Clicks: a sleeve behind the front comes forward instead of opening.
    // `swallow` eats only the click a mouse drag ends with; a touch swipe
    // fires no click, so every new press clears it and the next tap opens.
    let swallow = false;
    const onClick = (event: MouseEvent) => {
      if (swallow) {
        swallow = false;
        event.preventDefault();
        return;
      }
      if (listView() || !(event.target instanceof Element)) return;
      const li = event.target.closest("li[data-project]");
      const i = li instanceof HTMLElement ? items.indexOf(li) : -1;
      if (i >= 0 && i !== current) {
        event.preventDefault();
        set(i);
      }
    };

    // Keyboard focus brings a sleeve to the front; a pointer's focus waits for its click.
    const onFocus = (event: FocusEvent) => {
      if (listView() || !(event.target instanceof HTMLAnchorElement)) return;
      const i = links.indexOf(event.target);
      if (i >= 0 && event.target.matches(":focus-visible")) set(i);
    };

    const onKey = (event: KeyboardEvent) => {
      if (listView() || event.altKey || event.metaKey || event.ctrlKey) return;
      const target = keyTarget(event.key, current, count);
      if (target === null) return;
      event.preventDefault();
      set(target, true);
    };

    // Drag: down for a mouse or pen, sideways for a finger. The release can
    // land anywhere, so the gesture ends on the window's pointerup or
    // pointercancel, or on a move with no button held (a release the page
    // never saw); a pointer is never left set to dig under a bare hover.
    let pointer = -1;
    let origin = 0;
    let from = 0;
    let touch = false;
    let moved = false;
    const end = () => {
      if (pointer !== -1 && crate.hasPointerCapture(pointer)) {
        crate.releasePointerCapture(pointer);
      }
      pointer = -1;
      moved = false;
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    const onDown = (event: PointerEvent) => {
      swallow = false;
      if (pointer !== -1) end();
      if (listView() || event.button !== 0) return;
      pointer = event.pointerId;
      touch = event.pointerType === "touch";
      origin = touch ? event.clientX : event.clientY;
      from = current;
      moved = false;
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      if (event.buttons === 0) {
        end();
        return;
      }
      const delta = touch ? origin - event.clientX : event.clientY - origin;
      if (!moved && Math.abs(delta) < (touch ? 10 : 6)) return;
      if (!moved) {
        moved = true;
        if (!touch) {
          try {
            crate.setPointerCapture(event.pointerId);
          } catch {
            // The pointer is already gone; its release ends the gesture.
          }
        }
      }
      set(from + flipsFor(delta, touch ? FLIP_PX * 0.8 : FLIP_PX));
    };
    // Only a mouse or pen drag ends in a click to swallow; a touch swipe
    // fires none, and a cancelled press never clicks.
    function onUp(event: PointerEvent) {
      if (event.pointerId !== pointer) return;
      if (moved && !touch && event.type === "pointerup") swallow = true;
      end();
    }
    const onDragStart = (event: DragEvent) => event.preventDefault();

    // A sideways wheel or trackpad swipe flips; a vertical one scrolls the page.
    let wheel = 0;
    const onWheel = (event: WheelEvent) => {
      if (listView() || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) {
        return;
      }
      event.preventDefault();
      wheel += event.deltaX;
      const flips = flipsFor(wheel);
      if (flips !== 0) {
        wheel -= flips * FLIP_PX;
        set(current + flips);
      }
    };

    const onRange = () => {
      if (range) set(Number(range.value) - 1);
    };

    const onControls = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const step = event.target.closest<HTMLElement>("[data-step]");
      if (step) set(current + Number(step.dataset.step));
    };

    // Opening a release carries its sleeve to the platter: the sleeve takes
    // the view-transition name of the stage's own sleeve, so the page change
    // flies it onto that sleeve (styles.css, `ro-stage`). Only for a plain
    // click that is really navigating, with motion on, and with the sleeve
    // mostly on screen: one scrolled away (a phone, with the card's pull
    // far below the crate) would fly in from off screen, over the header.
    const onCarry = (event: MouseEvent) => {
      if (!plainClickWithMotion(event) || !(event.target instanceof Element)) {
        return;
      }
      const link = event.target.closest("a.crate-pull, a[data-project-link]");
      if (!link) return;
      const li = link.closest("li[data-project]");
      const card = link.closest<HTMLElement>("[data-card]");
      const i =
        li instanceof HTMLElement
          ? items.indexOf(li)
          : card
            ? Number(card.dataset.card)
            : -1;
      const face = items[i]?.querySelector<HTMLElement>(".crate-face");
      const named = face && onScreen(face) ? face : null;
      items.forEach((item) => {
        const other = item.querySelector<HTMLElement>(".crate-face");
        if (other && other !== named) other.style.viewTransitionName = "";
      });
      if (named) named.style.viewTransitionName = "ro-stage";
    };

    const onToggle = () => {
      const list = !listView();
      root.dataset.view = list ? "list" : "crate";
      toggle?.setAttribute("aria-pressed", String(list));
    };

    crate.addEventListener("click", onClick);
    crate.addEventListener("focusin", onFocus);
    crate.addEventListener("keydown", onKey);
    crate.addEventListener("pointerdown", onDown);
    crate.addEventListener("pointermove", onMove);
    crate.addEventListener("dragstart", onDragStart);
    crate.addEventListener("wheel", onWheel, { passive: false });
    range?.addEventListener("input", onRange);
    root.addEventListener("click", onControls);
    root.addEventListener("click", onCarry);
    toggle?.addEventListener("click", onToggle);

    return () => {
      crate.removeEventListener("click", onClick);
      crate.removeEventListener("focusin", onFocus);
      crate.removeEventListener("keydown", onKey);
      crate.removeEventListener("pointerdown", onDown);
      crate.removeEventListener("pointermove", onMove);
      end();
      crate.removeEventListener("dragstart", onDragStart);
      crate.removeEventListener("wheel", onWheel);
      range?.removeEventListener("input", onRange);
      root.removeEventListener("click", onControls);
      root.removeEventListener("click", onCarry);
      toggle?.removeEventListener("click", onToggle);
      root.removeAttribute("data-dug");
    };
  }, [id]);

  return null;
}
