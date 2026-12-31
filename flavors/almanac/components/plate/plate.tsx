"use client";

import * as React from "react";
import { RingRange } from "@/flavors/almanac/components/almanac/ring-range";
import { LazySceneLoader } from "@/flavors/almanac/components/scene/lazy-scene-loader";
import {
  compassMarks,
  facingFor,
  facingName,
  landmarksInView,
  skyline,
  type LandmarkKind,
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
import { flushSync } from "react-dom";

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
  const base = aimFor(sky, aimed, route);
  // The field the dome shows now, live or still.
  const field = Math.round(Math.min(MAX_FOV, base.fov * view.zoom));
  const centred = view.look.ra === 0 && view.look.dec === 0 && view.zoom === 1;
  // Without the live sky the ranges turn the engraved plate in steps: it is
  // drawn again where the dome would look (as sky-world.ts points it).
  const aim = view.live
    ? base
    : {
        ra:
          (base.ra +
            view.look.ra /
              15 /
              Math.max(0.25, Math.cos((base.dec * Math.PI) / 180)) +
            24) %
          24,
        dec: Math.min(86, Math.max(-86, base.dec + view.look.dec)),
        fov: field,
      };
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
  const labels = sky.constellations.map((c) => ({
    con: c.index,
    name: c.name,
  }));
  const id = React.useId();
  // Outside, the reader faces the figure as it transits, due south.
  const facing = facingFor(view.look.ra);

  // Stepping out or back: with motion on, the plate moves there by a view
  // transition (the engraved poster stands in for the live sky while it
  // moves, then the sky takes over again); otherwise it is an instant change.
  const step = () => {
    const next = !out;
    // Outside the reader faces the figure as it transits, due south, and
    // back at the desk the plate is the figure's own: either way the dome
    // comes back to it (so the poster that stands in while the plate moves
    // shows what the live sky will).
    resetView();
    const figure = figureRef.current;
    const root = document.documentElement;
    if (
      !motion ||
      !figure ||
      typeof document.startViewTransition !== "function"
    ) {
      stepped.current = true;
      setOut(next);
      return;
    }
    // The old picture keeps the poster's names; the new one leaves them
    // off, so they fade out as the plate moves and the live names, set
    // again for the new view, fade in once it has arrived.
    figure.setAttribute("data-stepping", "old");
    root.setAttribute("data-stepping", "");
    const move = document.startViewTransition(() => {
      figure.setAttribute("data-stepping", "new");
      flushSync(() => setOut(next));
      figure.scrollIntoView({ block: "start", behavior: "auto" });
    });
    const clear = () => {
      root.removeAttribute("data-stepping");
      // The poster fades out over the live sky (400ms) with its names off.
      figure.setAttribute("data-stepping", "done");
      window.setTimeout(() => {
        if (figure.getAttribute("data-stepping") === "done")
          figure.removeAttribute("data-stepping");
      }, 500);
    };
    void move.finished.then(clear, clear);
  };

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
          {out ? <Skyline facing={facing} fov={field} /> : null}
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
              {view.look.ra !== 0 || view.look.dec !== 0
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
            α {formatRa(base.ra)} · δ {formatDec(base.dec)}
          </span>
          {outside ? (
            <button
              type="button"
              aria-pressed={out}
              data-print="hide"
              onClick={step}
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
        // Always set, so the page does not shift when the live sky arrives.
        // Live, the dome glides there; still, the plate is redrawn in steps.
        <fieldset
          data-print="hide"
          className="grid min-w-0 gap-x-6 gap-y-1 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end"
        >
          <legend className="caps">
            {view.live
              ? "Turn the dome: drag the sky, pinch to open the field, or use these"
              : "Turn the plate in steps with these"}
          </legend>
          <label className="grid gap-0.5 text-[1rem] text-soft">
            East and west
            <RingRange
              min={-LOOK_LIMIT.ra}
              max={LOOK_LIMIT.ra}
              step={1}
              // Right on the slider looks right on the chart, which is west.
              value={-Math.round(view.look.ra)}
              aria-valuetext={lookText(view.look.ra, "east", "west")}
              onChange={(event) =>
                setLook(-Number(event.currentTarget.value), view.look.dec)
              }
              onValue={(v) => setLook(-v, view.look.dec)}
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
              className="h-8 w-full"
            />
          </label>
          <label className="grid gap-0.5 text-[1rem] text-soft">
            Up and down
            <RingRange
              min={-LOOK_LIMIT.dec}
              max={LOOK_LIMIT.dec}
              step={1}
              value={Math.round(view.look.dec)}
              aria-valuetext={lookText(view.look.dec, "up", "down")}
              onChange={(event) =>
                setLook(view.look.ra, Number(event.currentTarget.value))
              }
              onValue={(v) => setLook(view.look.ra, v)}
              className="h-8 w-full"
            />
          </label>
          <label className="grid gap-0.5 text-[1rem] text-soft">
            <span className="flex items-baseline justify-between gap-2">
              Field
              <span className="mono text-faint" aria-hidden>
                {field}°
              </span>
            </span>
            <RingRange
              min={ZOOM_LIMIT.min}
              max={ZOOM_LIMIT.max}
              step={0.05}
              value={view.zoom}
              aria-valuetext={`${field} degrees across`}
              onChange={(event) => setZoom(Number(event.currentTarget.value))}
              onValue={setZoom}
              className="h-8 w-full"
            />
          </label>
          <button
            type="button"
            // Not `disabled`: that would drop the focus it was pressed with.
            aria-disabled={centred}
            onClick={centred ? undefined : recentre}
            className="inline-flex min-h-11 items-center caps text-ink aria-disabled:cursor-default aria-disabled:text-faint fine:not-aria-disabled:hover:text-accent"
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

/** A landmark's silhouette, drawn in its own box (px), its foot at the bottom middle. */
const LANDMARK: Record<LandmarkKind, { w: number; h: number; d: string }> = {
  // The observatory: a drum under a hemisphere with its shutter open.
  dome: {
    w: 48,
    h: 40,
    d: "M4 40V22H44V40ZM6 22A18 18 0 0 1 42 22ZM21 22V6.5A18 18 0 0 1 27 6.5V22Z",
  },
  tree: {
    w: 22,
    h: 34,
    d: "M10 34V22H12V34ZM11 2C4 6 2 13 4 18C6 23 16 23 18 18C20 13 18 6 11 2Z",
  },
  house: {
    w: 40,
    h: 30,
    d: "M4 30V14L20 3L36 14V30ZM27 9V3H31V12Z",
  },
  pole: {
    w: 14,
    h: 36,
    d: "M6.4 36V2H7.6V36ZM1 6H13V7.2H1Z",
  },
};

/**
 * The land under the sky outside: low engraved ground along the horizon,
 * hatched as the plate's engraver would cut it, with the observatory, a
 * farmhouse, trees and a line of poles standing on it. Its profile is set
 * by azimuth through the chart's own projection, so turning the dome turns
 * the land with the compass tape. Ornament, never a survey.
 */
function Skyline({ facing, fov }: { facing: number; fov: number }) {
  const [box, setBox] = React.useState<HTMLDivElement | null>(null);
  const [aspect, setAspect] = React.useState(2);
  React.useEffect(() => {
    const slot = box?.parentElement;
    if (!slot) return;
    const read = () =>
      setAspect(slot.clientWidth / Math.max(1, slot.clientHeight));
    read();
    const observer = new ResizeObserver(read);
    observer.observe(slot);
    return () => observer.disconnect();
  }, [box]);
  const profile = skyline(facing, fov, aspect);
  const land =
    `M0 100L` +
    profile
      .map((p) => `${(p.x * 1000).toFixed(1)} ${(100 - p.h * 100).toFixed(1)}`)
      .join("L") +
    "L1000 100Z";
  const clip = `skyline-${React.useId().replace(/[^a-zA-Z0-9-]/g, "")}`;
  return (
    <div
      ref={setBox}
      aria-hidden
      className="skyline pointer-events-none absolute inset-x-0 bottom-0 hidden h-[clamp(4rem,11svh,6.5rem)] lg:block"
    >
      <svg
        viewBox="0 0 1000 100"
        preserveAspectRatio="none"
        focusable="false"
        className="absolute inset-0 block h-full w-full overflow-visible"
      >
        <defs>
          <clipPath id={clip}>
            <path d={land} />
          </clipPath>
        </defs>
        <path className="skyline-land" d={land} />
        <g clipPath={`url(#${clip})`}>
          {Array.from({ length: 24 }, (_, i) => (
            <line
              key={i}
              className="skyline-hatch"
              x1={0}
              x2={1000}
              y1={14 + i * 3.6}
              y2={14 + i * 3.6}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </g>
        <path
          className="skyline-edge"
          d={land.slice(0, land.lastIndexOf("L1000"))}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {landmarksInView(facing, fov, aspect).map((m) => {
        const shape = LANDMARK[m.kind];
        return (
          <svg
            key={m.az}
            viewBox={`0 0 ${shape.w} ${shape.h}`}
            width={shape.w}
            height={shape.h}
            focusable="false"
            className="skyline-mark absolute"
            style={{
              left: `${(m.x * 100).toFixed(2)}%`,
              // Its foot a hair into the ground, so it stands on the land.
              bottom: `calc(${(m.h * 100).toFixed(2)}% - 3px)`,
              translate: "-50% 0",
            }}
          >
            <path d={shape.d} />
          </svg>
        );
      })}
    </div>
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
