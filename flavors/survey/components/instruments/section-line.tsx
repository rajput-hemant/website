"use client";

import * as React from "react";
import { screenY, SHEET } from "@/flavors/survey/lib/relief";
import { crestY, cut, CUT_H, type CutHill } from "@/flavors/survey/lib/section";

import {
  useRangeScrub,
  valueAt,
} from "@/components/semantic/showcase/use-range-scrub";
import { useFinePointer } from "@/components/semantic/use-media-query";

function isHill(value: unknown): value is CutHill {
  if (typeof value !== "object" || value === null) return false;
  const v: Record<string, unknown> = { ...value };
  return (
    typeof v.x === "number" &&
    typeof v.p === "number" &&
    typeof v.sx === "number" &&
    typeof v.h === "number" &&
    typeof v.company === "string"
  );
}

function readHills(raw: string | undefined): CutHill[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isHill) : [];
  } catch {
    return [];
  }
}

const nums = (raw: string | undefined) =>
  (raw ?? "").split(" ").map(Number).filter(Number.isFinite);

/**
 * The section line on /work: the cutting line drawn across the band of
 * relief, and the section under it redrawn from the same hills as the line
 * moves north and south. A range input owns the value (keyboard, screen
 * readers, touch); a mouse or pen can also press on the relief to set the
 * line where it presses and drag it there.
 */
export function SectionLine({ host }: { host: HTMLElement }) {
  const figure = host.closest<HTMLElement>("[data-section]");
  const [setup] = React.useState(() => {
    const [x0 = SHEET.X0, x1 = SHEET.X1, top = 8] = nums(figure?.dataset.span);
    const [north = 36, south = 212] = nums(figure?.dataset.lanes);
    return {
      hills: readHills(figure?.dataset.hills),
      x0,
      x1,
      top,
      north,
      south,
      start: Number(figure?.dataset.p ?? north),
    };
  });
  const [p, setP] = React.useState(setup.start);
  const id = React.useId();
  // Pressing on the relief is a mouse and pen gesture: no hint for a finger.
  const fine = useFinePointer();
  // The range's own pointer input is off: a finger moves the line only on a
  // tap or a sideways drag, so a scroll swipe that starts on it scrolls.
  const scrub = useRangeScrub({
    onScrub: (share) => setP(valueAt(share, setup.north, setup.south, 2)),
  });

  const section = React.useMemo(
    () => cut(setup.hills, p, setup.x0, setup.x1, setup.top),
    [setup, p]
  );

  // Redraw the server-rendered section and the line on the band.
  React.useEffect(() => {
    if (!figure) return;
    figure.querySelector("[data-cut-line]")?.setAttribute("d", section.line);
    figure.querySelector("[data-cut-fill]")?.setAttribute("d", section.fill);
    const at = figure.querySelector("[data-section-at]");
    if (at)
      at.textContent = `Northing ${String(Math.round(p)).padStart(3, "0")}`;
    const labels = figure.querySelector("[data-cut-labels]");
    if (labels) {
      labels.replaceChildren(
        ...section.crests.map((c) => {
          const span = document.createElement("span");
          span.className =
            "halo absolute -translate-x-1/2 -translate-y-full font-serif text-sm whitespace-nowrap text-ink italic";
          span.style.left = `${c.at * 100}%`;
          span.style.top = `${(crestY(c.h, setup.top) / CUT_H) * 100}%`;
          span.style.marginTop = `-${c.row * 1.3}em`;
          span.textContent = c.company;
          return span;
        })
      );
    }
    const list = figure.querySelector("[data-cut-crests]");
    if (list) {
      list.replaceChildren(
        ...section.crests.map((c) => {
          const li = document.createElement("li");
          li.textContent = `${c.company}, ${c.h} months high on this line`;
          return li;
        })
      );
    }
    document
      .querySelector("[data-cut-mark]")
      ?.setAttribute("transform", `translate(0 ${screenY(p).toFixed(1)})`);
  }, [figure, section, p, setup.top]);

  // Press and drag on the band's relief (mouse or pen) to place the line.
  React.useEffect(() => {
    const slot = document.querySelector<HTMLElement>(
      '[data-ground-band="work"] [data-scene-slot]'
    );
    const overlay = slot?.querySelector<SVGSVGElement>("[data-band-overlay]");
    if (!slot || !overlay) return;
    let active = -1;
    const place = (event: PointerEvent) => {
      const ctm = overlay.getScreenCTM();
      if (!ctm) return;
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
        ctm.inverse()
      );
      const next = (point.y - SHEET.Y0) / SHEET.YS;
      setP(Math.round(Math.min(setup.south, Math.max(setup.north, next))));
    };
    const down = (event: PointerEvent) => {
      if (event.pointerType === "touch" || event.button !== 0) return;
      active = event.pointerId;
      slot.setPointerCapture(active);
      place(event);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId === active) place(event);
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId !== active) return;
      active = -1;
      slot.releasePointerCapture(event.pointerId);
    };
    slot.style.cursor = "row-resize";
    slot.addEventListener("pointerdown", down);
    slot.addEventListener("pointermove", move);
    slot.addEventListener("pointerup", up);
    slot.addEventListener("pointercancel", up);
    return () => {
      slot.style.cursor = "";
      slot.removeEventListener("pointerdown", down);
      slot.removeEventListener("pointermove", move);
      slot.removeEventListener("pointerup", up);
      slot.removeEventListener("pointercancel", up);
    };
  }, [setup]);

  const crossing = section.crests.length
    ? section.crests.map((c) => `${c.company} ${c.h} months`).join(", ")
    : "level ground";

  return (
    <div className="mt-4 grid gap-2 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-4">
      <label htmlFor={id} className="caps text-ink-soft">
        Move the cutting line
      </label>
      <div className="flex items-center gap-3">
        <span aria-hidden className="caps text-ink-faint">
          N
        </span>
        <div
          {...scrub}
          className="flex min-w-0 flex-1 cursor-pointer touch-pan-y"
        >
          <input
            id={id}
            type="range"
            min={setup.north}
            max={setup.south}
            step={2}
            value={p}
            aria-valuetext={`Northing ${Math.round(p)}, crossing ${crossing}`}
            onChange={(event) => setP(Number(event.currentTarget.value))}
            className="pointer-events-none h-11 w-full min-w-0 accent-revision"
          />
        </div>
        <span aria-hidden className="caps text-ink-faint">
          S
        </span>
      </div>
      {fine ? (
        <p className="caps text-ink-faint">Or press on the relief</p>
      ) : null}
    </div>
  );
}
