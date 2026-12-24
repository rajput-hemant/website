"use client";

import * as React from "react";
import Link from "next/link";
import { Kbd } from "@/flavors/fiducial/components/ui/kbd";
import { setPageHover } from "@/flavors/fiducial/lib/chamber/hover";
import { liftOf, type Lift } from "@/flavors/fiducial/lib/chamber/lift";
import { createPortal, flushSync } from "react-dom";

import { forwardTypes, transitionName } from "@/lib/showcase/view-transition";
import {
  SharedTransition,
  useViewTransitionsAllowed,
} from "@/components/semantic/showcase/view-transition";

export type ReticleEvent = {
  /** The event's `data-scene-item`, as the plate's marks carry it. */
  item: string;
  figure: string;
  name: string;
  /** The project's slug: the event's sketch and name carry to its page. */
  slug: string;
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
 * After Enter opens an event, focus goes to its sheet's title once the
 * page is in, a frame after the router has placed its own focus. Bounded:
 * it gives up after a few seconds if the sheet never arrives.
 */
function focusSheetTitle() {
  const started = performance.now();
  const find = () => {
    const title = document.querySelector<HTMLElement>("[data-sheet-title]");
    if (title) {
      requestAnimationFrame(() => title.focus({ preventScroll: true }));
      return;
    }
    if (performance.now() - started < 4000) requestAnimationFrame(find);
  };
  requestAnimationFrame(find);
}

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
  const [keyed, setKeyed] = React.useState(false);
  const [lift, setLift] = React.useState<Lift | null>(null);
  const carries = useViewTransitionsAllowed();
  const activeRef = React.useRef(-1);

  const helpId = React.useId();

  React.useEffect(() => {
    setSlot(
      root.current?.querySelector<HTMLElement>("[data-scene-slot]") ?? null
    );
  }, []);

  // The keyboard's way in: the plate takes focus, the arrow keys step the
  // reticle from vertex to vertex along the beam (left to right as drawn),
  // Enter opens the event in it and Escape lifts the reticle off.
  React.useEffect(() => {
    if (!slot) return;
    slot.setAttribute("tabindex", "0");
    slot.setAttribute("role", "group");
    slot.setAttribute("aria-label", "The plate's events");
    slot.setAttribute("aria-describedby", helpId);
    const order = () => {
      const wide = slot.clientWidth > slot.clientHeight;
      return events
        .map((ev, i) => ({ i, u: (wide ? ev.wide : ev.tall)[0] }))
        .sort((a, b) => a.u - b.u)
        .map((e) => e.i);
    };
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const seq = order();
      const pos = seq.indexOf(activeRef.current);
      let next: number | undefined;
      if (e.key === "ArrowRight" || e.key === "ArrowDown")
        next = seq[pos < 0 ? 0 : Math.min(seq.length - 1, pos + 1)];
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp")
        next = seq[pos < 0 ? seq.length - 1 : Math.max(0, pos - 1)];
      else if (e.key === "Home") next = seq[0];
      else if (e.key === "End") next = seq[seq.length - 1];
      else if (e.key === "Enter" && activeRef.current >= 0) {
        e.preventDefault();
        root.current
          ?.querySelector<HTMLAnchorElement>("[data-reticle-link]")
          ?.click();
        focusSheetTitle();
        return;
      } else if (e.key === "Escape" && activeRef.current >= 0) {
        e.preventDefault();
        activeRef.current = -1;
        setActive(-1);
        setAt(null);
        return;
      } else return;
      e.preventDefault();
      const ev = next === undefined ? undefined : events[next];
      if (next === undefined || !ev) return;
      const wide = slot.clientWidth > slot.clientHeight;
      setAt(wide ? ev.wide : ev.tall);
      activeRef.current = next;
      setActive(next);
    };
    // The keys are shown on the plate while it has keyboard focus.
    const focus = () => setKeyed(slot.matches(":focus-visible"));
    const blur = () => setKeyed(false);
    slot.addEventListener("keydown", key);
    slot.addEventListener("focus", focus);
    slot.addEventListener("blur", blur);
    return () => {
      slot.removeEventListener("keydown", key);
      slot.removeEventListener("focus", focus);
      slot.removeEventListener("blur", blur);
      slot.removeAttribute("tabindex");
      slot.removeAttribute("role");
      slot.removeAttribute("aria-label");
      slot.removeAttribute("aria-describedby");
    };
  }, [slot, events, helpId]);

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
      <p id={helpId} hidden>
        Use the arrow keys to bring the reticle to each event in turn, and Enter
        to open its reconstruction.
      </p>
      <div className="fd-plate-reading" data-print="hide" aria-live="polite">
        <span aria-hidden className="fd-plate-reading-glyph">
          {current ? (
            <SharedTransition
              name={transitionName("fd-event-glyph", current.slug)}
              share="fd-carry"
            >
              {glyphs[active]}
            </SharedTransition>
          ) : null}
        </span>
        {current ? (
          <p key="reading">
            <span className="fd-plate-reading-where label">
              <span className="max-sm:hidden">In the reticle · </span>
              {current.figure}
            </span>{" "}
            <Link
              href={current.href}
              data-reticle-link
              transitionTypes={forwardTypes()}
              className="fd-plate-reading-link"
              onClick={(e) => {
                if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey)
                  return;
                // Lift the event's tracks before the page is captured, so
                // they leave the plate with its sketch and name.
                const next = carries && slot ? liftOf(slot, active) : null;
                if (!next) return;
                flushSync(() => setLift(next));
                // Still here once the carry is over (a navigation that did
                // not happen): put the tracks back on the plate.
                window.setTimeout(() => setLift(null), 1500);
              }}
            >
              <SharedTransition
                name={transitionName("fd-event-name", current.slug)}
                share="fd-carry"
              >
                <span className="fd-plate-reading-name">{current.name}</span>
              </SharedTransition>
              <span className="fd-plate-reading-cta label">
                <span className="max-sm:hidden"> · </span>Open the
                reconstruction
              </span>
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
      {slot && keyed
        ? createPortal(
            // The hidden description, shown: a pointer's own prompt is the
            // line above, and a finger never sees it.
            <p aria-hidden className="fd-plate-keys hidden fine:flex">
              <Kbd>←</Kbd>
              <Kbd>→</Kbd>
              <span>step through the events</span>
              <Kbd>Enter</Kbd>
              <span>opens</span>
              <Kbd>Esc</Kbd>
              <span>lifts</span>
            </p>,
            slot
          )
        : null}
      {slot && lift && current
        ? createPortal(
            <SharedTransition
              name={transitionName("fd-event-tracks", current.slug)}
              share="fd-carry"
            >
              <svg
                aria-hidden
                focusable="false"
                viewBox={lift.viewBox}
                preserveAspectRatio="xMidYMid slice"
                className="fd-plate-lift"
              >
                {lift.paths.map((p, i) => (
                  <path key={i} d={p.d} strokeWidth={p.w} />
                ))}
              </svg>
            </SharedTransition>,
            slot
          )
        : null}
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
