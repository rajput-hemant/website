"use client";

import * as React from "react";
import { LazySceneLoader } from "@/flavors/almanac/components/scene/lazy-scene-loader";
import {
  aimFor,
  cornerTexts,
  encodeBoard,
  layoutPlate,
  type SkyRoute,
} from "@/flavors/almanac/lib/plate";
import {
  choose,
  publishSky,
  skyStore,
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
  className,
  frameClassName,
}: {
  projects: readonly SkyProject[];
  route: SkyRoute;
  slug: string | null;
  /** The plate's number in the almanac, printed in the corner. */
  plate: string;
  epoch: string;
  finder?: boolean;
  className?: string;
  frameClassName?: string;
}) {
  const sky = generateSky(projects);
  const motion = useMotionOn();
  const chosen = React.useSyncExternalStore(
    subscribe,
    chosenNow,
    chosenOnServer
  );
  const [announce, setAnnounce] = React.useState("");

  React.useEffect(() => {
    publishSky(projects);
    choose(null);
    return () => choose(null);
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
  const labels = sky.constellations.map((c) => ({
    con: c.index,
    name: c.name,
  }));
  const id = React.useId();

  const pick = (next: string) => {
    choose(next === slug ? null : next);
    const c = sky.constellations.find((x) => x.slug === next);
    if (c) setAnnounce(`${c.name}, ${speakCoordinates(c.ra, c.dec)}`);
  };

  return (
    <figure className={cn("grid content-start gap-3", className)}>
      <div className={cn("relative border border-ink p-[5px]", frameClassName)}>
        <div className="pointer-events-none absolute inset-[3px] border border-line-strong" />
        <div
          data-scene-slot
          data-scene-route={route}
          data-scene-board={encodeBoard(slug)}
          style={{ viewTransitionName: "almanac-plate" }}
          className="relative aspect-square overflow-hidden bg-sky-ground sm:aspect-[4/3]"
        >
          <div
            data-scene-poster
            aria-hidden
            className="absolute inset-0 transition-opacity duration-(--duration-ui)"
          >
            <PlateSvg layout={layout} selected={target ? target.index : -1} />
          </div>
          {motion ? <LazySceneLoader route={route} labels={labels} /> : null}
          <PlateCorners plate={plate} epoch={epoch} fov={aim.fov} />
        </div>
      </div>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <span className="italic-serif text-soft">
          {target ? (
            <>
              Centred on <span className="text-ink">{target.name}</span> (
              {target.abbr})
            </>
          ) : (
            "No catalogued figure at these coordinates"
          )}
        </span>
        <span className="mono text-faint">
          α {formatRa(aim.ra)} · δ {formatDec(aim.dec)}
        </span>
      </figcaption>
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
