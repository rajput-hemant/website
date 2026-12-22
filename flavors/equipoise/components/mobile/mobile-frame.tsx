import { LazySceneLoader } from "@/flavors/equipoise/components/scene/lazy-scene-loader";
import type { ElementSource } from "@/flavors/equipoise/lib/mobile/elements";
import { FRAME_ASPECT } from "@/flavors/equipoise/lib/mobile/frame";
import {
  drawing,
  elementItem,
  encodeBoard,
  mobileModel,
  tags,
} from "@/flavors/equipoise/lib/mobile/model";
import { cn, cssVars } from "@/flavors/equipoise/lib/utils";

import { ElevationDrawing } from "./elevation-drawing";

/** Label size as a share of a wide frame (13px at 1000px and more). */
const WIDE_EM = 0.013;

/**
 * The frame the mobile hangs in: the drawn elevation (the poster), the
 * loader that lends the session's canvas to it, and the labels the model
 * placed clear of every sheet. The frame's aspect is fixed, so the poster,
 * the canvas and the labels share one layout and CLS stays 0. All of it is
 * aria-hidden: the key beside it carries the names.
 *
 * With two `aspects` the frame takes the first below the lg breakpoint and
 * the second from it (styles.css `.eq-frame[data-layouts]`): the mobile is
 * hung twice, a drawing and a set of labels for each shape, and the scene
 * hangs whichever layout is nearest its view.
 */
export function MobileFrame({
  sources,
  facing = -1,
  route,
  aspects = [FRAME_ASPECT],
  className,
}: {
  sources: readonly ElementSource[];
  /** The element turned to face the viewer, -1 for none. */
  facing?: number;
  route: string;
  /** Frame shapes, width over height: one, or phone then wide. */
  aspects?: readonly number[];
  className?: string;
}) {
  const shapes = aspects.slice(0, 2);
  const multi = shapes.length > 1;
  const layouts = shapes.map((aspect, k) => {
    const model = mobileModel(sources, aspect);
    return {
      aspect,
      picture: drawing(model, facing),
      // The wide frame is at least 1000px across and its labels are 13px.
      placed: tags(model, multi && k === 1 ? WIDE_EM : undefined),
    };
  });
  const [first = FRAME_ASPECT, second = first] = shapes;
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={encodeBoard(sources, facing, {
        aspects: multi ? shapes : [],
      })}
      data-layouts={multi ? "" : undefined}
      style={cssVars({
        "--eq-a": String(first),
        "--eq-a-wide": String(second),
      })}
      className={cn("eq-frame relative w-full", className)}
    >
      <div
        data-scene-poster
        aria-hidden
        className="absolute inset-0 transition-opacity duration-(--duration-ui)"
      >
        {layouts.map((layout, k) => (
          <div
            key={layout.aspect}
            data-eq-view={multi ? k : undefined}
            className="absolute inset-0"
          >
            <ElevationDrawing drawing={layout.picture} />
          </div>
        ))}
      </div>
      <LazySceneLoader route={route} />
      <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
        {layouts.map((layout, k) =>
          layout.placed.map((tag) => (
            <span
              key={`${k}:${tag.element}`}
              data-eq-tag={tag.element}
              data-eq-layout={multi ? k : undefined}
              data-scene-item={elementItem(tag.element)}
              data-facing={tag.element === facing ? "" : undefined}
              className="eq-tag absolute figures"
              style={{ left: `${tag.u * 100}%`, top: `${tag.v * 100}%` }}
            >
              <span className="font-medium">{tag.figure}</span>
              {tag.name ? <span className="caption"> {tag.name}</span> : null}
            </span>
          ))
        )}
      </div>
    </div>
  );
}
