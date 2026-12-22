"use client";

import * as React from "react";
import type { Side } from "@/flavors/enfilade/lib/gallery";
import {
  angleAt,
  fractionAt,
  MAP,
  mapPoint,
  nearestStop,
} from "@/flavors/enfilade/lib/room";
import {
  currentAngle,
  onOrbit,
  setOrbit,
} from "@/flavors/enfilade/lib/scene/orbit";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";
import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";
import { useMotionOn } from "@/components/semantic/use-root-data";

import type { GuideStop } from "./guide-map";

/**
 * Walks the visitor round the work. Reading a stop's wall text (its section
 * crossing the upper third of the screen) moves the eye to that stop; a
 * stop on the plan scrolls to its text; dragging across the plan, or the
 * range under it, walks freely round the arc. Everything it changes is the
 * orbit store, the marker's position and the stops' `data-current`.
 */
export function GuideDriver({
  stops,
  angles,
  side,
  compact = false,
}: {
  stops: readonly GuideStop[];
  angles: readonly number[];
  side: Side;
  /** The phone's plan: the range keeps its label for assistive tech only. */
  compact?: boolean;
}) {
  const ids = React.useMemo(() => stops.map((stop) => stop.id), [stops]);
  const { index } = useSectionProgress(ids, { line: 0.4 });
  const motion = useMotionOn();
  const fraction = React.useSyncExternalStore(
    onOrbit,
    () => fractionAt(currentAngle()),
    () => fractionAt(angles[0] ?? 0)
  );
  const root = React.useRef<HTMLSpanElement>(null);
  const stand = setOrbit;

  // Reading a stop's text walks there.
  React.useEffect(() => {
    const i = Math.max(0, index);
    stand(angles[i] ?? 0, i);
  }, [index, angles, stand]);

  // The marker and the lit stop follow the store, whoever moved it.
  React.useEffect(() => {
    const guide = root.current?.closest<HTMLElement>("[data-guide]");
    if (!guide) return;
    const marker = guide.querySelector<HTMLElement>("[data-guide-marker]");
    const links = [
      ...guide.querySelectorAll<HTMLAnchorElement>("[data-guide-stop]"),
    ];
    const paint = () => {
      const angle = currentAngle();
      const at = mapPoint(angle, side);
      if (marker) {
        marker.style.left = `${(at.x / MAP.width) * 100}%`;
        marker.style.top = `${(at.y / MAP.height) * 100}%`;
      }
      const near = nearestStop(angles, angle);
      links.forEach((link, i) => {
        link.toggleAttribute("data-current", i === near);
        if (i === near) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    };
    paint();
    const off = onOrbit(paint);
    // A stop on the plan scrolls to its text; arriving there walks the eye.
    const click = (e: Event) => {
      const link =
        e.target instanceof Element
          ? e.target.closest<HTMLAnchorElement>("[data-guide-stop]")
          : null;
      if (!link) return;
      const id = link.hash.slice(1);
      const section = document.getElementById(id);
      if (!section) return;
      e.preventDefault();
      section.scrollIntoView({
        behavior: motion ? "smooth" : "auto",
        block: "start",
      });
      section.focus({ preventScroll: true });
      const i = Number(link.dataset.guideStop);
      stand(angles[i] ?? 0, i);
    };
    guide.addEventListener("click", click);
    return () => {
      off();
      guide.removeEventListener("click", click);
    };
  }, [angles, side, motion, stand]);

  // Free walking: drag across the plan (the door side to the far side) or
  // use the range; the plates follow the nearest stop.
  const walk = useDragValue({
    min: 0,
    max: 100,
    value: fraction,
    onChange: (value) => {
      const angle = angleAt(value);
      stand(angle, nearestStop(angles, angle));
    },
    axis: "x",
    span: 260,
  });
  // The plan is drawn on the server; lend it to the drag once mounted.
  const { surfaceRef } = walk;
  React.useEffect(() => {
    const surface = root.current
      ?.closest("[data-guide]")
      ?.querySelector<HTMLElement>("[data-guide-surface]");
    surfaceRef(surface ?? null);
    return () => surfaceRef(null);
  }, [surfaceRef]);

  const near = nearestStop(angles, angleAt(fraction));
  return (
    <span ref={root} className="mt-2 block">
      <label className="flex items-center gap-3 text-sm text-soft">
        <span className="shrink-0 smallcaps">Walk round</span>
        <input
          {...walk.inputProps}
          type="range"
          aria-valuetext={`Near stop ${near + 1}: ${stops[near]?.title ?? ""}`}
          className={
            compact ? "h-6 w-full accent-patina" : "h-11 w-full accent-patina"
          }
        />
      </label>
    </span>
  );
}
