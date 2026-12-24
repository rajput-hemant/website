"use client";

import * as React from "react";
import { LazySceneLoader } from "@/flavors/almanac/components/scene/lazy-scene-loader";
import {
  compassMarks,
  facingFor,
  facingName,
} from "@/flavors/almanac/lib/horizon";
import {
  aimFor,
  cornerTexts,
  encodeBoard,
  layoutPlate,
  type SkyRoute,
} from "@/flavors/almanac/lib/plate";
import {
  choose,
  LOOK_LIMIT,
  MAX_FOV,
  OVERLAY_KEYS,
  overlayTokens,
  publishSky,
  recentre,
  resetView,
  setLook,
  setOverlay,
  setZoom,
  skyStore,
  ZOOM_LIMIT,
  type OverlayKey,
} from "@/flavors/almanac/lib/scene/sky-store";
import {
  formatDec,
  formatRa,
  generateSky,
  speakCoordinates,
  type SkyProject,
} from "@/flavors/almanac/lib/sky";
import { cn } from "@/flavors/almanac/lib/utils";

import { useMotionOn } from "@/components/semantic/use-root-data";

import { PlateCorners } from "./plate-corners";
import { PlateSvg } from "./plate-svg";

const subscribe = (onChange: () => void) => skyStore.subscribe(onChange);
const chosenNow = () => skyStore.getState().chosen;
const chosenOnServer = () => null;
const viewNow = () => skyStore.getState();
const viewOnServer = () => skyStore.getInitialState();

const OVERLAY_LABEL: Record<OverlayKey, string> = {
  lines: "Figure lines",
  bounds: "Boundaries",
  grid: "Grid",
  mags: "Magnitudes",
};

const lookText = (deg: number, plus: string, minus: string) =>
  Math.round(deg) === 0
    ? "straight at the figure"
    : `${Math.abs(Math.round(deg))} degrees ${deg > 0 ? plus : minus}`;

/**
 * An atlas plate: the sky centred on this page's figure (`slug`), or on the
 * one the visitor chose in the finder. The SVG is drawn from the same
 * generator as the live sky and stays as the poster until a frame is on
 * screen; with motion off, the scene off, no WebGL or low power it is the
 * whole plate. The live sky only loads with motion on.
 */
