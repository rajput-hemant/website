import * as React from "react";
import { kindAt } from "@/flavors/lens/lib/optics";
import { CLEAR } from "@/flavors/lens/lib/scene/aperture";
import { parseForm, type PlateView } from "@/flavors/lens/lib/scene/plate";
import {
  GLASS_SHARE,
  restPose,
  type SceneRoute,
} from "@/flavors/lens/lib/scene/pose";
import { cssVars } from "@/flavors/lens/lib/utils";

import { clipPolygon, LensDrawing, outlinePoints } from "./lens-drawing";
import { LoupeWarp } from "./loupe-warp";
import { PlateFace } from "./plate-face";

/** A share of the glass's box, to the four places its profile is drawn at. */
const share = (v: number) => Math.round(v * 10_000) / 10_000;

/**
 * One plate on the drawn bench: its title and matter magnified in a loupe
 * cut to the glass's outline as the live glass rests, evenly over the
 * clear aperture and easing to their own size across the rim, the drawn
 * lens over it, and its caustic. The server draws the page's own plate; the client
 * draws a hovered one from the same module, loaded on demand, so the
 * geometry never weighs on the page's first load.
 */
export function PosterView({
  route,
  view,
  swapped = false,
  deferWarp = false,
}: {
  route: SceneRoute;
  view: PlateView;
  /** Swapped in after load: it fades up (with motion on). */
  swapped?: boolean;
  /** Serve the warp without its profile, drawn on the client (`LoupeWarp`). */
  deferWarp?: boolean;
}) {
  const stretch = view.fit?.stretch ?? 1;
  const form = parseForm(view.form);
  // Drawn where the live glass rests, so the handover does not jump.
  const pose = restPose(route, form.twist);
  const glass = GLASS_SHARE * 100;
  // A plain id, so `url(#…)` finds it whatever React's ids are made of.
  const id = React.useId();
  const warp = `warp-${id.replace(/[^\w-]/g, "")}`;
  return (
    <div
      className="poster-view"
      style={cssVars({ "--stretch": String(stretch) })}
      {...(swapped ? { "data-swapped": "" } : {})}
    >
      {/* The glass and its caustic travel together when it is picked up. */}
      <div className="poster-glass">
        {/* The whole plate, magnified about the glass's centre: carried
            anywhere, the drawn glass shows what lies under it. The warp
            keeps the clear aperture evenly magnified and eases the rim
            down to the plate's own size at the edge, so type carried
            under the edge is pressed together there, never cut. The
            loupe's box is square (the glass's width both ways): a filter
            in box units then bends the same across as down in every
            browser, whatever the glass's stretch. */}
        <div
          className="loupe loupe-warp"
          data-clear={clipPolygon(form, pose, stretch, CLEAR, stretch)}
          style={{
            clipPath: clipPolygon(form, pose, stretch, 1, stretch),
            ...cssVars({
              "--warp": `url(#${warp})`,
              "--warp-carried": `url(#${warp}-carried)`,
              "--glass-w": `${glass * stretch}cqmin`,
              "--glass-h": `${glass * stretch}cqmin`,
            }),
          }}
        >
          <div className="loupe-copy">
            <div className="plate">
              <PlateFace view={view} />
            </div>
          </div>
        </div>
        <LoupeWarp
          id={warp}
          stretch={stretch}
          deferred={deferWarp}
          outline={outlinePoints(form, 1, pose, stretch)
            .filter((_, i) => i % 2 === 0)
            .map(([x, y]): [number, number] => [
              share(0.5 + (x / stretch) * 0.5),
              share(0.5 - (y / stretch) * 0.5),
            ])}
        />
        <span className="poster-caustic" />
        <LensDrawing
          form={form}
          pose={pose}
          stretch={stretch}
          kind={kindAt(view.kind)}
          style={cssVars({
            "--glass-w": `${glass * stretch * 1.02}cqmin`,
            "--glass-h": `${glass * 1.02}cqmin`,
          })}
          className="absolute top-1/2 left-1/2 h-(--glass-h) w-(--glass-w) -translate-1/2 overflow-visible"
        />
      </div>
    </div>
  );
}

export default PosterView;
