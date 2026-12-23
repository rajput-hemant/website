"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  figuresUp,
  ringDelta,
  ringReading,
  ringSlots,
  slotAt,
  wrap24,
} from "@/flavors/almanac/lib/planisphere";
import { generateSky, type SkyProject } from "@/flavors/almanac/lib/sky";
import { cn } from "@/flavors/almanac/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

import { PlanisphereSvg } from "./planisphere-svg";

/** The drag's own range: many turns either way, so the ring never stops. */
const TURNS = 100;
const STEP = 0.1;
const round = (h: number) => Math.round(h * 10) / 10;

const listRow = (slug: string) =>
  document.querySelector<HTMLElement>(
    `[data-project-list] [data-slug="${CSS.escape(slug)}"]`
  );

/**
 * The projects index's star finder: turn the date ring (drag the disc, or
 * the range under it, or the year steps) and the figures rise and set in
 * the window by their year. The catalogue list beside it is the page; this
 * marks its rows above the horizon and lights a row's figure on hover or
 * focus. Picking a figure on the disc opens it. Nothing animates at rest:
 * the turn is one CSS transform, eased by a transition.
 */
export function Planisphere({
  projects,
  initialLst,
  className,
}: {
  projects: readonly SkyProject[];
  initialLst: number;
  className?: string;
}) {
  const router = useRouter();
  const sky = React.useMemo(() => generateSky(projects), [projects]);
  const slots = React.useMemo(() => ringSlots(sky), [sky]);
  // The ring has no ends: `turned` counts hours without folding them, so the
  // disc always eases the short way round, and the setting is it mod 24.
  const [turned, setTurned] = React.useState(initialLst);
  const [moves, setMoves] = React.useState(0);
  const folded = round(wrap24(turned));
  const lst = folded >= 24 ? 0 : folded;
  const turnTo = (next: number) => {
    if (next === turned) return;
    setTurned(next);
    setMoves((n) => n + 1);
  };
  const { surfaceRef, dragging } = useDragValue({
    min: -24 * TURNS,
    max: 24 * TURNS,
    step: STEP,
    value: turned,
    onChange: turnTo,
    axis: "angle",
    // A full turn of the disc is a full turn of the ring.
    angleSpan: -360 * 2 * TURNS,
    span: 900 * 2 * TURNS,
  });
  /** Sets the ring to `h` (any hour), the short way round from where it is. */
  const setValue = (h: number) => turnTo(round(turned + ringDelta(lst, h)));
  const up = React.useMemo(() => new Set(figuresUp(sky, lst)), [sky, lst]);
  const [lit, setLit] = React.useState(-1);
  const reading = ringReading(slots, lst);
  const names = sky.constellations
    .filter((c) => up.has(c.index))
    .map((c) => c.name);
  const summary = names.length
    ? `${reading}: ${names.length} above the horizon, ${names.join(", ")}`
    : `${reading}: no figure above the horizon`;

  // The list's rows follow the window.
  React.useEffect(() => {
    for (const c of sky.constellations) {
      listRow(c.slug)
        ?.querySelector("[data-horizon]")
        ?.toggleAttribute("data-up", up.has(c.index));
    }
  }, [sky, up]);

  // A row lights its figure on hover or focus; a figure lights its row.
  React.useEffect(() => {
    const list = document.querySelector<HTMLElement>("[data-project-list]");
    if (!list) return;
    const over = (event: Event) => {
      const row =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>("[data-slug]")
          : null;
      const c = row
        ? sky.constellations.find((x) => x.slug === row.dataset.slug)
        : null;
      setLit(c ? c.index : -1);
    };
    const out = () => setLit(-1);
    list.addEventListener("pointerover", over);
    list.addEventListener("focusin", over);
    list.addEventListener("pointerleave", out);
    list.addEventListener("focusout", out);
    return () => {
      list.removeEventListener("pointerover", over);
      list.removeEventListener("focusin", over);
      list.removeEventListener("pointerleave", out);
      list.removeEventListener("focusout", out);
    };
  }, [sky]);

  React.useEffect(() => {
    for (const c of sky.constellations) {
      listRow(c.slug)?.toggleAttribute("data-lit", c.index === lit);
    }
  }, [sky, lit]);

  const figureAt = (target: EventTarget | null) => {
    const g =
      target instanceof Element
        ? target.closest<SVGElement>(".pl-fig, .pl-name")
        : null;
    return g?.dataset.slug ?? null;
  };

  const step = (dir: 1 | -1) => {
    const slot = slotAt(slots, lst);
    const i = slot ? slots.indexOf(slot) : 0;
    const next = slots[(i + dir + slots.length) % slots.length];
    if (next) setValue(Math.round(next.mid * 10) / 10);
  };

  return (
    <div className={cn("planisphere-wrap", className)}>
      <div
        ref={surfaceRef}
        aria-hidden
        data-dragging={dragging ? "" : undefined}
        className="planisphere-surface relative mx-auto max-w-[min(100%,calc(100svh-13rem))] cursor-grab select-none data-dragging:cursor-grabbing"
        onPointerMove={(event) => {
          if (event.pointerType === "touch" || dragging) return;
          const slug = figureAt(event.target);
          const c = slug
            ? sky.constellations.find((x) => x.slug === slug)
            : null;
          setLit(c && up.has(c.index) ? c.index : -1);
        }}
        onPointerLeave={() => setLit(-1)}
        onClick={(event) => {
          const slug = figureAt(event.target);
          const c = slug
            ? sky.constellations.find((x) => x.slug === slug)
            : null;
          if (c && up.has(c.index)) {
            router.push(`/projects/${encodeURIComponent(c.slug)}`);
          }
        }}
      >
        <PlanisphereSvg
          sky={sky}
          slots={slots}
          lst={lst}
          turn={-turned * 15}
          up={up}
          lit={lit}
          names={!dragging}
          namesKey={moves}
          className="block h-auto w-full"
        />
      </div>
      <div className="mx-auto mt-4 grid max-w-[min(100%,calc(100svh-13rem))] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
        <button
          type="button"
          onClick={() => step(-1)}
          className="press inline-flex size-11 items-center justify-center border border-line-strong text-ink fine:hover:border-ink"
        >
          <span aria-hidden>←</span>
          <span className="sr-only">An earlier year</span>
        </button>
        <label className="grid min-w-0 gap-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="caps">Date ring</span>
            <span className="italic-serif text-lead text-ink" aria-hidden>
              {reading}
            </span>
          </span>
          <input
            type="range"
            min={0}
            max={24 - STEP}
            step={STEP}
            value={lst}
            onChange={(event) => setValue(Number(event.currentTarget.value))}
            onKeyDown={(event) => {
              // Past either end the ring comes round again.
              const up = event.key === "ArrowRight" || event.key === "ArrowUp";
              const down =
                event.key === "ArrowLeft" || event.key === "ArrowDown";
              if ((up && lst >= 24 - STEP) || (down && lst <= 0)) {
                event.preventDefault();
                setValue(lst + (up ? STEP : -STEP));
              }
            }}
            aria-valuetext={summary}
            className="ring-range w-full"
          />
        </label>
        <button
          type="button"
          onClick={() => step(1)}
          className="press inline-flex size-11 items-center justify-center border border-line-strong text-ink fine:hover:border-ink"
        >
          <span aria-hidden>→</span>
          <span className="sr-only">A later year</span>
        </button>
      </div>
      <p
        className="mx-auto mt-3 max-w-[min(100%,calc(100svh-13rem))] text-soft"
        aria-live="polite"
      >
        <span className="caps text-ink">Above the horizon </span>
        {names.length ? names.join(", ") : "Nothing charted is up."}
      </p>
    </div>
  );
}