export function Plate({
  projects,
  route,
  slug,
  plate,
  epoch,
  finder = false,
  overlays = false,
  look = false,
  outside = false,
  className,
  frameClassName,
  slotClassName,
}: {
  projects: readonly SkyProject[];
  route: SkyRoute;
  slug: string | null;
  /** The plate's number in the almanac, printed in the corner. */
  plate: string;
  epoch: string;
  finder?: boolean;
  /** Print the atlas's overlay switches under the chart. */
  overlays?: boolean;
  /** Let the reader turn the live dome by dragging (and with the look ranges). */
  look?: boolean;
  /**
   * Offer "Step outside": on a wide screen the plate leaves its column and
   * opens across the page, as big as the window allows, then goes back.
   */
  outside?: boolean;
  className?: string;
  frameClassName?: string;
  /** The slot's aspect; square on phones and 4:3 from `sm` by default. */
  slotClassName?: string;
}) {
  const sky = generateSky(projects);
  const motion = useMotionOn();
  const chosen = React.useSyncExternalStore(
    subscribe,
    chosenNow,
    chosenOnServer
  );
  const view = React.useSyncExternalStore(subscribe, viewNow, viewOnServer);
  const [announce, setAnnounce] = React.useState("");
  const [out, setOut] = React.useState(false);
  const figureRef = React.useRef<HTMLElement>(null);
  const stepped = React.useRef(false);
  // Stepping out or back brings the plate's top into view, where it now is.
  React.useEffect(() => {
    if (!stepped.current) return;
    stepped.current = false;
    figureRef.current?.scrollIntoView({
      block: "start",
      behavior: motion ? "smooth" : "auto",
    });
  }, [out, motion]);

  React.useEffect(() => {
    publishSky(projects);
    choose(null);
    resetView();
    return () => {
      choose(null);
      resetView();
    };
  }, [projects, slug]);

  const aimed =
    chosen !== null && sky.constellations.some((c) => c.slug === chosen)
      ? chosen
      : slug;
  const aim = aimFor(sky, aimed, route);
  const target =
    route === "void"
      ? null
      : (sky.constellations.find((c) => c.slug === aimed) ??
        sky.constellations[0] ??
        null);
  const layout = layoutPlate(sky, aim, {
    corners: cornerTexts(plate, epoch, aim.fov),
    selected: target ? target.index : -1,
  });
  // The field the live dome shows now; the poster keeps the plate's own.
  const field = view.live
    ? Math.round(Math.min(MAX_FOV, aim.fov * view.zoom))
    : aim.fov;
  const labels = sky.constellations.map((c) => ({
    con: c.index,
    name: c.name,
  }));
  const id = React.useId();
  // Outside, the reader faces the figure as it transits, due south.
  const facing = facingFor(view.live ? view.look.ra : 0);

  const pick = (next: string) => {
    choose(next === slug ? null : next);
    const c = sky.constellations.find((x) => x.slug === next);
    if (c) setAnnounce(`${c.name}, ${speakCoordinates(c.ra, c.dec)}`);
  };

  return (
    <figure
      ref={figureRef}
      data-outside={out ? "" : undefined}
      className={cn("plate-figure grid content-start gap-3", className)}
    >
      {/*
        The plate never breaks across leaves: its chart is one drawing, and
        a fragment of it prints as an empty frame.
      */}
      <div
        className={cn(
          "print-keep relative border border-ink p-[5px]",
          frameClassName
        )}
      >
        <div className="pointer-events-none absolute inset-[3px] border border-line-strong" />
        <div
          data-scene-slot
          data-scene-route={route}
          data-scene-board={encodeBoard(slug)}
          data-overlays={overlayTokens(view.overlays)}
          style={{ viewTransitionName: "almanac-plate" }}
          className={cn(
            // The view-transition-name makes the plate a stacking context,
            // which would sink its names and corner prints under the fixed
            // sky canvas (z 10): a star could print over "Lim. mag.". Once
            // a live frame covers the poster, the plate lifts above the
            // canvas and lets it show through.
            "relative overflow-hidden bg-sky-ground has-[>[data-scene-poster=hidden]]:z-[11] has-[>[data-scene-poster=hidden]]:bg-transparent",
            slotClassName ?? "aspect-square sm:aspect-[4/3]"
          )}
        >
          <div
            data-scene-poster
            aria-hidden
            className="absolute inset-0 transition-opacity duration-(--duration-ui)"
          >
            <PlateSvg layout={layout} selected={target ? target.index : -1} />
          </div>
          {motion ? (
            <LazySceneLoader route={route} labels={labels} look={look} />
          ) : null}
          <PlateCorners plate={plate} epoch={epoch} fov={field} />
        </div>
        {out ? <HorizonTape facing={facing} fov={field} /> : null}
      </div>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <span className="italic-serif text-soft">
          {target ? (
            <>
              {view.live && (view.look.ra !== 0 || view.look.dec !== 0)
                ? "Turned away from "
                : "Centred on "}
              <span className="text-ink">{target.name}</span> ({target.abbr})
              {out ? (
                <span className="hidden lg:inline">
                  , facing {facingName(facing)}
                </span>
              ) : null}
            </>
          ) : (
            "No catalogued figure at these coordinates"
          )}
        </span>
        <span className="flex items-baseline gap-x-6">
          <span className="mono text-faint">
            α {formatRa(aim.ra)} · δ {formatDec(aim.dec)}
          </span>
          {outside ? (
            <button
              type="button"
              aria-pressed={out}
              data-print="hide"
              onClick={() => {
                stepped.current = true;
                setOut((o) => !o);
              }}
              className="plate-outside hidden min-h-11 items-center caps text-ink lg:inline-flex fine:hover:text-accent"
            >
              {out ? "Back to the desk" : "Step outside"}
            </button>
          ) : null}
        </span>
      </figcaption>
      {overlays ? (
        <fieldset className="min-w-0" data-print="hide">
          <legend className="caps">Overlays</legend>
          <div className="mt-1 flex flex-wrap gap-x-1 gap-y-1">
            {OVERLAY_KEYS.map((key) => (
              <label
                key={key}
                className="group flex min-h-11 cursor-pointer items-center gap-2 border border-line-strong px-3 text-[1rem] text-soft transition-colors duration-(--duration-ui) has-checked:border-ink has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-focus fine:hover:text-ink"
              >
                <input
                  type="checkbox"
                  checked={view.overlays[key]}
                  onChange={(event) =>
                    setOverlay(key, event.currentTarget.checked)
                  }
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className="size-2.5 rounded-full border border-current peer-checked:border-accent peer-checked:bg-accent"
                />
                {OVERLAY_LABEL[key]}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      {look ? (
        // Always set, so the page does not shift when the live sky arrives;
        // disabled (and saying why) until it does, and wherever it cannot.
        <fieldset
          disabled={!view.live}
          data-print="hide"
          className="grid min-w-0 gap-x-6 gap-y-1 disabled:opacity-60 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end"
        >
          <legend className="caps">
            {view.live
              ? "Turn the dome: drag the sky, pinch to open the field, or use these"
              : "Turn the dome: only with the live sky"}
          </legend>
          <label className="grid gap-0.5 text-[1rem] text-soft">
            East and west
            <input
              type="range"
              min={-LOOK_LIMIT.ra}
              max={LOOK_LIMIT.ra}
              step={1}
              // Right on the slider looks right on the chart, which is west.
              value={-Math.round(view.look.ra)}
              aria-valuetext={lookText(view.look.ra, "east", "west")}
              onChange={(event) =>
                setLook(-Number(event.currentTarget.value), view.look.dec)
              }
              onKeyDown={(event) => {
                // The dome goes all the way round: past one end is the other.
                const r = event.key === "ArrowRight" || event.key === "ArrowUp";
                const l =
                  event.key === "ArrowLeft" || event.key === "ArrowDown";
                const at = -Math.round(view.look.ra);
                if ((r && at >= LOOK_LIMIT.ra) || (l && at <= -LOOK_LIMIT.ra)) {
                  event.preventDefault();
                  setLook(
                    r ? LOOK_LIMIT.ra - 1 : 1 - LOOK_LIMIT.ra,
                    view.look.dec
                  );
                }
              }}
              className="ring-range h-8 w-full"
            />
          </label>
          <label className="grid gap-0.5 text-[1rem] text-soft">
            Up and down
            <input
              type="range"
              min={-LOOK_LIMIT.dec}
              max={LOOK_LIMIT.dec}
              step={1}
              value={Math.round(view.look.dec)}
              aria-valuetext={lookText(view.look.dec, "up", "down")}
              onChange={(event) =>
                setLook(view.look.ra, Number(event.currentTarget.value))
              }
              className="ring-range h-8 w-full"
            />
          </label>
          <label className="grid gap-0.5 text-[1rem] text-soft">
            <span className="flex items-baseline justify-between gap-2">
              Field
              <span className="mono text-faint" aria-hidden>
                {field}°
              </span>
            </span>
            <input
              type="range"
              min={ZOOM_LIMIT.min}
              max={ZOOM_LIMIT.max}
              step={0.05}
              value={view.zoom}
              aria-valuetext={`${field} degrees across`}
              onChange={(event) => setZoom(Number(event.currentTarget.value))}
              className="ring-range h-8 w-full"
            />
          </label>
          <button
            type="button"
            disabled={
              !view.live ||
              (view.look.ra === 0 && view.look.dec === 0 && view.zoom === 1)
            }
            onClick={recentre}
            className="inline-flex min-h-11 items-center caps text-ink disabled:text-faint fine:enabled:hover:text-accent"
          >
            Back to the figure
          </button>
        </fieldset>
      ) : null}
      {finder && sky.constellations.length > 1 ? (
        <fieldset className="mt-2 min-w-0">
          <legend className="caps">Point the plate at a figure</legend>
          <div className="mt-2 grid grid-cols-2 gap-x-4 border-t border-line sm:grid-cols-3">
            {sky.constellations.map((c) => {
              const checked = target?.index === c.index;
              return (
                <label
                  key={c.index}
                  data-scene-item={`con:${c.slug}`}
                  className={cn(
                    "group flex min-h-11 cursor-pointer items-baseline gap-2 border-b border-line py-2 transition-colors duration-(--duration-ui)",
                    checked ? "text-accent" : "text-soft fine:hover:text-ink"
                  )}
                >
                  <input
                    type="radio"
                    name={`${id}-finder`}
                    value={c.slug}
                    checked={checked}
                    onChange={() => pick(c.slug)}
                    className="sr-only"
                  />
                  <span aria-hidden className="w-8 shrink-0 mono text-faint">
                    {c.abbr}
                  </span>
                  <span className="min-w-0 truncate underline decoration-transparent underline-offset-[0.2em] group-has-[:focus-visible]:decoration-accent group-has-[:focus-visible]:outline-2 group-has-[:focus-visible]:outline-focus">
                    {c.name}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}
      <p role="status" className="sr-only">
        {announce}
      </p>
    </figure>
  );
}

/**
 * The horizon under the plate outside: a ground line with a compass tape,
 * its marks set by the chart's own projection under the sky they name, so
 * turning the dome east or west slides the points along it.
 */
function HorizonTape({ facing, fov }: { facing: number; fov: number }) {
  const marks = compassMarks(facing, fov);
  return (
    <div
      aria-hidden
      className="horizon-tape relative hidden h-11 overflow-hidden lg:block"
    >
      {marks.map((m) => (
        <span
          key={m.az}
          data-point={m.label ? "" : undefined}
          className="horizon-mark absolute top-0"
          style={{ left: `${(m.x * 100).toFixed(2)}%` }}
        >
          {m.label ? <span className="horizon-label">{m.label}</span> : null}
        </span>
      ))}
    </div>
  );
}
