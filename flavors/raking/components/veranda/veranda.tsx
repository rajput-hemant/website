"use client";

import * as React from "react";
import { cn } from "@/flavors/raking/lib/utils";

const STORE = "hr.rl.screens";
const SCREEN = "button[data-screen]";
const BAY = "li[data-project]";

/** Past this share of its travel a released screen goes all the way open. */
const OPEN_AT = 0.4;

const readOpen = (): Set<string> => {
  try {
    const raw = sessionStorage.getItem(STORE);
    const list: unknown = raw ? JSON.parse(raw) : [];
    return new Set(
      Array.isArray(list)
        ? list.filter((v): v is string => typeof v === "string")
        : []
    );
  } catch {
    return new Set();
  }
};

const writeOpen = (open: Set<string>) => {
  try {
    sessionStorage.setItem(STORE, JSON.stringify([...open]));
  } catch {
    // Private mode or blocked storage: the screens just start closed.
  }
};

const screenOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLButtonElement>(SCREEN) : null;

const bayOf = (el: Element) => el.closest<HTMLElement>(BAY);

/**
 * The veranda's behaviour over the server-drawn bays: each screen is a
 * toggle button (`aria-pressed`) that slides its paper aside to show the
 * stone, by a click or tap, by dragging it sideways (a vertical swipe
 * still scrolls), or from the keyboard (Enter or Space; the arrow keys,
 * Home and End move between screens, one tab stop for them all). Screens
 * stay as the reader leaves them for the visit, so the view is theirs.
 * The project links under the sills never depend on any of it.
 */
