"use client";

import * as React from "react";
import { VIEW_EVENT } from "@/flavors/press/lib/scene/views";
import { createPortal } from "react-dom";

/** Text fields and dialogs keep their keys; a radio or button does not. */
const TYPING =
  'input:not([type="radio"]):not([type="checkbox"]), textarea, select, [contenteditable]:not([contenteditable="false"]), [role="dialog"]';

const typing = (target: EventTarget | null) =>
  target instanceof Element && target.closest(TYPING) !== null;

/** The plate event the exploded plates listen to (`scene/views/plates.tsx`). */
const PLATE_EVENT = VIEW_EVENT.plate;

const STEP = 16;
const LENS = 132;
const ZOOM = 3;

/** Keep the lens on screen after it opens or moves by key. */
function show(el: HTMLElement | null) {
  el?.scrollIntoView({ block: "nearest", inline: "nearest" });
}

/**
 * Where the lens opens, in proof coordinates: on the first control strip
 * patch when that is on screen, else on the middle of the part of the proof
 * that is on screen, else (proof scrolled away) on the first patch, which
 * `show` then brings into view.
 */
export function startAt(proof: HTMLElement) {
  const box = proof.getBoundingClientRect();
  const first = proof.querySelector<HTMLElement>("[data-fact]");
  const r = first?.getBoundingClientRect();
  const vh = window.innerHeight;
  const vw = window.innerWidth;
  const seen = (top: number, bottom: number) => bottom > 0 && top < vh;
  if (r && seen(r.top, r.bottom)) {
    return {
      x: r.left - box.left + r.width / 2,
      y: r.top - box.top + r.height / 2,
    };
  }
  if (seen(box.top, box.bottom)) {
    const top = Math.max(box.top, 0);
    const bottom = Math.min(box.bottom, vh);
    const left = Math.max(box.left, 0);
    const right = Math.min(box.right, vw);
    return {
      x: (left + right) / 2 - box.left,
      y: (top + bottom) / 2 - box.top,
    };
  }
  if (r) {
    return {
      x: r.left - box.left + r.width / 2,
      y: r.top - box.top + r.height / 2,
    };
  }
  return { x: box.width / 2, y: box.height / 2 };
}

function proofOf(el: Element | null) {
  return el
    ?.closest("[data-separations]")
    ?.querySelector<HTMLElement>("[data-proof]");
}

/**
 * The proof's tools. Keys 1 to 4 pick a plate (the radios do the rest), and
 * every pick tells the 3D plates which one to pull forward. The loupe is a
 * linen tester over the proof: drag it, or focus it and use the arrow keys;
 * it magnifies the halftone under it and reads the control strip patch it
 * sits on, aloud as well.
 */
export function ProofTools() {
  const toggle = React.useRef<HTMLButtonElement>(null);
  // The proof the loupe is over, while it is out.
  const [host, setHost] = React.useState<HTMLElement | null>(null);
  const open = host !== null;
  const [reading, setReading] = React.useState("");

  React.useEffect(() => {
    const root = toggle.current?.closest("[data-separations]");
    if (!root) return;
    const radios = [
      ...root.querySelectorAll<HTMLInputElement>('input[name="plate"]'),
    ];
    const tell = (value: string) =>
      window.dispatchEvent(new CustomEvent(PLATE_EVENT, { detail: value }));
    const onChange = (e: Event) => {
      if (e.target instanceof HTMLInputElement) tell(e.target.value);
    };
    // `g` then a number is a sheet jump, not a plate. No `g` yet: never one,
    // so a key pressed in the first 1.5 s after load still picks a plate.
    let gAt = Number.NEGATIVE_INFINITY;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      if (e.key === "g") {
        gAt = e.timeStamp;
        return;
      }
      if (e.timeStamp - gAt < 1500) return;
      const radio = radios[Number(e.key) - 1];
      if (!radio || e.key.length !== 1) return;
      radio.checked = true;
      tell(radio.value);
    };
    root.addEventListener("change", onChange);
    document.addEventListener("keydown", onKey);
    return () => {
      root.removeEventListener("change", onChange);
      document.removeEventListener("keydown", onKey);
      tell("both");
    };
  }, []);

  return (
    <div className="flex items-center gap-3">
      <span aria-live="polite" className="max-w-[28ch] text-right slug">
        {open ? reading : ""}
      </span>
      <button
        ref={toggle}
        type="button"
        aria-pressed={open}
        onClick={(e) =>
          setHost(open ? null : (proofOf(e.currentTarget) ?? null))
        }
        className="press inline-flex min-h-11 items-center gap-2 border-[1.5px] border-ink bg-sheet px-4 text-sm font-bold aria-pressed:bg-ink aria-pressed:text-paper"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="size-5 fill-none stroke-current stroke-[1.5]"
        >
          <circle cx="10" cy="10" r="6.5" />
          <path d="M15 15l6 6" />
        </svg>
        Loupe
      </button>
      {host ? (
        <Lens
          host={host}
          toggle={toggle}
          onRead={setReading}
          onClose={() => setHost(null)}
        />
      ) : null}
    </div>
  );
}

