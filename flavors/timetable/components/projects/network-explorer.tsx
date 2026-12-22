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
  const initial = fit ? { x: fit.x, y: 0, scale: fit.scale } : undefined;
  const { viewportRef, contentRef, viewportProps, get, set, reset, zoomBy } =
    usePanZoom({
      initial,
      minScale: MIN_FIT * 0.8,
      maxScale: 2.2,
      bounds: (scale) => {
        const w = fit?.w ?? width;
        const h = height * (fit?.scale ?? 1);
        const slack = Math.max(0, w - width * scale);
        return {
          minX: Math.min(slack / 2, w - width * scale - EDGE),
          maxX: Math.max(slack / 2, EDGE),
          minY: Math.min(0, h - height * scale),
          maxY: 0,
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
      setTransform({ x, y: 0, scale });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, view, focusX]);

  const stationOf = (target: EventTarget | null) =>
    target instanceof Element
      ? target.closest<HTMLElement>("[data-station]")
      : null;

  const onFocus = (event: React.FocusEvent) => {
    const station = stationOf(event.target);
    if (!station) return;
    setChosen(station.dataset.station ?? null);
    setDocked(true);
    // Bring a station focused off screen into the frame.
    const box = frame.current?.getBoundingClientRect();
    const rect = station.getBoundingClientRect();
    if (!box) return;
    const t = get();
    let dx = 0;
    let dy = 0;
    if (rect.left < box.left + EDGE) dx = box.left + EDGE - rect.left;
    else if (rect.right > box.right - EDGE) dx = box.right - EDGE - rect.right;
    if (rect.top < box.top) dy = box.top - rect.top;
    else if (rect.bottom > box.bottom) dy = box.bottom - rect.bottom;
    if (dx || dy) set({ x: t.x + dx, y: t.y + dy });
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
  const viewHeight = fit ? Math.ceil(height * fit.scale) : undefined;

  return (
    <div className={className} data-network-explorer data-view={view}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Show the projects as"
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
              aria-pressed={view === value}
              onClick={() => setView(value)}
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
            <MapButton label="Zoom in" onClick={() => zoomBy(1.25)}>
              +
            </MapButton>
            <MapButton label="Zoom out" onClick={() => zoomBy(0.8)}>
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
          onFocus={onFocus}
          onBlur={onBlur}
          onPointerOver={onPointerOver}
          style={viewHeight ? { height: viewHeight } : undefined}
          className="relative cursor-grab overflow-x-auto overflow-y-hidden rounded-lg bg-surface shadow-[inset_0_0_0_1.5px_var(--color-rule)] outline-offset-2 active:cursor-grabbing data-live:overflow-hidden"
        >
          <div ref={contentRef} style={{ width, height }}>
            {children}
          </div>
        </section>
        <p
          id="network-help"
          className="mt-3 font-mono text-mono-xs text-ink-soft"
        >
          Lines are shared technologies; a station on several lines is an
          interchange. Point at or tab to a station for its card.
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
 * Where the map opens: centred in a frame wide enough for all of it,
 * otherwise centred on `focus`, kept inside the map's own edges.
 */
export function openAt(
  frame: number,
  width: number,
  scale: number,
  focus: number
) {
  const span = width * scale;
  if (span + EDGE * 2 <= frame) return (frame - span) / 2;
  const x = frame / 2 - focus * scale;
  return Math.min(EDGE, Math.max(frame - span - EDGE, x));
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
