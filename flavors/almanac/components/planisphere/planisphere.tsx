"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CarriedNote } from "@/flavors/almanac/components/almanac/carried-note";
import { RingRange } from "@/flavors/almanac/components/almanac/ring-range";
import {
  carriedDate,
  carryDate,
  nearestIndex,
} from "@/flavors/almanac/lib/almanac-date";
import {
  coverAltitude,
  discFigure,
  discTurn,
  figuresUp,
  PLANI_FRAME,
  PLANI_SIZE,
  ringDelta,
  ringReading,
  ringSlots,
  slideLine,
  slotAt,
  wrap24,
} from "@/flavors/almanac/lib/planisphere";
import {
  generateSky,
  type Sky,
  type SkyProject,
} from "@/flavors/almanac/lib/sky";
import { cn } from "@/flavors/almanac/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

import { PlanisphereSvg } from "./planisphere-svg";

/** The drag's own range: many turns either way, so the ring never stops. */
const TURNS = 100;
const STEP = 0.1;
const round = (h: number) => Math.round(h * 10) / 10;
const C = PLANI_SIZE / 2;
/** The frame's measure: as wide as the column, as tall as the screen allows. */
const MEASURE = "max-w-[min(100%,calc((100svh-18rem)*94/70))]";
/** The whole disc, placed in the frame so the frame shows `PLANI_FRAME`. */
const DISC_IN_FRAME: React.CSSProperties = {
  width: `${(PLANI_SIZE / PLANI_FRAME.w) * 100}%`,
  left: `${(-PLANI_FRAME.x / PLANI_FRAME.w) * 100}%`,
  top: `${(-PLANI_FRAME.y / PLANI_FRAME.h) * 100}%`,
};
const FRAME_ASPECT: React.CSSProperties = {
  aspectRatio: `${PLANI_FRAME.w} / ${PLANI_FRAME.h}`,
};

/** How far from a star, in screen px, a press still picks its figure. */
const PICK_MOUSE = 20;
const PICK_TOUCH = 30;

/**
 * Every star the window shows at a setting, on the fixed cover about the
 * pole: the pointer picks the figure of the nearest one. Flat arrays, so a
 * pointer move only reads them.
 */
function pickTargets(sky: Sky, up: ReadonlySet<number>, lst: number) {
  const turn = (discTurn(lst) * Math.PI) / 180;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const xs: number[] = [];
  const ys: number[] = [];
  const cons: number[] = [];
  for (const c of sky.constellations) {
    if (!up.has(c.index)) continue;
    for (const s of discFigure(c).stars) {
      const x = s.x * cos - s.y * sin;
      const y = s.x * sin + s.y * cos;
      // A star the cover hides is not there to pick.
      if (coverAltitude(x, y) <= 0) continue;
      xs.push(x);
      ys.push(y);
      cons.push(c.index);
    }
  }
  return { xs, ys, cons };
}

const listRow = (slug: string) =>
  document.querySelector<HTMLElement>(
    `[data-project-list] [data-slug="${CSS.escape(slug)}"]`
  );

/**
 * Where on the screen the catalogue is read, px from the top: the middle,
 * except that where the page ends before the last row can reach the
 * middle, the line slides down over the last half screen of scroll so it
 * meets that row as the page stops. Rows pass it in order, none skipped.
 */
function readingLine(
  rows: Iterable<HTMLElement>,
  viewport: number,
  scrollLeft: number
) {
  const mid = viewport / 2;
  let lastRow: HTMLElement | null = null;
  for (const row of rows) lastRow = row;
  if (!lastRow) return mid;
  const r = lastRow.getBoundingClientRect();
  return slideLine(mid, (r.top + r.bottom) / 2, Math.max(0, scrollLeft));
}