function Lens({
  host,
  toggle,
  onRead,
  onClose,
}: {
  host: HTMLElement;
  toggle: React.RefObject<HTMLButtonElement | null>;
  onRead: (text: string) => void;
  onClose: () => void;
}) {
  const lens = React.useRef<HTMLDivElement>(null);
  const view = React.useRef<HTMLDivElement>(null);
  const at = React.useRef({ x: 0, y: 0 });

  const place = React.useCallback(() => {
    const proof = host;
    const el = lens.current;
    const inner = view.current;
    if (!el || !inner) return;
    const w = proof.clientWidth;
    const h = proof.clientHeight;
    const p = at.current;
    p.x = Math.min(w, Math.max(0, p.x));
    p.y = Math.min(h, Math.max(0, p.y));
    el.style.translate = `${p.x - LENS / 2}px ${p.y - LENS / 2}px`;
    inner.style.translate = `${LENS / 2 - p.x * ZOOM}px ${LENS / 2 - p.y * ZOOM}px`;
    // The densitometer: which patch is under the centre.
    const box = proof.getBoundingClientRect();
    let fact = "";
    for (const patch of proof.querySelectorAll<HTMLElement>("[data-fact]")) {
      const r = patch.getBoundingClientRect();
      const x = box.left + p.x;
      const y = box.top + p.y;
      if (x >= r.left && x <= r.right && y >= r.top - 6 && y <= r.bottom + 6) {
        fact = patch.dataset.fact ?? "";
        break;
      }
    }
    onRead(fact || "Move the loupe over the control strip to read a patch");
  }, [host, onRead]);

  React.useLayoutEffect(() => {
    const proof = host;
    const inner = view.current;
    if (!inner) return;
    // A magnified copy of the proof, decorative; the text is in the page.
    const copy = proof.cloneNode(true);
    if (copy instanceof HTMLElement) {
      copy.removeAttribute("data-proof");
      copy.querySelector("[data-lens]")?.remove();
      // A clone keeps every attribute, and the scene tracks any
      // `[data-scene-view]` it finds: left on, the scaled copy's placeholder
      // becomes a second, giant set of plates outside the lens.
      copy.removeAttribute("data-scene-view");
      for (const el of copy.querySelectorAll("[data-scene-view], [id]")) {
        el.removeAttribute("data-scene-view");
        el.removeAttribute("id");
      }
      copy.setAttribute("inert", "");
      copy.style.width = `${proof.clientWidth}px`;
      copy.style.height = `${proof.clientHeight}px`;
      copy.style.scale = String(ZOOM);
      copy.style.transformOrigin = "0 0";
      inner.replaceChildren(copy);
    }
    at.current = startAt(proof);
    place();
    lens.current?.focus({ preventScroll: true });
    show(lens.current);
  }, [host, place]);

  // Escape puts it away wherever focus went (a drag can leave it on the
  // page), and focus always goes back to the button.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || typing(e.target)) return;
      onClose();
      toggle.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, toggle]);

  const drag = React.useRef<{ id: number; dx: number; dy: number } | null>(
    null
  );

  return createPortal(
    <div
      ref={lens}
      data-lens
      tabIndex={0}
      role="group"
      aria-roledescription="loupe"
      aria-label="Loupe. Arrow keys move it, Escape puts it away."
      onKeyDown={(e) => {
        const p = at.current;
        const step = e.shiftKey ? STEP * 4 : STEP;
        if (e.key === "ArrowLeft") p.x -= step;
        else if (e.key === "ArrowRight") p.x += step;
        else if (e.key === "ArrowUp") p.y -= step;
        else if (e.key === "ArrowDown") p.y += step;
        else if (e.key === "Escape") {
          e.preventDefault();
          onClose();
          toggle.current?.focus();
          return;
        } else return;
        e.preventDefault();
        place();
        show(lens.current);
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.focus({ preventScroll: true });
        drag.current = {
          id: e.pointerId,
          dx: e.clientX - at.current.x,
          dy: e.clientY - at.current.y,
        };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        at.current.x = e.clientX - d.dx;
        at.current.y = e.clientY - d.dy;
        place();
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      className="proof-lens"
      style={{ width: LENS, height: LENS }}
    >
      <div aria-hidden className="proof-lens-view">
        <div ref={view} className="proof-lens-copy" />
        <div className="proof-lens-dots" />
      </div>
      <span aria-hidden className="proof-lens-cross" />
    </div>,
    host
  );
}
