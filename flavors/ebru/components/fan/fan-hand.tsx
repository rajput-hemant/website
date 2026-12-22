"use client";

import * as React from "react";
import {
  bladeAt,
  bladeForKey,
  SPREAD_MAX,
  SPREAD_MIN,
} from "@/flavors/ebru/lib/fan";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

const BLADE = "[data-project]";
const LINK = "a[data-project-link]";

/**
 * The hand on the fan deck. Spread it by dragging sideways over it (a
 * finger too: vertical swipes still scroll), by a sideways wheel or
 * trackpad swipe, or with the range under it. The blade under a mouse or
 * pen lifts out of the fan, read by its angle about the rivet so the
 * lifted blade never hides its neighbour from the hand. A tap pulls a
 * blade free (a second tap opens it); focus lifts the focused blade, and
 * the arrow keys walk the blades. All of it writes attributes and one
 * custom property; the layout is CSS.
 */
export function FanHand({ count, spread }: { count: number; spread: number }) {
  const here = React.useRef<HTMLDivElement>(null);
  const fan = React.useRef<HTMLElement | null>(null);
  const drag = useDragValue({
    min: SPREAD_MIN,
    max: SPREAD_MAX,
    step: 0.01,
    defaultValue: spread,
    span: 420,
  });
  const { surfaceRef, value } = drag;
  const spreadNow = React.useEffectEvent(() => value);
  const spreadBy = React.useEffectEvent((delta: number) =>
    drag.setValue(value + delta)
  );

  React.useEffect(() => {
    fan.current?.style.setProperty("--spread", String(value));
  }, [value]);

  React.useEffect(() => {
    const el = here.current
      ?.closest(".eb-fan-wrap")
      ?.querySelector<HTMLElement>("[data-eb-fan]");
    if (!el) return;
    fan.current = el;
    surfaceRef(el);
    const deck = el.closest<HTMLElement>(".eb-deck");
    const rivet = el.querySelector<HTMLElement>(".eb-rivet");
    const blades = [...el.querySelectorAll<HTMLElement>(BLADE)];
    el.dataset.fanLive = "";

    let lifted = -1;
    let pulled = -1;
    let shown = -1;
    let lastPointer = "mouse";

    const show = (index: number) => {
      if (index === shown || !deck) return;
      deck
        .querySelector(`[data-reading="${shown}"]`)
        ?.removeAttribute("data-show");
      shown = index;
      deck
        .querySelector(`[data-reading="${index}"]`)
        ?.setAttribute("data-show", "");
    };
    const lift = (index: number) => {
      if (index === lifted) return;
      blades[lifted]?.removeAttribute("data-lift");
      lifted = index;
      blades[index]?.setAttribute("data-lift", "");
      if (index >= 0) show(index);
      else if (pulled >= 0) show(pulled);
    };
    const pull = (index: number) => {
      blades[pulled]?.removeAttribute("data-pulled");
      pulled = index;
      blades[index]?.setAttribute("data-pulled", "");
      if (index >= 0) show(index);
    };
    show(0);

    const move = (e: PointerEvent) => {
      lastPointer = e.pointerType;
      if (e.pointerType === "touch" || !rivet) return;
      const r = rivet.getBoundingClientRect();
      const length = blades[0]?.offsetHeight ?? 0;
      lift(
        bladeAt(
          e.clientX - (r.left + r.width / 2),
          e.clientY - (r.top + r.height / 2),
          spreadNow(),
          count,
          length
        )
      );
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType !== "touch") lift(-1);
    };
    const down = (e: PointerEvent) => {
      lastPointer = e.pointerType;
    };
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || !(e.target instanceof Element)) return;
      const blade = e.target.closest<HTMLElement>(BLADE);
      if (!blade) return;
      const index = blades.indexOf(blade);
      const link = blade.querySelector<HTMLElement>(LINK);
      if (index < 0 || !link) return;
      if (lastPointer === "touch" && index !== pulled) {
        // The first tap pulls the blade free; the next opens it.
        e.preventDefault();
        pull(index);
        return;
      }
      // The link is the tip and the named edge; the rest of the blade opens
      // the same link.
      if (e.target.closest(LINK) === null) {
        e.preventDefault();
        link.click();
      }
    };
    const focus = (e: FocusEvent) => {
      if (!(e.target instanceof Element) || !e.target.matches(LINK)) return;
      const blade = e.target.closest<HTMLElement>(BLADE);
      if (blade) lift(blades.indexOf(blade));
    };
    const blur = (e: FocusEvent) => {
      if (e.relatedTarget instanceof Node && el.contains(e.relatedTarget))
        return;
      lift(-1);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && pulled >= 0) {
        pull(-1);
        return;
      }
      if (!(e.target instanceof Element) || !e.target.matches(LINK)) return;
      const blade = e.target.closest<HTMLElement>(BLADE);
      const to = bladeForKey(e.key, blade ? blades.indexOf(blade) : 0, count);
      if (to === null) return;
      e.preventDefault();
      blades[to]?.querySelector<HTMLElement>(LINK)?.focus();
    };
    const wheel = (e: WheelEvent) => {
      // Only a sideways swipe spreads the fan; up and down scroll the page.
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      spreadBy(e.deltaX / 600);
    };

    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerdown", down, { passive: true });
    el.addEventListener("pointerleave", leave);
    el.addEventListener("click", click, true);
    el.addEventListener("focusin", focus);
    el.addEventListener("focusout", blur);
    el.addEventListener("keydown", key);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("click", click, true);
      el.removeEventListener("focusin", focus);
      el.removeEventListener("focusout", blur);
      el.removeEventListener("keydown", key);
      el.removeEventListener("wheel", wheel);
      for (const blade of blades) {
        blade.removeAttribute("data-lift");
        blade.removeAttribute("data-pulled");
      }
      delete el.dataset.fanLive;
      surfaceRef(null);
      fan.current = null;
    };
  }, [count, surfaceRef]);

  return (
    <div ref={here} className="eb-fan-hand">
      <label className="eb-spread">
        <span className="label">Spread the fan</span>
        <input {...drag.inputProps} className="eb-spread-input" />
      </label>
      <p className="label">
        <span className="fine:hidden">
          Swipe sideways to spread it; tap a sheet to pull it free
        </span>
        <span className="hidden fine:inline">
          Point along the fan to lift a sheet; drag sideways to spread it
        </span>
      </p>
    </div>
  );
}
