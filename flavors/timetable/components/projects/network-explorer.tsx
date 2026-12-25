"use client";

import * as React from "react";
import { cn } from "@/flavors/timetable/lib/utils";

import { usePanZoom } from "@/components/semantic/showcase/use-pan-zoom";

type View = "map" | "departures";

export type NetworkExplorerProps = {
  /** The map's natural size in CSS px (its viewBox). */
  width: number;
  height: number;
  /** One card per station, shown while it is pointed at or focused. */
  cards: { slug: string; card: React.ReactNode }[];
  /** Shown before any station is chosen. */
  idle: React.ReactNode;
  /** Beside the card under the map: the key to the lines. */
  legend?: React.ReactNode;
  /** Where a frame too narrow for the whole map opens, in map px: the heart of the network. */
  focusX?: number;
  /** The departure board: the list view. */
  board: React.ReactNode;
  /** The map: the SVG and the station links. */
  children: React.ReactNode;
  className?: string;
};

/** The smallest scale the map opens at: below it the station names get hard to read. */
const MIN_FIT = 0.8;
const EDGE = 24;
/** The map frame is never shorter than this, so a phone shows a map, not a strip. */
const MIN_FRAME = 320;
const MIN_SCALE = MIN_FIT * 0.8;
const MAX_SCALE = 2.2;

const fitFor = (viewport: number, width: number) =>
  Math.min(1, Math.max(MIN_FIT, (viewport - EDGE * 2) / width));

/**
 * The projects index: the network map, panned and zoomed by
 * `usePanZoom`, with the station card beside it, and a "Departures" switch
 * to the board, which is the same list as a table. Without JS the map
 * scrolls sideways in its frame and every station is still a link.
 */
