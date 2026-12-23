import { kindAt } from "@/flavors/lens/lib/optics";
import { parseForm, type PlateView } from "@/flavors/lens/lib/scene/plate";
import {
  GLASS_SHARE,
  restPose,
  type SceneRoute,
} from "@/flavors/lens/lib/scene/pose";
import { cssVars } from "@/flavors/lens/lib/utils";

import { clipPolygon, LensDrawing } from "./lens-drawing";
import { PlateMatter } from "./plate-matter";
import { PlateTitle } from "./plate-title";

/**
 * One plate on the drawn bench: its title and matter magnified in a loupe
 * cut to the glass's outline as the live glass rests, the drawn lens over
 * it, and its caustic. The server draws the page's own plate; the client
 * draws a hovered one from the same module, loaded on demand, so the
 * geometry never weighs on the page's first load.
 */
export function PosterView({
  route,
  view,
  swapped = false,
}: {
  route: SceneRoute;
  view: PlateView;
  /** Swapped in after load: it fades up (with motion on). */
  swapped?: boolean;
}) {
  const stretch = view.fit?.stretch ?? 1;
  const form = parseForm(view.form);
  // Drawn where the live glass rests, so the handover does not jump.
  const pose = restPose(route, form.twist);
  const glass = GLASS_SHARE * 100;
  return (
    <div
      className="poster-view"
      style={cssVars({ "--stretch": String(stretch) })}
      {...(swapped ? { "data-swapped": "" } : {})}
    >
      {/* The glass and its caustic travel together when it is picked up. */}
      <div className="poster-glass">
        <div
          className="loupe"
          style={{
            clipPath: clipPolygon(form, pose, stretch),
            ...cssVars({
              "--glass-w": `${glass * stretch}cqmin`,
              "--glass-h": `${glass}cqmin`,
            }),
          }}
        >
          <div className="loupe-copy">
            <PlateMatter
              lines={view.lines}
              addresses={view.addresses}
              stretch={stretch}
            />
            <span className="plate-axis" />
            <PlateTitle view={view} />
          </div>
        </div>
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
