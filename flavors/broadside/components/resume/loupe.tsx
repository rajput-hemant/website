"use client";

import * as React from "react";
import {
  downTheSheet,
  keepOnSheet,
  LOUPE_ZOOM,
  partAt,
  sayGlass,
  spotByKey,
  type Spot,
} from "@/flavors/broadside/lib/loupe";
import { scrubIntent } from "@/flavors/broadside/lib/scrub";
import { cssVars } from "@/flavors/broadside/lib/utils";

/**
 * The linen tester: a round glass on the resume sheet showing the type
 * under it at 2.5 times, with the part it is over and the size of its
 * type. The glass holds a copy of the sheet (cloned once when it binds,
 * inert and hidden from assistive tech) scaled about the glass's centre
 * and clipped to its round, so only CSS moves when it moves: no frame
 * loop, nothing at rest.
 *
 * By hand: a mouse drags the glass itself, and a click on the paper (not a
 * text selection) sets it down there. A finger taps it into place, or
 * carries it once its move is mostly sideways past 8px; a finger moving up
 * or down scrolls the page. A release anywhere, a cancel or a move with no
 * button held ends a carry; no click is swallowed and dragstart is
 * cancelled. By key the glass is one stop (a slider down the sheet): the
 * arrows move it, Page keys a fifth, Home and End to the head and foot.
 * On paper it goes.
 */
