import { LazySceneLoader } from "@/flavors/raking/components/scene/lazy-scene-loader";
import { drawGarden } from "@/flavors/raking/lib/garden/drawing";
import {
  encodeBoard,
  figureOf,
  gardenModel,
  stoneItem,
} from "@/flavors/raking/lib/garden/model";
import type { StoneSource } from "@/flavors/raking/lib/garden/stones";
import type { View } from "@/flavors/raking/lib/garden/view";
import { cn, cssVars } from "@/flavors/raking/lib/utils";

import { PlateDrawing } from "./plate-drawing";
import { PlateHover } from "./plate-hover";

const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

/**
 * The garden plate: the drawn garden (the poster, one drawing per plate
 * shape), the loader that lends the session's canvas to it, the figures
 * that number its stones, and the edge of the veranda it is seen from. Its
 * aspect is fixed per breakpoint (4:5 on phones, 2:1 from 768px), so the
 * poster, the canvas and the figures share one layout and CLS stays 0. All
 * of it is aria-hidden: the key beside it carries the names.
 */
export function GardenPlate({
  sources,
  focus = -1,
  route,
  idPrefix = "plate",
  shape = "both",
  view = "garden",
  className,
}: {
  /**
   * Where it is seen from: the whole garden from the veranda, kneeling by
   * the focused stone, or from the upper window looking down.
   */
  view?: View;
  /** Both shapes by breakpoint, or tall (4:5) at every width. */
  shape?: "both" | "tall";
  sources: readonly StoneSource[];
  /** The stone this page is about, ringed in the accent; -1 for none. */
  focus?: number;
  route: string;
  idPrefix?: string;
  className?: string;
}) {
  const tall = gardenModel(sources, "tall", view, focus);
  const tallDrawing = drawGarden(tall, focus);
  const tallOnly = shape === "tall";
  // A tall-only plate reads the tall drawing's places at every width.
  const wideDrawing = tallOnly
    ? tallDrawing
    : drawGarden(gardenModel(sources, "wide", view, focus), focus);
  // Kneeling by one stone, only that stone is named.
  const named = (i: number) => view !== "stone" || i === focus;
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={encodeBoard(sources, focus, view)}
      data-view={view}
      className={cn(
        "rl-plate relative aspect-[4/5] w-full",
        !tallOnly && "md:aspect-[2/1]",
        className
      )}
    >
      <div
        data-scene-poster
        aria-hidden
        className="rl-plate-layer absolute inset-0 transition-opacity duration-(--duration-ui)"
      >
        {tallOnly ? (
          <PlateDrawing drawing={tallDrawing} id={`${idPrefix}-tall`} />
        ) : (
          <>
            <PlateDrawing
              drawing={wideDrawing}
              id={`${idPrefix}-wide`}
              className="max-md:hidden"
            />
            <PlateDrawing
              drawing={tallDrawing}
              id={`${idPrefix}-tall`}
              className="md:hidden"
            />
          </>
        )}
      </div>
      <LazySceneLoader route={route} />
      <PlateHover />
      <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
        {sources.map((source, i) => {
          const w = wideDrawing.labels[i];
          const t = tallDrawing.labels[i];
          if (!w || !t || !named(i)) return null;
          return (
            <span
              key={`${i}-${source.slug}`}
              data-scene-item={stoneItem(i)}
              data-focus={i === focus ? "" : undefined}
              data-wside={w.side}
              data-tside={t.side}
              className="rl-tag absolute"
              style={cssVars({
                "--wx": pct(w.u),
                "--wy": pct(w.v),
                "--tx": pct(t.u),
                "--ty": pct(t.v),
              })}
            >
              <span className="rl-tag-mark">
                <span className="figures">{figureOf(i)}</span>
                {source.name ? (
                  <span className="rl-tag-name">{source.name}</span>
                ) : null}
              </span>
            </span>
          );
        })}
      </div>
      <div
        aria-hidden
        className="rl-veranda absolute inset-x-0 bottom-0 z-10"
      />
    </div>
  );
}
