import type * as React from "react";
import { LazySceneLoader } from "@/flavors/device/components/scene/lazy-scene-loader";
import { StepDownNote } from "@/flavors/device/components/scene/step-down-note";
import { anchorsFor } from "@/flavors/device/lib/scene/drawing";
import type { AnchorId } from "@/flavors/device/lib/scene/model";
import { poses, type SceneRoute } from "@/flavors/device/lib/scene/poses";
import { cn, cssVars } from "@/flavors/device/lib/utils";

import { UnitPoster } from "./unit-poster";

export type Callout = {
  anchor: AnchorId;
  /** The figure in the balloon; the legend beside the drawing uses the same. */
  n: number;
  /** Which way the leader runs from the part to its balloon. */
  dir: "up" | "down";
};

/**
 * Where the unit sits on this page: the drawn poster plus the loader, which
 * lends the session's one canvas to this slot and hands the poster over
 * once a frame is on screen. Numbered balloons point at parts like an
 * exploded drawing; the live scene moves their points with the unit. They
 * are decorative: each page lists the same numbers in its legend.
 */
export function UnitSlot({
  route,
  callouts = [],
  fill = false,
  poster,
  className,
  children,
}: {
  route: SceneRoute;
  callouts?: readonly Callout[];
  /** Fill the parent (a stage) instead of keeping the pose's aspect. */
  fill?: boolean;
  /** In place of the drawn poster, e.g. one that follows a page control. */
  poster?: React.ReactNode;
  className?: string;
  /** More overlays over the unit, such as a page's leader lines. */
  children?: React.ReactNode;
}) {
  const pose = poses[route];
  const at = anchorsFor(pose);
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      style={fill ? undefined : { aspectRatio: pose.aspect }}
      className={cn("relative w-full", fill && "h-full", className)}
    >
      <div
        data-scene-poster
        aria-hidden
        className="absolute inset-0 transition-opacity duration-(--duration-ui)"
      >
        {poster ?? <UnitPoster pose={pose} />}
      </div>
      <LazySceneLoader route={route} />
      <StepDownNote />
      {callouts.map(({ anchor, n, dir }) => (
        <span
          key={anchor}
          aria-hidden
          data-anchor={anchor}
          style={cssVars({
            "--x": `${at[anchor].x}%`,
            "--y": `${at[anchor].y}%`,
          })}
          className="pointer-events-none absolute top-(--y) left-(--x) z-[11] size-0"
        >
          <span className="absolute -top-[3px] -left-[3px] size-1.5 rounded-full bg-ink ring-2 ring-ground" />
          <span
            className={cn(
              "absolute left-0 h-[clamp(1.5rem,4vw,3rem)] w-px bg-ink",
              dir === "up" ? "bottom-0" : "top-0"
            )}
          />
          <span
            className={cn(
              "callout-mark absolute -left-[0.6875rem] bg-ground text-ink",
              dir === "up"
                ? "bottom-[clamp(1.5rem,4vw,3rem)]"
                : "top-[clamp(1.5rem,4vw,3rem)]"
            )}
          >
            {String(n).padStart(2, "0")}
          </span>
        </span>
      ))}
      {children}
    </div>
  );
}