export function Loupe() {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const root = ref.current;
    const sheet = root?.parentElement;
    const zoom = root?.querySelector<HTMLElement>("[data-loupe-copy]");
    const glass = root?.querySelector<HTMLElement>("[data-loupe-glass]");
    const read = root?.querySelector<HTMLElement>("[data-loupe-read]");
    if (!root || !sheet || !zoom || !glass || !read) return;

    // The copy under the glass: every part of the sheet, inert.
    for (const child of [...sheet.children]) {
      if (child === root) continue;
      const copy = child.cloneNode(true);
      if (copy instanceof Element) {
        copy.removeAttribute("id");
        for (const el of copy.querySelectorAll("[id]"))
          el.removeAttribute("id");
      }
      zoom.appendChild(copy);
    }
    zoom.inert = true;

    const parts = () =>
      [...sheet.children]
        .filter((el) => el !== root && el instanceof HTMLElement)
        .map((el) => ({
          name:
            el.tagName === "HEADER"
              ? "the head"
              : (el.querySelector("h2")?.textContent ?? "the notes"),
          top: el instanceof HTMLElement ? el.offsetTop : 0,
        }));

    let frac = { x: 0.3, y: 0 };
    let spot: Spot = { x: 0, y: 0 };
    const radius = () => glass.offsetWidth / 2;
    const typeAt = (s: Spot) => {
      const box = sheet.getBoundingClientRect();
      const hits = document.elementsFromPoint(box.left + s.x, box.top + s.y);
      const hit = hits.find((el) => !root.contains(el) && sheet.contains(el));
      return hit ? Number.parseFloat(getComputedStyle(hit).fontSize) : 0;
    };
    const place = (next: Spot, tell: boolean) => {
      const w = sheet.clientWidth;
      const h = sheet.clientHeight;
      const r = radius();
      spot = keepOnSheet(next, w, h, r);
      frac = { x: w > 0 ? spot.x / w : 0.5, y: h > 0 ? spot.y / h : 0 };
      root.style.setProperty("--lx", `${spot.x.toFixed(1)}px`);
      root.style.setProperty("--ly", `${spot.y.toFixed(1)}px`);
      const part = partAt(parts(), spot.y);
      const down = downTheSheet(spot.y, h, r);
      read.textContent = part;
      glass.setAttribute("aria-valuenow", String(down));
      if (tell) {
        glass.setAttribute(
          "aria-valuetext",
          sayGlass(part, typeAt(spot), down)
        );
      }
    };
    const local = (e: PointerEvent): Spot => {
      const box = sheet.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };

    let press: {
      id: number;
      x: number;
      y: number;
      /** From the press to the glass's centre, so the glass never jumps under the hand. */
      dx: number;
      dy: number;
      carrying: boolean;
      /** A mouse on the glass drags it; a mouse on the paper only clicks; a finger taps or carries sideways. */
      kind: "glass" | "paper" | "touch";
    } | null = null;

    const release = () => {
      if (!press) return;
      press = null;
      root.removeAttribute("data-carrying");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      place(spot, true);
    };
    function move(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      // No button held: the release happened where no event reached us.
      if (e.buttons === 0) {
        release();
        return;
      }
      if (press.kind === "paper") return;
      if (!press.carrying) {
        const intent = scrubIntent(e.clientX - press.x, e.clientY - press.y);
        if (intent === "wait") return;
        // A finger setting off up or down is scrolling; let it.
        if (intent === "scroll" && press.kind === "touch") {
          release();
          return;
        }
        press.carrying = true;
        root?.setAttribute("data-carrying", "");
      }
      const at = local(e);
      place({ x: at.x + press.dx, y: at.y + press.dy }, false);
    }
    function up(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      const travelled = press.carrying;
      const tap =
        scrubIntent(e.clientX - press.x, e.clientY - press.y) === "wait";
      const selection = window.getSelection();
      const selecting = selection !== null && !selection.isCollapsed;
      if (!travelled && tap && !selecting) place(local(e), true);
      release();
    }
    function cancel(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      release();
    }
    const down = (e: PointerEvent) => {
      if (press || e.button !== 0) return;
      const onGlass = e.target instanceof Node && glass.contains(e.target);
      const touch = e.pointerType === "touch";
      const at = local(e);
      press = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        dx: onGlass ? spot.x - at.x : 0,
        dy: onGlass ? spot.y - at.y : 0,
        carrying: false,
        kind: touch ? "touch" : onGlass ? "glass" : "paper",
      };
      if (!touch && onGlass) {
        e.preventDefault();
        glass.focus({ preventScroll: true });
      }
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
    };
    const key = (e: KeyboardEvent) => {
      const next = spotByKey(
        spot,
        e.key,
        sheet.clientWidth,
        sheet.clientHeight
      );
      if (!next) return;
      e.preventDefault();
      place(next, true);
    };
    const noDrag = (e: DragEvent) => {
      if (press) e.preventDefault();
    };

    const sized = new ResizeObserver(() => {
      place(
        { x: frac.x * sheet.clientWidth, y: frac.y * sheet.clientHeight },
        true
      );
    });
    // Parked over the end of the name, half on the paper beside it.
    const name = sheet.querySelector("header h2");
    const startAt = (): Spot => {
      if (!name) return { x: sheet.clientWidth * 0.3, y: 0 };
      const range = document.createRange();
      range.selectNodeContents(name);
      // The name's last line, when it wraps.
      const text =
        [...range.getClientRects()].at(-1) ?? range.getBoundingClientRect();
      const box = sheet.getBoundingClientRect();
      return {
        x: text.right - box.left - radius() * 0.5,
        y: text.top - box.top + text.height / 2,
      };
    };
    root.setAttribute("data-bound", "");
    place(startAt(), true);
    sized.observe(sheet);
    sheet.addEventListener("pointerdown", down);
    sheet.addEventListener("dragstart", noDrag);
    glass.addEventListener("keydown", key);
    return () => {
      release();
      sized.disconnect();
      sheet.removeEventListener("pointerdown", down);
      sheet.removeEventListener("dragstart", noDrag);
      glass.removeEventListener("keydown", key);
      root.removeAttribute("data-bound");
      zoom.replaceChildren();
    };
  }, []);

  return (
    <div
      ref={ref}
      data-print="hide"
      className="loupe"
      style={cssVars({ "--lz": String(LOUPE_ZOOM) })}
    >
      <div aria-hidden className="loupe-lens">
        <div
          data-loupe-copy
          className="loupe-copy grid gap-8 px-5 py-8 sm:px-12 sm:py-12"
        />
      </div>
      <div
        data-loupe-glass
        data-cursor="Drag the glass"
        role="slider"
        tabIndex={0}
        aria-label="Linen tester: read the sheet under the glass"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        className="loupe-glass"
      >
        <span aria-hidden data-loupe-read className="loupe-read" />
      </div>
    </div>
  );
}
