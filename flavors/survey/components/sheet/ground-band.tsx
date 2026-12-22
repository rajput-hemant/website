import * as React from "react";
import { SheetGround } from "@/flavors/survey/components/relief/sheet-ground";
import { LazySceneLoader } from "@/flavors/survey/components/scene/lazy-scene-loader";
import { SlotReadout } from "@/flavors/survey/components/scene/slot-readout";
import { readout, type Relief } from "@/flavors/survey/lib/relief";
import {
  encodeBoard,
  fit,
  FULL_SHEET,
  poseFor,
  withProps,
  type Notebook,
  type SceneRoute,
} from "@/flavors/survey/lib/scene/poses";
import { cn } from "@/flavors/survey/lib/utils";

/** The band is 21:9 at every width, so the poster, the lettering and the live relief share one window. */
export const BAND_ASPECT = 21 / 9;

/**
 * A page's ground, laid full width under its title band: this page's part of
 * the sheet as a strip of relief, the way a sheet's margin carries an
 * extract. The flat drawing is the poster and the fallback; the session's
 * relief flies in over it. `overlay` is lettering drawn in the same sheet
 * units over both; `instrument` is the host (`[data-instrument]`) of a control
 * the deferred layer mounts under the strip.
 */
export function GroundBand({
  relief,
  route,
  target,
  notebook,
  caption,
  overlay,
  instrument,
  whole = false,
  className,
}: {
  relief: Relief;
  route: SceneRoute;
  target?: string | undefined;
  notebook?: Notebook | undefined;
  caption: string;
  overlay?: React.ReactNode;
  instrument?: React.ReactNode;
  /** Show the whole sheet rather than this page's grid square. */
  whole?: boolean;
  className?: string;
}) {
  const sheet = withProps(relief, route, target, notebook);
  const pose = poseFor(relief, route, target);
  const win = fit(whole ? FULL_SHEET : pose.window, BAND_ASPECT);
  const { cx, cy, w, h } = win;
  const box = `${cx - w / 2} ${cy - h / 2} ${w} ${h}`;
  return (
    <figure data-ground-band={route} className={cn("m-0", className)}>
      <div
        data-scene-slot
        data-scene-route={route}
        data-scene-board={encodeBoard(sheet, { ...pose, window: win })}
        className="relative aspect-[21/9] w-full overflow-hidden border-[1.5px] border-rule-strong bg-ground"
      >
        <div
          data-scene-poster
          aria-hidden
          className="absolute inset-0 transition-opacity duration-300"
        >
          <svg
            viewBox={box}
            preserveAspectRatio="xMidYMid slice"
            className="size-full"
          >
            <SheetGround relief={sheet} id={`band-${route}`} />
          </svg>
        </div>
        <LazySceneLoader route={route} window={win} focus={pose.focus} />
        {overlay ? (
          <svg
            aria-hidden
            data-band-overlay
            viewBox={box}
            preserveAspectRatio="xMidYMid slice"
            className="pointer-events-none absolute inset-0 size-full"
          >
            {overlay}
          </svg>
        ) : null}
      </div>
      <figcaption className="mt-2 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <span className="caps text-ink-faint">{caption}</span>
        <span className="caps text-water tabular-nums">Grid {pose.label}</span>
      </figcaption>
      {instrument}
      <SlotReadout
        relief={relief}
        initial={readout(relief, pose.focus.x, pose.focus.p)}
      />
    </figure>
  );
}
