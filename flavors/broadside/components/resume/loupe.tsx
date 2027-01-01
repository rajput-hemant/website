"use client";

import * as React from "react";
import {
  downTheSheet,
  keepOnSheet,
  LOUPE_ZOOM,
  partAt,
  rimOf,
  sayGlass,
  spotByKey,
  type Spot,
} from "@/flavors/broadside/lib/loupe";
import { scrubIntent } from "@/flavors/broadside/lib/scrub";
import { cssVars } from "@/flavors/broadside/lib/utils";

/** The rim's slug over the printer's control strip. */
const STRIP_SLUG = "Control strip · C M Y K · Screen 5 to 100";
/** Where the glass may park across the strip (`ControlStrip`): its four solids, its halftone, its right-hand target. */
const STRIP_RESTS = [37 / 216, 127 / 216, 210 / 216];

/**
 * The linen tester: a round glass on the resume sheet showing the type
 * under it at 2.5 times, with the part it is over, and on its rim the
 * face, size in points, weight and width of the type under its centre,
 * as a compositor's slug. Under the glass the press shows what the eye
 * misses at reading size: the ink spreading a hair into the paper and the
 * paper's own weave, ruled as a linen tester counts threads. Under the
 * imprint the printer's control strip (`ControlStrip`) is a hairline at
 * reading size; under the glass its targets, solids and halftone dots
 * resolve, and the rim names the marks. The glass holds a copy of the sheet (cloned once when it binds,
 * inert and hidden from assistive tech) scaled about the glass's centre
 * and clipped to its round, so only CSS moves when it moves: no frame
 * loop, nothing at rest.
 *
 * At rest it is parked small on the control strip, where it covers the
 * fewest lines of type (at a desk its solids, on a phone its right-hand
 * target, clear of the contact lines), so the lines a reader wants first
 * are not hidden before they ask for the glass; picked up,
 * focused or set down anywhere it grows to its full size (`data-lifted`)
 * and stays so.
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
  const id = React.useId().replace(/:/g, "");

  React.useEffect(() => {
    const root = ref.current;
    const sheet = root?.parentElement;
    const zoom = root?.querySelector<HTMLElement>("[data-loupe-copy]");
    const glass = root?.querySelector<HTMLElement>("[data-loupe-glass]");
    const read = root?.querySelector<HTMLElement>("[data-loupe-read]");
    const rim = root?.querySelector<SVGTextPathElement>("[data-loupe-rim]");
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
    // The type under the glass's centre, as the page sets it: the element
    // whose text stands there (by its line boxes, so the sheet need not be
    // scrolled into view), none on blank paper.
    const textAt = (x: number, y: number) => {
      // Text only, and never the glass's own copy of the sheet.
      const walker = document.createTreeWalker(
        sheet,
        NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
        (node) =>
          node === root
            ? NodeFilter.FILTER_REJECT
            : node instanceof Text
              ? NodeFilter.FILTER_ACCEPT
              : NodeFilter.FILTER_SKIP
      );
      const range = document.createRange();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!el || !node.textContent?.trim()) continue;
        range.selectNodeContents(node);
        for (const r of range.getClientRects())
          if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom)
            return el;
      }
      return null;
    };
    const typeAt = (s: Spot) => {
      const box = sheet.getBoundingClientRect();
      const hit = textAt(box.left + s.x, box.top + s.y);
      if (!hit) return { family: "", px: 0, weight: "", stretch: "" };
      const style = getComputedStyle(hit);
      return {
        family: style.fontFamily,
        px: Number.parseFloat(style.fontSize),
        weight: style.fontWeight,
        stretch: style.fontStretch,
      };
    };
    // Over the printer's control strip the rim names the marks, not a face.
    const strip = sheet.querySelector(".control-strip");
    const onStrip = (s: Spot) => {
      if (!strip) return false;
      const box = sheet.getBoundingClientRect();
      const r = strip.getBoundingClientRect();
      const x = box.left + s.x;
      const y = box.top + s.y;
      return x >= r.left && x <= r.right && y >= r.top - 4 && y <= r.bottom + 4;
    };
    // Parked small until a reader takes it up; then full size for good.
    let lifted = false;
    const lift = () => {
      if (lifted) return;
      lifted = true;
      root.setAttribute("data-lifted", "");
      place(spot, false);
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
      // The rim reads the face under the centre, as a compositor's slug.
      const type = typeAt(spot);
      const slug = onStrip(spot) ? STRIP_SLUG : rimOf(type);
      if (rim && rim.textContent !== slug) rim.textContent = slug;
      if (tell) {
        glass.setAttribute(
          "aria-valuetext",
          `${sayGlass(part, type.px, down)}${slug ? `; ${slug}` : ""}`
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
        lift();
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
      if (!travelled && tap && !selecting) {
        lift();
        place(local(e), true);
      }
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
      lift();
      place(next, true);
    };
    const noDrag = (e: DragEvent) => {
      if (press) e.preventDefault();
    };

    const sized = new ResizeObserver(() => {
      place(
        lifted
          ? { x: frac.x * sheet.clientWidth, y: frac.y * sheet.clientHeight }
          : startAt(),
        true
      );
    });
    // Parked on the control strip, where it covers the least type (a
    // contact line or a title counting four times a line of prose): over
    // its four solids, its halftone or its right-hand target,
    // level with its foot or its middle (the foot first, a few pixels
    // further from the contact lines; the solids first). Without a strip
    // (none on paper), the sheet's top right.
    const startAt = (): Spot => {
      const drawn = strip?.getBoundingClientRect();
      if (!drawn || drawn.width === 0) return { x: sheet.clientWidth, y: 0 };
      const box = sheet.getBoundingClientRect();
      const r = radius();
      const lines = linesNear(drawn.top - r, drawn.bottom + r);
      let best = { x: 0, y: 0 };
      let fewest = Infinity;
      for (const y of [drawn.bottom, drawn.top + drawn.height / 2])
        for (const along of STRIP_RESTS) {
          const x = drawn.left + drawn.width * along;
          let covered = 0;
          for (const { box: q, weight } of lines) {
            const nx = Math.max(q.left, Math.min(x, q.right));
            const ny = Math.max(q.top, Math.min(y, q.bottom));
            if ((nx - x) ** 2 + (ny - y) ** 2 < r * r) covered += weight;
          }
          if (covered < fewest) {
            fewest = covered;
            best = { x, y };
          }
        }
      return { x: best.x - box.left, y: best.y - box.top };
    };
    // The boxes of the sheet's lines of type between `top` and `bottom`
    // (viewport px), a contact line, link or title weighing four: never the
    // glass's own copy, nor the strip's marks.
    const linesNear = (top: number, bottom: number) => {
      const found: { box: DOMRect; weight: number }[] = [];
      const walker = document.createTreeWalker(
        sheet,
        NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
        (node) =>
          node === root || node === strip
            ? NodeFilter.FILTER_REJECT
            : node instanceof Text
              ? NodeFilter.FILTER_ACCEPT
              : NodeFilter.FILTER_SKIP
      );
      const range = document.createRange();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent?.trim()) continue;
        const weight = node.parentElement?.closest("li, a, h2, h3") ? 4 : 1;
        range.selectNodeContents(node);
        for (const q of range.getClientRects())
          if (q.bottom > top && q.top < bottom) found.push({ box: q, weight });
      }
      return found;
    };
    root.setAttribute("data-bound", "");
    place(startAt(), true);
    sized.observe(sheet);
    sheet.addEventListener("pointerdown", down);
    sheet.addEventListener("dragstart", noDrag);
    glass.addEventListener("keydown", key);
    glass.addEventListener("focus", lift);
    return () => {
      release();
      sized.disconnect();
      sheet.removeEventListener("pointerdown", down);
      sheet.removeEventListener("dragstart", noDrag);
      glass.removeEventListener("keydown", key);
      glass.removeEventListener("focus", lift);
      root.removeAttribute("data-bound");
      root.removeAttribute("data-lifted");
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
        role="slider"
        tabIndex={0}
        aria-label="Linen tester: read the sheet under the glass"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        className="loupe-glass"
      >
        {/* The rim: a scale for counting the weave, and the face's slug. */}
        <svg aria-hidden viewBox="0 0 100 100" className="loupe-rim">
          <defs>
            <path
              id={`${id}-rim`}
              d="M 50 50 m -45.6 0 a 45.6 45.6 0 1 1 91.2 0 a 45.6 45.6 0 1 1 -91.2 0"
            />
          </defs>
          <circle cx="50" cy="50" r="45.6" className="loupe-band" />
          {Array.from({ length: 24 }, (_, k) => (
            <line
              key={k}
              x1="50"
              y1={k % 6 === 0 ? 8 : 8.6}
              x2="50"
              y2="10"
              transform={`rotate(${k * 15} 50 50)`}
              className="loupe-tick"
            />
          ))}
          <text className="loupe-slug">
            <textPath
              href={`#${id}-rim`}
              startOffset="25%"
              textAnchor="middle"
              data-loupe-rim
            />
          </text>
        </svg>
        <span aria-hidden data-loupe-read className="loupe-read" />
      </div>
    </div>
  );
}
