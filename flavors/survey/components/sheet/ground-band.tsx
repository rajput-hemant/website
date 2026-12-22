import * as React from "react";
import { SheetGround } from "@/flavors/survey/components/relief/sheet-ground";
import { LazySceneLoader } from "@/flavors/survey/components/scene/lazy-scene-loader";
import { SlotReadout } from "@/flavors/survey/components/scene/slot-readout";
import { readout, SHEET, type Relief } from "@/flavors/survey/lib/relief";
import {
  cropStyle,
  cropTo,
  encodeBoard,
  fit,
  poseFor,
  withProps,
  type Notebook,
  type SceneRoute,
  type SheetWindow,
} from "@/flavors/survey/lib/scene/poses";
import { cn, type CssVars } from "@/flavors/survey/lib/utils";

/** The band is 21:9 from `sm` up; on a phone it is cut to 4:3 round the page's focus. */
export const BAND_ASPECT = 21 / 9;
export const PHONE_ASPECT = 4 / 3;

/**
 * The band's window on the sheet. `whole` fills the band with the map face,
 * neat line to neat line, rather than the full sheet with its margins.
 */
export function bandWindow(
  relief: Relief,
  route: SceneRoute,
  target?: string,
  whole = false
): SheetWindow {
  if (!whole) return fit(poseFor(relief, route, target).window, BAND_ASPECT);
  // Neat line to neat line wide, its foot on the south neat line: the frame
  // is filled with the map face (the tallest crest may touch its top).
  const w = SHEET.X1 - SHEET.X0 + 24;
  const h = w / BAND_ASPECT;
  const bottom = SHEET.Y0 + SHEET.P * SHEET.YS + 4;
  const top = bottom - h;
  return { cx: (SHEET.X0 + SHEET.X1) / 2, cy: top + h / 2, w, h };
}

/** The drawing at band shape inside the phone's 4:3 slot, offset to its crop. */
const cropped = "max-sm:right-auto max-sm:left-(--crop-l) max-sm:w-(--crop-w)";

/**
 * A page's ground, laid full width under its title band (cut to 4:3
 * round the page's focus on a phone, the live relief with it): this page's part of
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
  const win = bandWindow(relief, route, target, whole);
  const narrow = cropTo(win, PHONE_ASPECT, pose.focus.x);
  const crop = cropStyle(win, narrow);
  const vars: CssVars = { "--crop-w": crop.width, "--crop-l": crop.left };
  const { cx, cy, w, h } = win;
  const box = `${cx - w / 2} ${cy - h / 2} ${w} ${h}`;
  return (
    <figure data-ground-band={route} className={cn("m-0", className)}>
      <div
        data-scene-slot
        data-scene-route={route}
        data-scene-board={encodeBoard(sheet, { ...pose, window: win }, narrow)}
        style={vars}
        className="relative aspect-[4/3] w-full overflow-hidden border-[1.5px] border-rule-strong bg-ground sm:aspect-[21/9]"
      >
        <div
          data-scene-poster
          aria-hidden
          className={cn(
            "absolute inset-0 transition-opacity duration-300",
            cropped
          )}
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
            className={cn(
              "pointer-events-none absolute inset-0 size-full",
              cropped
            )}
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
