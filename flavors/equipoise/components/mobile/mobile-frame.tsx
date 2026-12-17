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
import { cn } from "@/flavors/equipoise/lib/utils";

import { ElevationDrawing } from "./elevation-drawing";

/**
 * The frame the mobile hangs in: the drawn elevation (the poster), the
 * loader that lends the session's canvas to it, and the labels the model
 * placed clear of every sheet. The frame's aspect is fixed, so the poster,
 * the canvas and the labels share one layout and CLS stays 0. All of it is
 * aria-hidden: the key beside it carries the names.
 */
export function MobileFrame({
  sources,
  facing = -1,
  route,
  className,
}: {
  sources: readonly ElementSource[];
  /** The element turned to face the viewer, -1 for none. */
  facing?: number;
  route: string;
  className?: string;
}) {
  const model = mobileModel(sources);
  const placed = tags(model);
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={encodeBoard(sources, facing)}
      style={{ aspectRatio: String(FRAME_ASPECT) }}
      className={cn("eq-frame relative w-full", className)}
    >
      <div
        data-scene-poster
        aria-hidden
        className="absolute inset-0 transition-opacity duration-(--duration-ui)"
      >
        <ElevationDrawing drawing={drawing(model, facing)} />
      </div>
      <LazySceneLoader route={route} />
      <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
        {placed.map((tag) => (
          <span
            key={tag.element}
            data-eq-tag={tag.element}
            data-scene-item={elementItem(tag.element)}
            data-facing={tag.element === facing ? "" : undefined}
            className="eq-tag absolute figures"
            style={{ left: `${tag.u * 100}%`, top: `${tag.v * 100}%` }}
          >
            <span className="font-medium">{tag.figure}</span>
            {tag.name ? <span className="caption"> {tag.name}</span> : null}
          </span>
        ))}
      </div>
    </div>
  );
}
