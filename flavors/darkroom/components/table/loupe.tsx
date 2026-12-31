"use client";

import * as React from "react";
import Link from "next/link";
import {
  readMarks,
  serverMarks,
  subscribeMarks,
  toggleMark,
  writeMarks,
} from "@/flavors/darkroom/lib/marks";
import { cn } from "@/flavors/darkroom/lib/utils";

import { pad2 } from "@/lib/pad2";
import { forwardTypes } from "@/lib/showcase/view-transition";
import { projectHref } from "@/components/semantic/showcase/project-list";
import { useCoarsePointer } from "@/components/semantic/use-media-query";

export type LoupeFrame = {
  slug: string;
  n: number;
  name: string;
  tagline: string;
  year: number | null;
  word: string;
  meaning: string;
  stack: readonly string[];
  /** A select: marked on the sheet as one to keep. */
  select: boolean;
};

/** How much the loupe magnifies. */
const POWER = 2.4;

const clampTo = (v: number, min: number, max: number) =>
  max < min ? (min + max) / 2 : Math.min(max, Math.max(min, v));

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/**
 * The loupe over the contact sheet. A copy of the sheet, magnified about the
 * loupe's centre and clipped to a circle, rides over the real one, so what
 * you see through the glass is the sheet itself, not a picture of it (the
 * copy is inert and hidden from assistive tech). It follows a fine pointer,
 * jumps to the frame keyboard focus is on, and on touch becomes a mode you
 * switch on: then a drag on the glass slides it, a tap sets it on a frame
 * and picks it instead of opening it, and every other swipe scrolls. Beside the sheet, the frame under the glass is written up,
 * with a link to open it and the cross (`x`) that marks it as one of the
 * reader's own selects. Positions are CSS variables set in a frame, so
 * moving the loupe never renders React.
 */