export function NetworkExplorer({
  width,
  height,
  cards,
  idle,
  board,
  legend,
  focusX,
  children,
  className,
}: NetworkExplorerProps) {
  const [picked, setView] = React.useState<View | null>(null);
  const linked = React.useSyncExternalStore(
    subscribeHash,
    boardInHash,
    () => false
  );
  const view: View = picked ?? (linked ? "departures" : "map");
  const [chosen, setChosen] = React.useState<string | null>(null);
  // A station holds keyboard focus: on a narrow screen its card docks to
  // the bottom of the viewport so it stays on screen beside the map.
  const [docked, setDocked] = React.useState(false);
  const [fit, setFit] = React.useState<{
    scale: number;
    x: number;
    w: number;
  } | null>(null);
  const frame = React.useRef<HTMLElement | null>(null);
  const viewHeight = fit
    ? Math.max(MIN_FRAME, Math.ceil(height * fit.scale))
    : undefined;
  const initial = fit
    ? {
        x: fit.x,
        y: Math.max(0, ((viewHeight ?? 0) - height * fit.scale) / 2),
        scale: fit.scale,
      }
    : undefined;
  const { viewportRef, contentRef, viewportProps, get, set, reset, zoomBy } =
    usePanZoom({
      initial,
      minScale: MIN_SCALE,
      maxScale: MAX_SCALE,
      bounds: (scale) => {
        const w = fit?.w ?? width;
        const h = viewHeight ?? height;
        const slackX = Math.max(0, w - width * scale);
        const slackY = Math.max(0, h - height * scale);
        return {
          minX: Math.min(slackX / 2, w - width * scale - EDGE),
          maxX: Math.max(slackX / 2, EDGE),
          minY: Math.min(slackY / 2, h - height * scale),
          maxY: Math.max(slackY / 2, 0),
        };
      },
    });
  const attach = React.useCallback(
    (el: HTMLElement | null) => {
      frame.current = el;
      viewportRef(el);
    },
    [viewportRef]
  );
  const setTransform = React.useEffectEvent(set);

  // Fit the map to its frame's width (never below a readable scale).
  React.useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const scale = fitFor(w, width);
      const x = openAt(w, width, scale, focusX ?? width / 2);
      setFit((prev) =>
        prev && prev.scale === scale && prev.x === x && prev.w === w
          ? prev
          : { scale, x, w }
      );
      const frameH = Math.max(MIN_FRAME, Math.ceil(height * scale));
      setTransform({ x, y: Math.max(0, (frameH - height * scale) / 2), scale });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, height, view, focusX]);

  const stationOf = (target: EventTarget | null) =>
    target instanceof Element
      ? target.closest<HTMLElement>("[data-station]")
      : null;

  /** Pans a station that sits off screen back into the frame. */
  const keepInFrame = (station: HTMLElement) => {
    const box = frame.current?.getBoundingClientRect();
    if (!box) return;
    const rect = station.getBoundingClientRect();
    const t = get();
    let dx = 0;
    let dy = 0;
    if (rect.left < box.left + EDGE) dx = box.left + EDGE - rect.left;
    else if (rect.right > box.right - EDGE) dx = box.right - EDGE - rect.right;
    if (rect.top < box.top) dy = box.top - rect.top;
    else if (rect.bottom > box.bottom) dy = box.bottom - rect.bottom;
    if (dx || dy) set({ x: t.x + dx, y: t.y + dy });
  };

  const onFocus = (event: React.FocusEvent) => {
    const station = stationOf(event.target);
    if (!station) return;
    setChosen(station.dataset.station ?? null);
    // Only keyboard focus docks the card and pans the station into the
    // frame. A tap focuses the link before its click lands: docking then
    // would cover the station (and a pan would move it) under the finger,
    // so the click would fall on the card and the station would not open.
    if (!station.matches(":focus-visible")) return;
    setDocked(true);
    keepInFrame(station);
  };

  /**
   * The zoom buttons zoom about the chosen station, so it stays where the
   * reader is looking; with none chosen, about the frame's centre.
   */
  const zoom = (factor: number) => {
    const el = frame.current;
    const station = chosen
      ? el?.querySelector<HTMLElement>(`[data-station="${CSS.escape(chosen)}"]`)
      : null;
    if (!el || !station) {
      zoomBy(factor);
      return;
    }
    const box = el.getBoundingClientRect();
    const rect = station.getBoundingClientRect();
    set(
      zoomAround(
        get(),
        factor,
        rect.left + rect.width / 2 - box.left,
        rect.top + rect.height / 2 - box.top
      )
    );
    keepInFrame(station);
  };

  const pick = (next: View) => {
    setView(next);
    // The view is linkable: #departures opens the board, no hash the map.
    const { pathname, search, hash } = window.location;
    const keep = next === "departures" && hash.startsWith("#platform=");
    const url = `${pathname}${search}${
      next === "departures" ? (keep ? hash : "#departures") : ""
    }`;
    window.history.replaceState(window.history.state, "", url);
  };

  const onToggleKey = (event: React.KeyboardEvent) => {
    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const next: View = view === "map" ? "departures" : "map";
    pick(next);
    event.currentTarget
      .querySelector<HTMLElement>(`[data-view-option="${next}"]`)
      ?.focus();
  };
  const onBlur = (event: React.FocusEvent) => {
    const next = event.relatedTarget;
    if (!(next instanceof Node) || !event.currentTarget.contains(next))
      setDocked(false);
  };
  const onPointerOver = (event: React.PointerEvent) => {
    if (event.pointerType === "touch") return;
    const station = stationOf(event.target);
    if (station) setChosen(station.dataset.station ?? null);
  };

  const card = cards.find((c) => c.slug === chosen)?.card ?? idle;
  const overflows = fit ? width * fit.scale + EDGE * 2 > fit.w : false;

  return (
    <div className={className} data-network-explorer data-view={view}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="radiogroup"
          aria-label="Show the projects as"
          onKeyDown={onToggleKey}
          className="inline-flex gap-1 rounded-md bg-ground p-1 shadow-[inset_0_0_0_1.5px_var(--color-rule)]"
        >
          {(
            [
              ["map", "Network map"],
              ["departures", "Departures"],
            ] satisfies [View, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={view === value}
              tabIndex={view === value ? 0 : -1}
              data-view-option={value}
              onClick={() => pick(value)}
              className={cn(
                "min-h-11 rounded-sm px-4 font-mono text-mono-sm font-bold tracking-[0.06em] uppercase transition-colors",
                view === value
                  ? "bg-signal text-signal-ink"
                  : "text-ink-soft fine:hover:text-ink"
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {view === "map" ? (
          <div
            role="group"
            aria-label="Map view"
            className="flex items-center gap-1"
          >
            <MapButton label="Zoom in" onClick={() => zoom(1.25)}>
              +
            </MapButton>
            <MapButton label="Zoom out" onClick={() => zoom(0.8)}>
              −
            </MapButton>
            <MapButton label="Fit the map" onClick={() => reset()}>
              ⤢
            </MapButton>
          </div>
        ) : null}
      </div>

      <div hidden={view !== "map"} className="mt-5">
        <section
          ref={attach}
          {...viewportProps}
          role="region"
          aria-roledescription="map"
          aria-label="Project network map. Drag to pan; with the map focused, arrow keys pan, plus and minus zoom, 0 fits."
          aria-describedby="network-help"
          data-live={fit ? "" : undefined}
          data-overflows={overflows ? "" : undefined}
          onFocus={onFocus}
          onBlur={onBlur}
          onPointerOver={onPointerOver}
          style={viewHeight ? { height: viewHeight } : undefined}
          className="relative cursor-grab overflow-x-auto overflow-y-hidden rounded-lg bg-surface shadow-[inset_0_0_0_1.5px_var(--color-rule)] outline-offset-2 active:cursor-grabbing data-live:overflow-hidden"
        >
          <div ref={contentRef} style={{ width, height }}>
            {children}
          </div>
          {overflows ? (
            <>
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-linear-to-r from-surface to-transparent"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 right-0 flex w-16 items-end justify-end bg-linear-to-l from-surface to-transparent p-2 font-mono text-mono-xs font-semibold text-ink-soft"
              >
                Drag ↔
              </span>
            </>
          ) : null}
        </section>
        <p
          id="network-help"
          className="mt-3 font-mono text-mono-xs text-ink-soft"
        >
          Lines are shared technologies; a station on several lines is an
          interchange.{" "}
          <span className="hidden fine:inline">
            Point at or tab to a station for its card.
          </span>
          <span className="fine:hidden">Tap a station for its card.</span>
        </p>
        <div className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-[24rem_minmax(0,1fr)]">
          <div
            aria-live="polite"
            data-docked={docked && chosen ? "" : undefined}
            className="min-w-0 max-lg:data-docked:fixed max-lg:data-docked:inset-x-3 max-lg:data-docked:bottom-3 max-lg:data-docked:z-40 max-lg:data-docked:shadow-board"
          >
            {card}
          </div>
          {legend}
        </div>
      </div>

      <div hidden={view !== "departures"} className="mt-5">
        {board}
      </div>
    </div>
  );
}

/**
 * Where the map opens: centred in a frame wide enough for all of it. In a
 * narrower frame it opens at its left edge, where the lines' roundels are,
 * when `focus` is on screen from there; otherwise centred on `focus`, kept
 * inside the map's own edges.
 */
export function openAt(
  frame: number,
  width: number,
  scale: number,
  focus: number
) {
  const span = width * scale;
  if (span + EDGE * 2 <= frame) return (frame - span) / 2;
  if (focus * scale + EDGE * 2 <= frame) return EDGE;
  const x = frame / 2 - focus * scale;
  return Math.min(EDGE, Math.max(frame - span - EDGE, x));
}

/**
 * The transform that scales by `factor` about the point (px, py) in the
 * frame, so whatever is under that point stays under it.
 */
export function zoomAround(
  t: { x: number; y: number; scale: number },
  factor: number,
  px: number,
  py: number
) {
  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, t.scale * factor));
  const ratio = scale / t.scale;
  return {
    scale,
    x: px - (px - t.x) * ratio,
    y: py - (py - t.y) * ratio,
  };
}

/** A #platform= filter or #departures opens the board. */
function boardInHash() {
  const hash = window.location.hash;
  return hash === "#departures" || hash.startsWith("#platform=");
}

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function MapButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-md bg-ground text-lg leading-none font-bold shadow-[inset_0_0_0_1.5px_var(--color-rule)] fine:hover:bg-surface"
    >
      <span aria-hidden>{children}</span>
    </button>
  );
}