/**
 * The projects index's star finder: turn the date ring (drag the disc, or
 * the range under it, or the year steps) and the figures rise and set in
 * the window by their year. The catalogue list beside it is the page; this
 * marks its rows above the horizon and lights a row's figure on hover or
 * focus. Picking a figure on the disc opens it; on wide screens, scrolling
 * the list turns the ring to the row read. Nothing animates at rest:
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
  // It opens on the almanac's date when another instrument set one: the
  // year's slot over the meridian.
  const [carried] = React.useState(() => carriedDate("planisphere"));
  const [turned, setTurned] = React.useState(() => {
    const dated = slots.filter((x) => x.year !== null);
    const i = carried
      ? nearestIndex(
          dated.map((x) => (x.year ?? 0) + 0.5),
          carried.year
        )
      : -1;
    const slot = dated[i];
    return slot ? round(slot.mid) : initialLst;
  });
  const [moves, setMoves] = React.useState(0);
  const folded = round(wrap24(turned));
  const lst = folded >= 24 ? 0 : folded;
  const turnTo = (next: number) => {
    if (next === turned) return;
    setTurned(next);
    setMoves((n) => n + 1);
    const year = slotAt(slots, wrap24(next))?.year;
    if (year != null) carryDate(year + 0.5, "planisphere", String(year));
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

  // Where the sticky disc sits beside the list (lg up), scrolling the
  // catalogue turns the ring: the row read at the middle of the screen
  // brings its figure over the meridian (and near the page's end the
  // reading line slides down, so the last row is read too). One timer per scroll pause, no
  // frames; a row the ring already shows does nothing.
  const follow = React.useRef(setValue);
  React.useEffect(() => {
    follow.current = setValue;
  });
  React.useEffect(() => {
    const wide = matchMedia("(width >= 64rem)");
    let timer = 0;
    let last = "";
    const read = () => {
      timer = 0;
      if (!wide.matches) return;
      const rows = document.querySelectorAll<HTMLElement>(
        "[data-project-list] [data-slug]"
      );
      const line = readingLine(
        rows,
        innerHeight,
        document.documentElement.scrollHeight - innerHeight - scrollY
      );
      let best: HTMLElement | null = null;
      let bestD = Infinity;
      for (const row of rows) {
        const r = row.getBoundingClientRect();
        const d = Math.abs((r.top + r.bottom) / 2 - line);
        if (d < bestD) {
          bestD = d;
          best = row;
        }
      }
      const slug = best?.dataset.slug ?? "";
      if (!slug || slug === last) return;
      last = slug;
      const c = sky.constellations.find((x) => x.slug === slug);
      if (c) follow.current(round(c.ra));
    };
    const onScroll = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(read, 140);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, [sky]);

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

  const targets = React.useMemo(
    () => pickTargets(sky, up, lst),
    [sky, up, lst]
  );

  /** The figure of the nearest star in the window within `reach` px, or -1. */
  const nearestStar = (x: number, y: number, reach: number) => {
    let best = -1;
    let bestD = reach * reach;
    for (let i = 0; i < targets.cons.length; i++) {
      const dx = (targets.xs[i] ?? 0) - x;
      const dy = (targets.ys[i] ?? 0) - y;
      const d = dx * dx + dy * dy;
      if (d <= bestD) {
        bestD = d;
        best = targets.cons[i] ?? -1;
      }
    }
    return best;
  };

  /**
   * The figure under a pointer. Figures drawn large overlap, so no area of
   * one may stand for another: a star right under the pointer picks its own
   * figure; else a name set on the cover picks its own; else the figure of
   * the nearest star within reach.
   */
  const figureAt = (event: React.PointerEvent | React.MouseEvent) => {
    const svg = event.currentTarget.querySelector("svg");
    if (!svg) return -1;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return -1;
    const unit = PLANI_SIZE / rect.width;
    const x = (event.clientX - rect.left) * unit - C;
    const y = (event.clientY - rect.top) * unit - C;
    // A click from a finger arrives as a PointerEvent too (where supported).
    const native = event.nativeEvent;
    const touch =
      native instanceof PointerEvent && native.pointerType === "touch";
    const reach = (touch ? PICK_TOUCH : PICK_MOUSE) * unit;
    const onStar = nearestStar(x, y, reach * 0.4);
    if (onStar !== -1) return onStar;
    const name =
      event.target instanceof Element
        ? event.target.closest<SVGElement>(".pl-name")
        : null;
    if (name?.dataset.slug) {
      const c = sky.constellations.find((x) => x.slug === name.dataset.slug);
      if (c && up.has(c.index)) return c.index;
    }
    return nearestStar(x, y, reach);
  };

  const step = (dir: 1 | -1) => {
    const slot = slotAt(slots, lst);
    const i = slot ? slots.indexOf(slot) : 0;
    const next = slots[(i + dir + slots.length) % slots.length];
    if (next) setValue(Math.round(next.mid * 10) / 10);
  };

  return (
    <div className={cn("planisphere-wrap", className)}>
      {/*
        The frame crops the cover's empty upper half; the disc inside it is
        whole and square, so a drag still turns about the pole.
      */}
      <div
        className={cn(
          "planisphere-frame relative mx-auto overflow-hidden",
          MEASURE
        )}
        style={FRAME_ASPECT}
      >
        <div
          ref={surfaceRef}
          aria-hidden
          data-dragging={dragging ? "" : undefined}
          data-pick={lit >= 0 ? "" : undefined}
          style={DISC_IN_FRAME}
          className="planisphere-surface absolute cursor-grab select-none data-dragging:cursor-grabbing data-pick:cursor-pointer"
          onPointerMove={(event) => {
            if (event.pointerType === "touch" || dragging) return;
            setLit(figureAt(event));
          }}
          onPointerLeave={() => setLit(-1)}
          onClick={(event) => {
            const c = sky.constellations[figureAt(event)];
            if (c) router.push(`/projects/${encodeURIComponent(c.slug)}`);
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
            framed
            className="block h-auto w-full"
          />
        </div>
      </div>
      <div
        className={cn(
          "mx-auto mt-4 grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1",
          MEASURE
        )}
      >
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
          <RingRange
            min={0}
            max={24 - STEP}
            step={STEP}
            value={lst}
            onChange={(event) => setValue(Number(event.currentTarget.value))}
            onValue={setValue}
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
            className="w-full"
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
      <CarriedNote
        date={moves === 0 ? carried : null}
        shown={String(slotAt(slots, lst)?.year ?? "")}
        className={cn("mx-auto mt-2", MEASURE)}
      />
      <p className={cn("mx-auto mt-3 text-soft", MEASURE)} aria-live="polite">
        <span className="caps text-ink">Above the horizon </span>
        {names.length ? names.join(", ") : "Nothing charted is up."}
      </p>
    </div>
  );
}