export function Loupe({
  frames,
  className,
  children,
}: {
  frames: readonly LoupeFrame[];
  className?: string;
  children: React.ReactNode;
}) {
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const viewRef = React.useRef<HTMLDivElement>(null);
  const rimRef = React.useRef<HTMLDivElement>(null);
  const pickUpRef = React.useRef<(() => void) | null>(null);
  const [slug, setSlug] = React.useState<string | null>(null);
  const [touchMode, setTouchMode] = React.useState(false);
  const coarse = useCoarsePointer();
  const marks = React.useSyncExternalStore(
    subscribeMarks,
    readMarks,
    serverMarks
  );
  // Until a frame is under the glass, the notes show the roll's first select
  // (or its first frame), so the column is never empty.
  const fallback = frames.find((frame) => frame.select) ?? frames[0] ?? null;
  const current = frames.find((frame) => frame.slug === slug) ?? fallback;
  const crossed = current ? marks.includes(current.slug) : false;

  const cross = React.useCallback((target: string) => {
    writeMarks(toggleMark(readMarks(), target));
  }, []);

  // The reader's crosses on the real frames and on the copy under the glass,
  // which is made once: its frames are inside the wrap, so one pass marks both.
  React.useEffect(() => {
    const wrap = wrapRef.current;
    const view = viewRef.current;
    if (!wrap || !view) return;
    for (const item of wrap.querySelectorAll<HTMLElement>("[data-project]")) {
      const marked = marks.includes(item.dataset.slug ?? "");
      if (marked) item.dataset.crossed = "";
      else delete item.dataset.crossed;
    }
    const paper = wrap.querySelector(".sheet-paper");
    if (!paper || view.hasChildNodes()) return;
    const copy = paper.cloneNode(true);
    if (copy instanceof HTMLElement) {
      for (const el of [copy, ...copy.querySelectorAll<HTMLElement>("*")]) {
        el.removeAttribute("id");
        el.removeAttribute("data-latent");
        el.removeAttribute("data-develop");
        el.style.removeProperty("view-transition-name");
      }
      view.replaceChildren(copy);
    }
  }, [marks]);

  // Following the pointer and focus, one style write per frame. On touch
  // the loupe is a glass you set down: a drag that starts on the glass
  // slides it over the sheet, a tap on the sheet sets it there, and any
  // other swipe scrolls the page, so picking the loupe up never locks it.
  React.useEffect(() => {
    const wrap = wrapRef.current;
    const rim = rimRef.current;
    if (!wrap || !rim) return;
    let raf = 0;
    let x = 0;
    let y = 0;
    let ox = 0;
    let oy = 0;
    const place = () => {
      raf = 0;
      wrap.style.setProperty("--lx", `${x}px`);
      wrap.style.setProperty("--ly", `${y}px`);
      wrap.style.setProperty("--ox", `${ox}px`);
      wrap.style.setProperty("--oy", `${oy}px`);
    };
    const touchMode = () => wrap.dataset.touch === "on";
    // The sheet's box and the glass's radius (from the CSS) are read once and
    // kept until a press, a scroll or a resize, never on every pointer move.
    let sheet: DOMRect | null = null;
    let glass: number | null = null;
    const sheetBox = () => (sheet ??= wrap.getBoundingClientRect());
    const radius = () =>
      (glass ??=
        parseFloat(getComputedStyle(wrap).getPropertyValue("--lr")) || 0);
    const moved = () => {
      sheet = null;
    };
    const remeasure = () => {
      sheet = null;
      glass = null;
    };
    const resized = new ResizeObserver(remeasure);
    resized.observe(wrap);
    // The whole glass stays on the sheet. A mouse or focus still magnifies
    // about its own point, so the sheet's corners can be read from inside.
    const moveTo = (nx: number, ny: number) => {
      const box = sheetBox();
      const m = Math.min(radius(), box.width / 2);
      x = clampTo(nx, m, box.width - m);
      y = clampTo(ny, m, box.height - m);
      ox = touchMode() ? x : clampTo(nx, 0, box.width);
      oy = touchMode() ? y : clampTo(ny, 0, box.height);
      if (!raf) raf = requestAnimationFrame(place);
    };
    const frameAt = (target: EventTarget | null) =>
      target instanceof Element
        ? target.closest<HTMLElement>("[data-project]")
        : null;
    // The frame under a point of the sheet, by its box (the glass may be on top).
    const frameUnder = (cx: number, cy: number) => {
      for (const item of wrap.querySelectorAll<HTMLElement>("[data-project]")) {
        const r = item.getBoundingClientRect();
        if (cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom)
          return item;
      }
      return null;
    };
    const pickUnderGlass = () => {
      const box = sheetBox();
      const item = frameUnder(box.left + x, box.top + y);
      if (item?.dataset.slug) setSlug(item.dataset.slug);
    };
    const show = (on: boolean) => {
      if (on) wrap.dataset.loupe = "on";
      else delete wrap.dataset.loupe;
    };

    const onMove = (event: PointerEvent) => {
      // On touch the glass moves only by its own drag, or a tap.
      if (event.pointerType === "touch") return;
      if (event.type === "pointerdown") remeasure();
      const box = sheetBox();
      moveTo(event.clientX - box.left, event.clientY - box.top);
      show(true);
      const item = frameAt(event.target);
      if (item?.dataset.slug) setSlug(item.dataset.slug);
    };
    const onLeave = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      if (!wrap.contains(document.activeElement)) show(false);
    };
    const onFocus = (event: FocusEvent) => {
      const item = frameAt(event.target);
      if (!item) return;
      remeasure();
      const box = sheetBox();
      const pic = item.querySelector(".frame-pic") ?? item;
      const r = pic.getBoundingClientRect();
      moveTo(r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top);
      show(true);
      if (item.dataset.slug) setSlug(item.dataset.slug);
    };
    const onBlur = (event: FocusEvent) => {
      if (
        event.relatedTarget instanceof Node &&
        wrap.contains(event.relatedTarget)
      )
        return;
      if (!wrap.matches(":hover") && !touchMode()) show(false);
    };
    // In touch mode a tap sets the glass down there and picks the frame
    // under it; the notes open it.
    const onClick = (event: MouseEvent) => {
      if (!touchMode()) return;
      remeasure();
      if (event.target === rim) {
        pickUnderGlass();
        return;
      }
      const item = frameAt(event.target);
      const box = sheetBox();
      moveTo(event.clientX - box.left, event.clientY - box.top);
      show(true);
      if (!item) return;
      event.preventDefault();
      if (item.dataset.slug) setSlug(item.dataset.slug);
    };

    // Sliding the glass: from a press on it, until the finger lifts
    // anywhere (window listeners) or the press is lost.
    let drag: { id: number; dx: number; dy: number } | null = null;
    const endDrag = () => {
      if (!drag) return;
      drag = null;
      delete wrap.dataset.dragging;
      window.removeEventListener("pointermove", onDragMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
    };
    const onDragMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      if (event.buttons === 0) {
        endDrag();
        return;
      }
      event.preventDefault();
      const box = sheetBox();
      moveTo(
        event.clientX - box.left - drag.dx,
        event.clientY - box.top - drag.dy
      );
      pickUnderGlass();
    };
    const onRimDown = (event: PointerEvent) => {
      if (!touchMode() || event.button !== 0) return;
      remeasure();
      const box = sheetBox();
      drag = {
        id: event.pointerId,
        dx: event.clientX - box.left - x,
        dy: event.clientY - box.top - y,
      };
      wrap.dataset.dragging = "";
      window.addEventListener("pointermove", onDragMove, { passive: false });
      window.addEventListener("pointerup", endDrag);
      window.addEventListener("pointercancel", endDrag);
    };
    const noDrag = (event: DragEvent) => event.preventDefault();

    // Picking the loupe up sets it on the frame nearest the middle of the
    // sheet in view, never on the rebate between two frames.
    const onPickUp = () => {
      remeasure();
      const box = sheetBox();
      const top = Math.max(box.top, 0);
      // The rebate nav runs along the screen's foot; stay above it.
      const bottom = Math.min(box.bottom, window.innerHeight * 0.86);
      const mx = box.left + box.width / 2;
      const my = bottom > top ? (top + bottom) / 2 : box.top + box.height / 2;
      let best: DOMRect | null = null;
      let bestD = Infinity;
      for (const pic of wrap.querySelectorAll(".sheet-paper .frame-pic")) {
        const r = pic.getBoundingClientRect();
        const cy = r.top + r.height / 2;
        // A frame wholly in view wins over one cut by the screen's edge.
        const cut = r.top < top || r.bottom > bottom ? 1e6 : 0;
        const d = Math.hypot(r.left + r.width / 2 - mx, cy - my) + cut;
        if (d < bestD) {
          bestD = d;
          best = r;
        }
      }
      moveTo(
        (best ? best.left + best.width / 2 : mx) - box.left,
        (best ? best.top + best.height / 2 : my) - box.top
      );
      show(true);
      requestAnimationFrame(pickUnderGlass);
    };
    pickUpRef.current = onPickUp;

    window.addEventListener("scroll", moved, { capture: true, passive: true });
    window.addEventListener("resize", remeasure);
    wrap.addEventListener("pointerenter", remeasure);
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerdown", onMove);
    wrap.addEventListener("pointerleave", onLeave);
    wrap.addEventListener("focusin", onFocus);
    wrap.addEventListener("focusout", onBlur);
    wrap.addEventListener("click", onClick, true);
    rim.addEventListener("pointerdown", onRimDown);
    rim.addEventListener("dragstart", noDrag);
    return () => {
      cancelAnimationFrame(raf);
      endDrag();
      pickUpRef.current = null;
      resized.disconnect();
      window.removeEventListener("scroll", moved, { capture: true });
      window.removeEventListener("resize", remeasure);
      wrap.removeEventListener("pointerenter", remeasure);
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerdown", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
      wrap.removeEventListener("focusin", onFocus);
      wrap.removeEventListener("focusout", onBlur);
      wrap.removeEventListener("click", onClick, true);
      rim.removeEventListener("pointerdown", onRimDown);
      rim.removeEventListener("dragstart", noDrag);
    };
  }, []);

  // `x` crosses the frame under the glass.
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "x" && event.key !== "X") return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (typing(event.target) || !slug) return;
      const wrap = wrapRef.current;
      if (wrap?.dataset.loupe !== "on") return;
      event.preventDefault();
      cross(slug);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [slug, cross]);

  return (
    <div
      className={cn(
        "grid gap-x-6 gap-y-6 xl:grid-cols-[minmax(0,1fr)_15rem]",
        className
      )}
    >
      <div className="min-w-0">
        {/* On touch the loupe is a tool you pick up, so it sits above the
            sheet and stays with it while the sheet is on screen. */}
        <div className="sticky top-3 z-[4] mb-3 hidden pointer-coarse:flex">
          <button
            type="button"
            aria-pressed={touchMode}
            data-voice="tongs"
            onClick={() => {
              const wrap = wrapRef.current;
              if (touchMode) {
                if (wrap) delete wrap.dataset.loupe;
              } else if (wrap) {
                // Set the glass down before the state renders, so the
                // clamp reads the touch mode.
                wrap.dataset.touch = "on";
                pickUpRef.current?.();
              }
              setTouchMode((on) => !on);
            }}
            className="press inline-flex min-h-11 items-center gap-2 rounded-[3px] bg-ground/90 px-3.5 text-sm font-semibold shadow-[inset_0_0_0_1px_var(--color-line-strong),0_6px_16px_-8px_rgb(0_0_0/0.5)] backdrop-blur-sm aria-pressed:bg-ink aria-pressed:text-ground"
          >
            {touchMode ? "Put the loupe down" : "Pick up the loupe"}
          </button>
        </div>
        <div
          ref={wrapRef}
          data-touch={touchMode ? "on" : undefined}
          className="loupe-wrap relative min-w-0"
        >
          {children}
          <div aria-hidden className="loupe-lens">
            <div
              ref={viewRef}
              inert
              className="loupe-view"
              style={{ scale: String(POWER) }}
            />
          </div>
          <div ref={rimRef} aria-hidden className="loupe-rim" />
        </div>
      </div>

      <aside
        aria-label="Under the loupe"
        data-print="hide"
        className="loupe-notes xl:sticky xl:top-6 xl:self-start"
      >
        {current ? (
          <div className="grid gap-3 border-t border-line-strong pt-4">
            <p className="edge text-ink">
              {slug ? "Under the glass" : "On top of the pile"}
            </p>
            <p className="edge">
              Frame {pad2(current.n)}
              {current.year !== null ? ` / ${current.year}` : ""} /{" "}
              <b className="text-ink">{current.word}</b>{" "}
              {current.meaning.toLowerCase()}
            </p>
            <p className="text-[clamp(1.75rem,1.4rem+1vw,2.25rem)] leading-none font-bold tracking-[-0.04em]">
              {current.name}
            </p>
            <p className="text-soft">{current.tagline}</p>
            {current.stack.length > 0 ? (
              <p className="edge">{current.stack.join(" · ")}</p>
            ) : null}
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Link
                href={projectHref(current.slug)}
                transitionTypes={forwardTypes()}
                className="press inline-flex min-h-11 items-center gap-2 rounded-[3px] bg-ink px-4 text-sm font-semibold text-ground fine:hover:bg-grease"
              >
                Print it up<span className="sr-only">: {current.name}</span>
                <span aria-hidden>▸</span>
              </Link>
              <button
                type="button"
                aria-pressed={crossed}
                data-voice="tongs"
                onClick={() => cross(current.slug)}
                className="press inline-flex min-h-11 items-center gap-2 rounded-[3px] px-3.5 text-sm font-semibold shadow-[inset_0_0_0_1px_var(--color-line-strong)] fine:hover:shadow-[inset_0_0_0_1px_var(--color-ink)]"
              >
                {crossed ? "Rub out the cross" : "Cross it as a select"}
                <span className="sr-only">: {current.name}</span>
                {coarse ? null : (
                  <kbd aria-hidden className="edge text-[0.75rem]">
                    x
                  </kbd>
                )}
              </button>
            </div>
          </div>
        ) : null}
        <p className="mt-5 border-t border-line pt-4 text-sm text-soft">
          {coarse
            ? "Pick up the loupe, then drag the glass over the sheet or tap a frame to set it there. The glass also brings up what each camera printed in its frame's corner. The page still scrolls."
            : "Run the loupe over the sheet, or tab through the frames: the glass brings up what each camera printed in its frame's corner. Press x to cross a frame as one of your selects."}
        </p>
        <p className="mt-5 edge" aria-live="polite">
          {marks.length === 0
            ? "No crosses yet"
            : `${marks.length} crossed by you, kept in this browser`}
        </p>
        {marks.length > 0 ? (
          <button
            type="button"
            data-voice="tongs"
            onClick={() => writeMarks([])}
            className="inline-flex min-h-11 items-center text-sm text-soft underline decoration-line-strong underline-offset-[0.25em] fine:hover:text-ink"
          >
            Rub them all out
          </button>
        ) : null}
      </aside>
    </div>
  );
}
