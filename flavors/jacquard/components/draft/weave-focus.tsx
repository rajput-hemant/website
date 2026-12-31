"use client";

import * as React from "react";
import {
  endText,
  pinFrom,
  pinKey,
  raises,
  readout,
  sameFocus,
  sceneId,
  type DraftSummary,
  type Focus,
} from "@/flavors/jacquard/lib/focus";

import { clearHovered, setHovered } from "@/lib/scene/store";

const SOURCE = "[data-weave-pick], [data-weave-end]";

/**
 * The kept pick, by project name, for the whole visit: client navigation
 * unmounts the page script, and coming back (or to another page with a
 * pick button for the same project) finds it kept. Session storage carries
 * it over a reload; without storage it lasts the page's life.
 */
const PIN_KEY = "hr.jq.pin";
let keptPin: string | null = null;

function readPin(): string | null {
  if (keptPin) return keptPin;
  try {
    return window.sessionStorage.getItem(PIN_KEY);
  } catch {
    return null;
  }
}

function writePin(key: string | null) {
  keptPin = key;
  try {
    if (key) window.sessionStorage.setItem(PIN_KEY, key);
    else window.sessionStorage.removeItem(PIN_KEY);
  } catch {
    // Storage blocked: the module copy still carries it between pages.
  }
}
const SHUTTLE_MS = 280;

const num = (value: string | undefined) => {
  const n = Number(value);
  return Number.isInteger(n) ? n : -1;
};

function focusOf(el: Element | null): Focus {
  const source = el?.closest<HTMLElement>(SOURCE);
  if (!source) return null;
  const pick = num(source.dataset.weavePick);
  if (pick >= 0) return { type: "pick", i: pick };
  const end = num(source.dataset.weaveEnd);
  return end >= 0 ? { type: "end", i: end } : null;
}

/**
 * The page script for the draft and the swatches (no markup of its own).
 * Pointing at a pick or a thread, in the draft or on a swatch's materials,
 * re-weaves the drawdown around it: its ends take their yarn, shared ends
 * light in other picks, a shuttle crosses the row, and the cloth re-dyes.
 * Clicking a pick keeps it in focus. Keyboard focus does the same without
 * the shuttle.
 */
