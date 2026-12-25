"use client";

import * as React from "react";
import Link from "next/link";
import { catalogueNumber, pad2 } from "@/flavors/enfilade/lib/gallery";
import {
  bySize,
  byYear,
  nearestSlot,
  railSlots,
  rehang,
} from "@/flavors/enfilade/lib/hang";
import { cn, cssVars } from "@/flavors/enfilade/lib/utils";

export type RailWork = {
  id: string;
  /** Catalogue number on the sheet, from 1. */
  n: number;
  name: string;
  year: number | null;
  /** Tools in the stack, at most 9 counted: the frame's width. */
  tools: number;
  /** The work's height digit, 4 to 9: the picture's height. */
  height: number;
  material: "bronze" | "plaster" | "frame" | "basalt";
  /** "a stack in bronze". */
  work: string;
  medium: string;
  tagline: string;
  href: string;
  width: number;
  /**
   * The work itself, drawn on the server: the project's own image when it
   * has one, else the work standing on its plinth as the hang shows it.
   */
  picture: React.ReactNode;
};

type Hang = "sheet" | "year" | "size";

const HANGS: readonly { id: Hang; name: string }[] = [
  { id: "sheet", name: "As on the sheet" },
  { id: "year", name: "By year" },
  { id: "size", name: "By size" },
];

/** Pixels of sideways travel before a press on a frame becomes a drag. */
const SLOP = 8;

/**
 * The sheet's selected works hung on a picture rail by their cords, each
 * frame as wide as its stack is long and its picture as tall as the work
 * stands in the walk. Pick a frame (a press, or the arrow keys) and the
 * spot swings onto it and its label is read below; rehang the rail by
 * dragging a frame sideways (the others step aside to make room while it
 * is carried, it leans on its cords and swings to rest when let go), with Alt or Shift and an arrow key, with the
 * move buttons, or all at once by year or by size. Frames slide on the
 * compositor and settle; with motion off they move at once. A vertical
 * swipe over the rail scrolls the page.
 */
