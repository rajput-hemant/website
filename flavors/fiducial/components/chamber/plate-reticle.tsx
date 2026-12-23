"use client";

import * as React from "react";
import Link from "next/link";
import { setPageHover } from "@/flavors/fiducial/lib/chamber/hover";
import { createPortal } from "react-dom";

export type ReticleEvent = {
  /** The event's `data-scene-item`, as the plate's marks carry it. */
  item: string;
  figure: string;
  name: string;
  href: string;
  /** The vertex, as fractions of the plate, in the wide and the tall drawing. */
  wide: [number, number];
  tall: [number, number];
};

/** How near a vertex the reticle snaps to it, as a share of the plate's width. */
const SNAP = 0.07;
/** Mouse travel (px) after which a press is a bend, not a pick. */
const PICK_SLOP = 6;

/**
 * The scanning table's reticle, brought to the home plate. Over the plate
 * the projector's crosshair follows a mouse and snaps onto the nearest
 * vertex; a tap puts it on the vertex nearest the finger. The event in it
 * is ringed on the plate (and in the live scene) and read out under it,
 * with its sketch and a link to its reconstruction; a click on a snapped
 * vertex opens it. A press that travelled is a bend of the field, never a
 * pick. The plate stays decoration: the readout's link is the control.
 */
export function PlateReticle({
  events,
  glyphs,
  children,
}: {
  events: readonly ReticleEvent[];
  /** Each event's sketch, drawn on the server. */
  glyphs: readonly React.ReactNode[];
  children: React.ReactNode;
}) {
  const root = React.useRef<HTMLDivElement>(null);
  const [slot, setSlot] = React.useState<HTMLElement | null>(null);
  const [active, setActive] = React.useState(-1);
  const [at, setAt] = React.useState<[number, number] | null>(null);
  const activeRef = React.useRef(-1);

  React.useEffect(() => {
    setSlot(
      root.current?.querySelector<HTMLElement>("[data-scene-slot]") ?? null
    );
  }, []);

  React.useEffect(() => {
    if (!slot) return;
    let downX = 0;
    let downY = 0;
    let downType = "";
    const nearest = (e: PointerEvent, reach: number) => {
      const r = slot.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const wide = r.width > r.height;
      const u = (e.clientX - r.left) / r.width;
      const v = (e.clientY - r.top) / r.height;
      let best = -1;
      let dist = Infinity;
      events.forEach((ev, i) => {
        const [vu, vv] = wide ? ev.wide : ev.tall;
        const d = Math.hypot((vu - u) * r.width, (vv - v) * r.height);
        if (d < dist) {
          dist = d;
          best = i;
        }
      });
      const hit = best >= 0 && dist <= reach * r.width ? best : -1;
      const vertex = events[hit];
      return {
        index: hit,
        at: vertex
          ? wide
            ? vertex.wide
            : vertex.tall
          : ([u, v] satisfies [number, number]),
      };
    };
    const show = (index: number, point: [number, number]) => {
      setAt(point);
      if (index !== activeRef.current) {
        activeRef.current = index;
        setActive(index);
      }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const n = nearest(e, SNAP);
      if (n) show(n.index, n.at);
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      setAt(null);
    };
    const down = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      downType = e.pointerType;
    };
    const up = (e: PointerEvent) => {
      // A tap puts the reticle on the vertex nearest the finger.
      if (e.pointerType !== "touch" || downType !== "touch") return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 10) return;
      const n = nearest(e, SNAP * 1.6);
      if (n && n.index >= 0) show(n.index, n.at);
    };
    const click = (e: MouseEvent) => {
      if (downType === "touch") return;
      // A press that travelled bent the field: it picks nothing.
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > PICK_SLOP) return;
      const href = events[activeRef.current]?.href;
      if (href)
        root.current
          ?.querySelector<HTMLAnchorElement>("[data-reticle-link]")
          ?.click();
    };
    slot.addEventListener("pointermove", move, { passive: true });
    slot.addEventListener("pointerleave", leave, { passive: true });
    slot.addEventListener("pointerdown", down, { passive: true });
    slot.addEventListener("pointerup", up, { passive: true });
    slot.addEventListener("click", click);
    return () => {
      slot.removeEventListener("pointermove", move);
      slot.removeEventListener("pointerleave", leave);
      slot.removeEventListener("pointerdown", down);
      slot.removeEventListener("pointerup", up);
      slot.removeEventListener("click", click);
    };
  }, [slot, events]);

  // The event in the reticle is ringed on the plate and lit in the scene.
  React.useEffect(() => {
    const item = events[active]?.item;
    if (!item) return;
    const marks = [
      ...document.querySelectorAll(
        `.fd-mark[data-scene-item="${CSS.escape(item)}"]`
      ),
    ];
    for (const el of marks) el.setAttribute("data-hover", "");
    setPageHover(active);
    return () => {
      for (const el of marks) el.removeAttribute("data-hover");
      setPageHover(-1);
    };
  }, [active, events]);

  const current = events[active];
  return (
    <div ref={root}>
      <div className="fd-plate-reading" data-print="hide">
        <span aria-hidden className="fd-plate-reading-glyph">
          {current ? glyphs[active] : null}
        </span>
        {current ? (
          <p key="reading">
            <span className="label">In the reticle · {current.figure}</span>{" "}
            <Link
              href={current.href}
              data-reticle-link
              className="fd-plate-reading-link"
            >
              {current.name}
              <span className="label"> · Open the reconstruction</span>
            </Link>
          </p>
        ) : (
          <p key="prompt" className="label">
            <span className="fine:hidden">
              Tap near a vertex to read its event
            </span>
            <span className="hidden fine:inline">
              Bring the reticle to a vertex to read its event; click to open it
            </span>
          </p>
        )}
      </div>
      {children}
      {slot && at
        ? createPortal(
            // Placed by transform on a layer the plate's size, so moving
            // it is never a layout shift.
            <div
              aria-hidden
              className="fd-plate-reticle-layer"
              style={{
                transform: `translate(${(at[0] * 100).toFixed(2)}%, ${(at[1] * 100).toFixed(2)}%)`,
              }}
            >
              <svg
                focusable="false"
                viewBox="-40 -40 80 80"
                data-snapped={active >= 0 ? "" : undefined}
                className="fd-plate-reticle"
              >
                <circle r="17" />
                <path d="M-38 0H-22M22 0H38M0 -38V-22M0 22V38M-4 0H4M0 -4V4" />
              </svg>
            </div>,
            slot
          )
        : null}
    </div>
  );
}