export function Veranda({
  children,
  className,
  labelledBy,
  aside,
  screens: initial = 0,
}: {
  children: React.ReactNode;
  className?: string;
  labelledBy?: string;
  /** Set at the end of the tools row (the light dial). */
  aside?: React.ReactNode;
  /**
   * How many screens the server drew: the count reads right in the first
   * paint, so its line does not appear late and push the dial down.
   */
  screens?: number;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [openCount, setOpenCount] = React.useState(0);
  const [total, setTotal] = React.useState(initial);

  const screens = React.useCallback(
    () => [...(ref.current?.querySelectorAll<HTMLButtonElement>(SCREEN) ?? [])],
    []
  );

  const sync = React.useCallback(() => {
    const all = screens();
    const open = new Set<string>();
    for (const screen of all) {
      const bay = bayOf(screen);
      const isOpen = bay?.hasAttribute("data-open") ?? false;
      screen.setAttribute("aria-pressed", String(isOpen));
      if (isOpen && bay?.dataset.slug) open.add(bay.dataset.slug);
    }
    setOpenCount(open.size);
    setTotal(all.length);
    writeOpen(open);
  }, [screens]);

  const setOpen = React.useCallback(
    (screen: HTMLButtonElement, open: boolean) => {
      const bay = bayOf(screen);
      if (!bay) return;
      bay.toggleAttribute("data-open", open);
      screen.style.removeProperty("--slide");
      sync();
    },
    [sync]
  );

  const setAll = (open: boolean) => {
    for (const screen of screens()) {
      bayOf(screen)?.toggleAttribute("data-open", open);
      screen.style.removeProperty("--slide");
    }
    sync();
  };

  React.useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const stored = readOpen();
    for (const screen of screens()) {
      const bay = bayOf(screen);
      if (bay?.dataset.slug && stored.has(bay.dataset.slug))
        bay.setAttribute("data-open", "");
    }
    sync();
    // Settles in after the stored view is set, so it does not slide at load.
    requestAnimationFrame(() => root.setAttribute("data-ready", ""));

    let screen: HTMLButtonElement | null = null;
    let pointerId = -1;
    let startX = 0;
    let startY = 0;
    let from = 0;
    let width = 1;
    let dragging = false;
    let swallow = false;
    let touch = false;
    /**
     * The bay a finger's tap just toggled, at once on its release: the one
     * click a browser may send after that tap is not taken again, wherever
     * in the bay it lands (the paper may already have slid from under it).
     */
    let tapped: HTMLElement | null = null;
    let tappedAt = 0;

    const down = (e: PointerEvent) => {
      // A touch drag ends with no click, so a flag left from one must never
      // eat the next press: every press starts with nothing to swallow.
      swallow = false;
      // A new press is a new gesture: the click of a tap before it has come
      // and gone, so nothing of that tap is left to swallow.
      tapped = null;
      const hit = screenOf(e.target);
      if (!hit || e.button !== 0 || pointerId !== -1) return;
      screen = hit;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      touch = e.pointerType === "touch";
      from = bayOf(hit)?.hasAttribute("data-open") ? 1 : 0;
      width = hit.getBoundingClientRect().width || 1;
      dragging = false;
      // The release can land anywhere, even off the veranda before any
      // move captured the pointer: the window hears it and ends the press.
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId || !screen) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!dragging) {
        if (Math.hypot(dx, dy) < (touch ? 10 : 5)) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          pointerId = -1;
          screen = null;
          window.removeEventListener("pointerup", up);
          window.removeEventListener("pointercancel", up);
          return;
        }
        dragging = true;
        root.setAttribute("data-dragging", "");
        try {
          screen.setPointerCapture(pointerId);
        } catch {
          // The pointer is already gone.
        }
      }
      const slide = Math.min(1, Math.max(0, from + dx / width));
      screen.style.setProperty("--slide", slide.toFixed(3));
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      const hit = screen;
      pointerId = -1;
      screen = null;
      root.removeAttribute("data-dragging");
      if (!hit) return;
      if (!dragging) {
        // A finger's tap toggles on its release: a browser may drop the
        // click it would send (right after a drag, say), and a tap must
        // never be lost.
        if (touch && e.type === "pointerup") {
          tapped = bayOf(hit);
          tappedAt = performance.now();
          setOpen(hit, !bayOf(hit)?.hasAttribute("data-open"));
        }
        return;
      }
      dragging = false;
      // Only a mouse or a pen follows its drag with a click to eat.
      swallow = !touch && e.type === "pointerup";
      const slide = Number(hit.style.getPropertyValue("--slide") || from);
      setOpen(hit, from === 1 ? slide > 1 - OPEN_AT : slide > OPEN_AT);
    };
    // A press on the paper is a slide, never a native drag or a selection.
    const noDrag = (e: DragEvent) => {
      if (screenOf(e.target)) e.preventDefault();
    };
    const click = (e: MouseEvent) => {
      // Only the click that follows a finger's toggle, and only in its own
      // bay: the project's link there still opens the work on any other.
      if (
        tapped &&
        e.target instanceof Node &&
        tapped.contains(e.target) &&
        performance.now() - tappedAt < 1000
      ) {
        tapped = null;
        e.preventDefault();
        return;
      }
      tapped = null;
      const hit = screenOf(e.target);
      if (!hit) return;
      if (swallow) {
        swallow = false;
        e.preventDefault();
        return;
      }
      setOpen(hit, !bayOf(hit)?.hasAttribute("data-open"));
    };
    const key = (e: KeyboardEvent) => {
      const hit = screenOf(e.target);
      if (!hit) return;
      const all = screens();
      const i = all.indexOf(hit);
      const to =
        e.key === "ArrowRight" || e.key === "ArrowDown"
          ? i + 1
          : e.key === "ArrowLeft" || e.key === "ArrowUp"
            ? i - 1
            : e.key === "Home"
              ? 0
              : e.key === "End"
                ? all.length - 1
                : null;
      if (to === null) return;
      const next = all[Math.min(all.length - 1, Math.max(0, to))];
      if (!next) return;
      e.preventDefault();
      for (const s of all) s.tabIndex = s === next ? 0 : -1;
      next.focus();
    };
    const focus = (e: FocusEvent) => {
      const hit = screenOf(e.target);
      if (!hit) return;
      for (const s of screens()) s.tabIndex = s === hit ? 0 : -1;
    };

    root.addEventListener("pointerdown", down);
    root.addEventListener("pointermove", move);
    root.addEventListener("dragstart", noDrag);
    root.addEventListener("click", click);
    root.addEventListener("keydown", key);
    root.addEventListener("focusin", focus);
    return () => {
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("dragstart", noDrag);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      root.removeEventListener("click", click);
      root.removeEventListener("keydown", key);
      root.removeEventListener("focusin", focus);
    };
  }, [screens, setOpen, sync]);

  return (
    <div ref={ref} className={cn("rl-veranda-house", className)}>
      <div
        role="group"
        aria-labelledby={labelledBy}
        className="rl-veranda-tools"
      >
        <button
          type="button"
          onClick={() => setAll(true)}
          disabled={total > 0 && openCount === total}
          className="rl-tool"
        >
          Open every screen
        </button>
        <button
          type="button"
          onClick={() => setAll(false)}
          disabled={openCount === 0}
          className="rl-tool"
        >
          Close them all
        </button>
        <p className="rl-veranda-count label" aria-live="polite">
          {total > 0 ? `${openCount} of ${total} open` : ""}
        </p>
        {aside}
      </div>
      {children}
      {/* Past the last bay: the run is whole, so its short row may centre. */}
      <span hidden data-veranda-end="" />
    </div>
  );
}