export function PictureRail({
  works,
  className,
}: {
  works: readonly RailWork[];
  className?: string;
}) {
  const [order, setOrder] = React.useState(() => works.map((w) => w.id));
  const [hang, setHang] = React.useState<Hang | null>("sheet");
  const [sel, setSel] = React.useState(() => works[0]?.id ?? "");
  const [said, setSaid] = React.useState("");
  const wall = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef({
    id: "",
    pointer: -1,
    x: 0,
    y: 0,
    dx: 0,
    lastX: 0,
    moved: false,
    touch: false,
  });
  // While a frame is carried: the place it would drop into, so the
  // others step aside to make room for it before it is let go.
  const [carry, setCarry] = React.useState<{ id: string; to: number } | null>(
    null
  );
  const swallow = React.useRef(false);
  const endDrag = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => endDrag.current?.(), []);

  const byId = new Map(works.map((w) => [w.id, w]));
  const hung = order.flatMap((id) => {
    const w = byId.get(id);
    return w ? [w] : [];
  });
  const slots = railSlots(hung.map((w) => w.width));
  // Where each frame stands while one is carried: the rail as it would hang
  // with the carried frame dropped at its place, the rest closed up round it.
  const shown = new Map<string, (typeof slots)[number]>();
  if (carry) {
    const from = order.indexOf(carry.id);
    const preview = rehang(order, from, carry.to);
    const pw = railSlots(preview.map((id) => byId.get(id)?.width ?? 0));
    preview.forEach((id, k) => {
      const slot = pw[k];
      if (slot && id !== carry.id) shown.set(id, slot);
    });
  }
  const at = Math.max(
    0,
    hung.findIndex((w) => w.id === sel)
  );
  const n = hung.length;

  const focusFrame = (id: string) =>
    wall.current
      ?.querySelector<HTMLButtonElement>(`[data-frame="${id}"]`)
      ?.focus({ preventScroll: true });

  const move = (from: number, to: number) => {
    const next = rehang(order, from, to);
    const id = order[from];
    setOrder(next);
    setHang(null);
    const w = id ? byId.get(id) : undefined;
    if (w)
      setSaid(
        `${w.name} moved to place ${Math.max(0, Math.min(n - 1, to)) + 1} of ${n}.`
      );
  };

  const choose = (h: Hang) => {
    const list =
      h === "year" ? byYear(works) : h === "size" ? bySize(works) : works;
    setOrder(list.map((w) => w.id));
    setHang(h);
    setSaid(`Rehung ${HANGS.find((x) => x.id === h)?.name.toLowerCase()}.`);
  };

  /** Ends the gesture; with its pointerup, a real drag rehangs the frame. */
  const stop = (up: PointerEvent | null) => {
    const d = drag.current;
    endDrag.current?.();
    if (d.pointer === -1) return;
    const el = wall.current?.querySelector<HTMLElement>(
      `[data-frame-slot="${d.id}"]`
    );
    el?.style.setProperty("--drag", "0px");
    el?.style.removeProperty("--tilt");
    el?.toggleAttribute("data-dragging", false);
    setCarry(null);
    // Let go, the frame swings on its cords and settles (a CSS animation
    // that ends; none with motion off).
    if (d.moved && el) {
      el.removeAttribute("data-settle");
      void el.offsetWidth;
      el.setAttribute("data-settle", "");
    }
    const from = order.indexOf(d.id);
    if (d.moved && up && wall.current && from !== -1) {
      if (!d.touch) swallow.current = true;
      const slot = slots[from];
      const width = wall.current.getBoundingClientRect().width || 1;
      if (slot) {
        const centre = slot.left + slot.width / 2 + (d.dx / width) * 100;
        const to = nearestSlot(slots, centre);
        if (to !== from) move(from, to);
      }
      setSel(d.id);
    }
    d.pointer = -1;
    d.moved = false;
  };

  if (n === 0) return null;
  const current = hung[at];
  const spot = slots[at];

  return (
    <section
      aria-labelledby="rail-heading"
      data-print="hide"
      className={cn("rail", className)}
    >
      <div className="grid gap-6 border-b border-line-strong pb-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="smallcaps">
            The picture rail <span aria-hidden>·</span> {n} works from the sheet
          </p>
          <h2 id="rail-heading" className="mt-3 text-h2">
            Rehang the selected works
          </h2>
          <p className="mt-3 max-w-[52ch] text-soft">
            Each frame holds its work as it stands in the walk, the frame as
            wide as its stack is long and as tall as the work. Pick one to read
            its label; drag a frame along the rail, or press Alt and an arrow
            key, to move it.
          </p>
        </div>
        <div
          role="group"
          aria-label="Hang the rail"
          className="flex flex-wrap gap-2"
        >
          {HANGS.map((h) => (
            <button
              key={h.id}
              type="button"
              aria-pressed={hang === h.id}
              className="rail-hang"
              onClick={() => choose(h.id)}
            >
              {h.name}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={wall}
        className="rail-wall"
        style={cssVars({
          "--spot-x": String(spot ? spot.left + spot.width / 2 : 50),
        })}
      >
        <span aria-hidden className="rail-bar" />
        <span aria-hidden className="rail-spot" />
        <div
          role="toolbar"
          aria-label="Frames on the rail"
          className="rail-frames"
          onKeyDown={(event) => {
            const shift = event.altKey || event.shiftKey;
            const step =
              event.key === "ArrowRight"
                ? 1
                : event.key === "ArrowLeft"
                  ? -1
                  : 0;
            if (step !== 0) {
              event.preventDefault();
              if (shift) {
                const to = Math.max(0, Math.min(n - 1, at + step));
                if (to !== at) move(at, to);
                const id = hung[at]?.id;
                if (id) requestAnimationFrame(() => focusFrame(id));
              } else {
                const next = hung[Math.max(0, Math.min(n - 1, at + step))];
                if (next) {
                  setSel(next.id);
                  focusFrame(next.id);
                }
              }
            } else if (event.key === "Home" || event.key === "End") {
              event.preventDefault();
              const next = event.key === "Home" ? hung[0] : hung[n - 1];
              if (next) {
                setSel(next.id);
                focusFrame(next.id);
              }
            }
          }}
        >
          {hung.map((w, i) => {
            const slot = shown.get(w.id) ?? slots[i];
            return (
              <div
                key={w.id}
                data-frame-slot={w.id}
                className="rail-slot"
                onAnimationEnd={(event) => {
                  if (event.target === event.currentTarget)
                    event.currentTarget.removeAttribute("data-settle");
                }}
                data-sel={w.id === sel ? "" : undefined}
                style={cssVars({
                  "--left": String(slot?.left ?? 0),
                  "--width": String(slot?.width ?? 0),
                  "--h": String(w.height),
                })}
              >
                <svg
                  aria-hidden
                  focusable="false"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="rail-cord"
                >
                  <path d="M50 0 L8 100 M50 0 L92 100" />
                </svg>
                <button
                  type="button"
                  data-frame={w.id}
                  tabIndex={w.id === sel ? 0 : -1}
                  aria-pressed={w.id === sel}
                  aria-label={`${w.name}, ${w.year ?? "undated"}, place ${i + 1} of ${n}`}
                  className={cn("rail-frame", `is-${w.material}`)}
                  onPointerDown={(event) => {
                    if (event.pointerType === "mouse" && event.button !== 0)
                      return;
                    swallow.current = false;
                    endDrag.current?.();
                    const d = {
                      id: w.id,
                      pointer: event.pointerId,
                      x: event.clientX,
                      y: event.clientY,
                      dx: 0,
                      lastX: event.clientX,
                      moved: false,
                      touch: event.pointerType === "touch",
                    };
                    drag.current = d;
                    const finish = (e: PointerEvent) => {
                      if (e.pointerId !== d.pointer) return;
                      stop(e.type === "pointerup" ? e : null);
                    };
                    window.addEventListener("pointerup", finish);
                    window.addEventListener("pointercancel", finish);
                    endDrag.current = () => {
                      window.removeEventListener("pointerup", finish);
                      window.removeEventListener("pointercancel", finish);
                      endDrag.current = null;
                    };
                  }}
                  onPointerMove={(event) => {
                    const d = drag.current;
                    if (d.pointer !== event.pointerId) return;
                    if (event.buttons === 0) {
                      stop(null);
                      return;
                    }
                    d.dx = event.clientX - d.x;
                    const dy = event.clientY - d.y;
                    if (!d.moved) {
                      // A press that heads up or down is a scroll, not a drag.
                      if (
                        Math.abs(dy) > SLOP &&
                        Math.abs(dy) > Math.abs(d.dx)
                      ) {
                        stop(null);
                        return;
                      }
                      if (Math.abs(d.dx) <= SLOP) return;
                      d.moved = true;
                      try {
                        event.currentTarget.setPointerCapture(event.pointerId);
                      } catch {
                        // The pointer is already gone.
                      }
                      event.currentTarget.parentElement?.toggleAttribute(
                        "data-dragging",
                        true
                      );
                    }
                    const el = event.currentTarget.parentElement;
                    el?.style.setProperty("--drag", `${d.dx}px`);
                    // Carried, it leans back against the way it moves, on its cords.
                    const lean = Math.max(
                      -5,
                      Math.min(5, (d.lastX - event.clientX) * 0.5)
                    );
                    el?.style.setProperty("--tilt", `${lean.toFixed(1)}deg`);
                    d.lastX = event.clientX;
                    const from = order.indexOf(d.id);
                    const slot = slots[from];
                    const width =
                      wall.current?.getBoundingClientRect().width || 1;
                    if (slot) {
                      const to = nearestSlot(
                        slots,
                        slot.left + slot.width / 2 + (d.dx / width) * 100
                      );
                      if (to !== carry?.to || carry.id !== d.id)
                        setCarry({ id: d.id, to });
                    }
                  }}
                  onDragStart={(event) => event.preventDefault()}
                  onFocus={() => setSel(w.id)}
                  onClick={(event) => {
                    if (swallow.current) {
                      swallow.current = false;
                      event.preventDefault();
                      return;
                    }
                    setSel(w.id);
                  }}
                >
                  <span aria-hidden className="rail-mat">
                    <span className="rail-picture">
                      {w.picture}
                      <span className="rail-no">{pad2(w.n)}</span>
                    </span>
                  </span>
                  <span aria-hidden className="rail-name">
                    {w.name}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rail-foot">
        {current ? (
          <div className="rail-label">
            <p className="smallcaps">
              {catalogueNumber(current.n)} <span aria-hidden>·</span> place{" "}
              {at + 1} of {n}
            </p>
            <p className="mt-2 work-title text-[clamp(1.5rem,1.2rem+1vw,2.25rem)] leading-tight">
              {current.name}
              {current.year ? (
                <span className="text-soft">, {current.year}</span>
              ) : null}
            </p>
            <p className="mt-1 text-sm text-soft">
              {current.work}; {current.medium}
            </p>
            <p className="mt-2 max-w-[56ch]">{current.tagline}</p>
            <Link
              href={current.href}
              className="mt-2 inline-flex min-h-11 items-center underline decoration-line-strong underline-offset-[0.25em] fine:hover:decoration-patina"
            >
              Enter its room
            </Link>
          </div>
        ) : null}
        <div className="flex gap-2 self-start">
          <button
            type="button"
            className="rail-hang"
            disabled={at === 0}
            onClick={() => move(at, at - 1)}
          >
            Move left
          </button>
          <button
            type="button"
            className="rail-hang"
            disabled={at === n - 1}
            onClick={() => move(at, at + 1)}
          >
            Move right
          </button>
        </div>
        <p aria-live="polite" className="sr-only">
          {said}
        </p>
      </div>
    </section>
  );
}
