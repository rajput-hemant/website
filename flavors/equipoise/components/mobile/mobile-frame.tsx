import { LazySceneLoader } from "@/flavors/equipoise/components/scene/lazy-scene-loader";
import type { ElementSource } from "@/flavors/equipoise/lib/mobile/elements";
import { FRAME_ASPECT } from "@/flavors/equipoise/lib/mobile/frame";
import {
  drawing,
  encodeBoard,
  mobileModel,
  tags,
} from "@/flavors/equipoise/lib/mobile/model";
import { cn, cssVars } from "@/flavors/equipoise/lib/utils";

import { ElevationDrawing } from "./elevation-drawing";
import { TagLabel } from "./tag-label";

/**
 * Label size as a share of a wide frame: the CSS sets 2.1cqw, capped at
 * 13px, so the model's boxes are never smaller than the labels.
 */
const WIDE_EM = 0.021;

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
  links,
  className,
}: {
  sources: readonly ElementSource[];
  /** The element turned to face the viewer, -1 for none. */
  facing?: number;
  route: string;
  /** Frame shapes, width over height: one, or phone then wide. */
  aspects?: readonly number[];
  /** Each element's page, by element: the poster's sheets become links. */
  links?: readonly string[] | undefined;
  className?: string;
}) {
  const shapes = aspects.slice(0, 2);
  const multi = shapes.length > 1;
  const layouts = shapes.map((aspect, k) => {
    const model = mobileModel(sources, aspect);
    return {
      aspect,
      picture: drawing(model, facing),
      placed: tags(model, multi && k === 1 ? WIDE_EM : undefined),
    };
  });
  const [first = FRAME_ASPECT, second = first] = shapes;
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={encodeBoard(sources, facing, {
        // The scene hangs FRAME_ASPECT unless told otherwise.
        aspects: multi || first !== FRAME_ASPECT ? shapes : [],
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
            <ElevationDrawing drawing={layout.picture} links={links} />
          </div>
        ))}
      </div>
      <LazySceneLoader route={route} />
      <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
        {layouts.map((layout, k) =>
          layout.placed.map((tag) => (
            <TagLabel
              key={`${k}:${tag.element}`}
              tag={tag}
              aspect={layout.aspect}
              layout={multi ? k : undefined}
              facing={tag.element === facing}
            />
          ))
        )}
      </div>
    </div>
  );
}