export function WeaveFocus({ summary }: { summary: DraftSummary }) {
  React.useEffect(() => {
    let current: Focus = null;
    let pinned: Focus = null;

    const apply = (next: Focus, pointer: boolean) => {
      if (sameFocus(current, next)) return;
      const previous = sceneId(current);
      current = next;
      const pick = next?.type === "pick" ? next.i : -1;
      const end = next?.type === "end" ? next.i : -1;

      for (const draft of document.querySelectorAll<HTMLElement>(".draft")) {
        draft.toggleAttribute("data-focus", !!next);
        for (const el of draft.querySelectorAll<SVGElement>("[data-e]")) {
          const e = num(el.dataset.e);
          const p = num(el.dataset.p);
          const up = raises(summary, next, e);
          if (el.classList.contains("cell")) {
            el.classList.toggle("on", pick >= 0 ? p === pick : e === end);
            el.classList.toggle("rel", pick >= 0 && p !== pick && up);
          } else {
            el.classList.toggle("on", up);
          }
        }
        for (const row of draft.querySelectorAll<SVGElement>(".row")) {
          row.classList.toggle("on", num(row.dataset.p) === pick);
        }
        for (const button of draft.querySelectorAll<HTMLElement>(
          "[data-weave-pick]"
        )) {
          const isButton = button instanceof HTMLButtonElement;
          const j = num(button.dataset.weavePick);
          const on =
            j === pick ||
            (end >= 0 && (summary.picks[j]?.ends.includes(end) ?? false));
          button.toggleAttribute("data-on", on);
          if (isButton)
            button.setAttribute(
              "aria-pressed",
              String(pinned?.type === "pick" && pinned.i === j)
            );
        }
        // The warp-end slider follows the thread in focus, however it was chosen.
        const slider = draft.querySelector<HTMLElement>("[data-end-slider]");
        if (slider && end >= 0 && num(slider.dataset.weaveEnd) !== end) {
          slider.dataset.weaveEnd = String(end);
          slider.setAttribute("aria-valuenow", String(end + 1));
          slider.setAttribute("aria-valuetext", endText(summary, end));
        }
        const line = draft.querySelector<HTMLElement>("[data-draft-readout]");
        if (line)
          line.textContent = readout(summary, next) ?? line.dataset.rest ?? "";
        const tip = draft.querySelector<HTMLElement>("[data-draft-tip]");
        if (tip) tip.textContent = readout(summary, next) ?? "";

        const shuttle = draft.querySelector<SVGRectElement>(".shuttle");
        if (
          shuttle &&
          pointer &&
          pick >= 0 &&
          document.documentElement.dataset.motion === "on"
        ) {
          shuttle.setAttribute(
            "y",
            String(
              Number(shuttle.dataset.top) +
                (pick + 0.5) * Number(shuttle.dataset.pick) -
                0.15
            )
          );
          shuttle.animate(
            [
              { transform: "translateX(0)", opacity: 1 },
              {
                transform: `translateX(${summary.ends.length + 2}px)`,
                opacity: 1,
              },
            ],
            { duration: SHUTTLE_MS, easing: "cubic-bezier(0.6, 0, 0.25, 1)" }
          );
        }
      }

      for (const swatch of document.querySelectorAll<HTMLElement>(".swatch")) {
        const has = end >= 0 && !!swatch.querySelector(`.end[data-e="${end}"]`);
        swatch.toggleAttribute("data-focus", has);
        for (const path of swatch.querySelectorAll<SVGElement>(".end")) {
          path.classList.toggle("on", has && num(path.dataset.e) === end);
        }
      }

      const id = sceneId(next);
      if (id) setHovered(id);
      else if (previous) clearHovered(previous);
    };

    const over = (event: Event) => {
      const next = focusOf(
        event.target instanceof Element ? event.target : null
      );
      if (next) apply(next, event.type === "pointerover");
    };
    const out = (event: PointerEvent | FocusEvent) => {
      // A finger has no hover: what it chose stays until it chooses again.
      if (event instanceof PointerEvent && event.pointerType === "touch")
        return;
      const from =
        event.target instanceof Element ? event.target.closest(SOURCE) : null;
      if (!from) return;
      if (
        event.relatedTarget instanceof Node &&
        from.contains(event.relatedTarget)
      )
        return;
      apply(
        focusOf(
          event.relatedTarget instanceof Element ? event.relatedTarget : null
        ) ?? pinned,
        false
      );
    };
    const click = (event: MouseEvent) => {
      const button =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>("button[data-weave-pick]")
          : null;
      if (!button) return;
      const next = focusOf(button);
      pinned = sameFocus(pinned, next) ? null : next;
      writePin(pinKey(summary, pinned));
      current = null;
      apply(pinned ?? next, false);
    };
    /** What a point on the draft points at: a warp end in the threading, or a pick. */
    const pointAt = (
      grid: SVGSVGElement,
      clientX: number,
      clientY: number
    ): Focus => {
      const r = grid.getBoundingClientRect();
      const cols = num(grid.dataset.cols);
      const rows = Number(grid.dataset.rows);
      const top = num(grid.dataset.picksAt);
      const tall = Number(grid.dataset.pick);
      const x = Math.min(
        cols - 1,
        Math.max(0, Math.floor(((clientX - r.left) / r.width) * cols))
      );
      const y = ((clientY - r.top) / r.height) * rows;
      const pick = Math.floor((y - top) / tall);
      const shafts = num(grid.dataset.shafts);
      if (y >= 1 && y < 1 + shafts) return { type: "end", i: x };
      if (pick >= 0 && pick < summary.picks.length)
        return { type: "pick", i: pick };
      return null;
    };
    const gridOf = (target: EventTarget | null) =>
      target instanceof Element
        ? target.closest<SVGSVGElement>("[data-draft-grid]")
        : null;

    // A finger on the draft: a tap chooses the thread or pick under it, a
    // sideways drag runs along the threads, and an upright swipe scrolls
    // the page and chooses nothing (the grid is pan-y).
    let press: {
      id: number;
      grid: SVGSVGElement;
      x: number;
      y: number;
      mode: "wait" | "scrub" | "scroll";
    } | null = null;
    // The tip under the grid shows while a finger chooses, and for a moment
    // after it lifts; a scroll swipe hides it at once.
    let tipTimer = 0;
    const tipOf = (grid: SVGSVGElement) =>
      grid.closest(".draft")?.querySelector<HTMLElement>("[data-draft-tip]");
    const showTip = (grid: SVGSVGElement, on: boolean) => {
      const tip = tipOf(grid);
      if (!tip) return;
      window.clearTimeout(tipTimer);
      if (on && tip.textContent) tip.dataset.show = "";
      else delete tip.dataset.show;
    };
    const endPress = () => {
      if (press) {
        const tip = tipOf(press.grid);
        window.clearTimeout(tipTimer);
        if (tip)
          tipTimer = window.setTimeout(() => {
            delete tip.dataset.show;
          }, 1600);
      }
      press = null;
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        if (!press || event.pointerId !== press.id) return;
        if (event.buttons === 0) {
          endPress();
          return;
        }
        const dx = event.clientX - press.x;
        const dy = event.clientY - press.y;
        if (press.mode === "wait") {
          if (Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx)) {
            press.mode = "scroll";
            showTip(press.grid, false);
          } else if (Math.abs(dx) > 8) press.mode = "scrub";
        }
        if (press.mode !== "scrub") return;
        const at = pointAt(press.grid, event.clientX, press.y);
        if (at?.type === "end") apply(at, true);
        showTip(press.grid, true);
        return;
      }
      const grid = gridOf(event.target);
      if (!grid) return;
      const at = pointAt(grid, event.clientX, event.clientY);
      if (at) apply(at, true);
    };
    const down = (event: PointerEvent) => {
      if (event.pointerType !== "touch") {
        move(event);
        return;
      }
      // A finger set down off the draft and off every pick or thread lets
      // go of what it chose.
      const on =
        event.target instanceof Element &&
        event.target.closest(`.draft, ${SOURCE}`);
      if (!on) apply(pinned, false);
      const grid = gridOf(event.target);
      press = grid
        ? {
            id: event.pointerId,
            grid,
            x: event.clientX,
            y: event.clientY,
            mode: "wait",
          }
        : null;
    };
    const up = (event: PointerEvent) => {
      if (!press || event.pointerId !== press.id) return;
      if (press.mode === "wait") {
        const at = pointAt(press.grid, event.clientX, event.clientY);
        if (at) apply(at, true);
        showTip(press.grid, !!at);
      }
      endPress();
    };
    const leave = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      if (
        event.target instanceof Element &&
        event.target.matches("[data-draft-grid]")
      ) {
        apply(pinned, false);
      }
    };

    // The warp-end slider: the keyboard's way to point at a thread. Arrows
    // move along the ends; Escape lets go of a kept pick and the focus.
    const key = (event: KeyboardEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (event.key === "Escape") {
        if (pinned && target?.closest(".draft")) {
          pinned = null;
          writePin(null);
          current = null;
          apply(focusOf(target), false);
          event.preventDefault();
        }
        return;
      }
      const slider = target?.closest<HTMLElement>("[data-end-slider]");
      if (!slider) return;
      const n = summary.ends.length;
      const at = num(slider.dataset.weaveEnd);
      const step: Record<string, number> = {
        ArrowRight: 1,
        ArrowUp: 1,
        ArrowLeft: -1,
        ArrowDown: -1,
        PageUp: 5,
        PageDown: -5,
      };
      let next = at;
      if (event.key === "Home") next = 0;
      else if (event.key === "End") next = n - 1;
      else if (event.key in step) next = at + (step[event.key] ?? 0);
      else return;
      event.preventDefault();
      next = Math.min(n - 1, Math.max(0, next));
      slider.dataset.weaveEnd = String(next);
      slider.setAttribute("aria-valuenow", String(next + 1));
      slider.setAttribute("aria-valuetext", endText(summary, next));
      apply({ type: "end", i: next }, false);
    };

    // A pick kept on an earlier page, if this page can show it kept.
    if (document.querySelector("button[data-weave-pick]")) {
      pinned = pinFrom(summary, readPin());
      if (pinned) apply(pinned, false);
    }

    document.addEventListener("keydown", key);
    document.addEventListener("pointerover", over);
    document.addEventListener("focusin", over);
    document.addEventListener("pointerout", out);
    document.addEventListener("focusout", out);
    document.addEventListener("click", click);
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", endPress);
    document.addEventListener("pointerleave", leave, true);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerover", over);
      document.removeEventListener("focusin", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("focusout", out);
      document.removeEventListener("click", click);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", endPress);
      document.removeEventListener("pointerleave", leave, true);
      window.clearTimeout(tipTimer);
      const id = sceneId(current);
      if (id) clearHovered(id);
    };
  }, [summary]);

  return null;
}
