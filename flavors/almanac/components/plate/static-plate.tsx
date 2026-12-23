import { aimFor, cornerTexts, layoutPlate } from "@/flavors/almanac/lib/plate";
import {
  formatDec,
  formatRa,
  generateSky,
  type SkyProject,
} from "@/flavors/almanac/lib/sky";
import { cn } from "@/flavors/almanac/lib/utils";

import { PlateCorners } from "./plate-corners";
import { PlateSvg } from "./plate-svg";

/**
 * A plate of the empty patch of sky below every figure, printed on the
 * server and never live: the 404 sits in the layout's boundary, so a
 * client plate here would ship to every page.
 */
export function StaticPlate({
  projects,
  plate,
  epoch,
  className,
}: {
  projects: readonly SkyProject[];
  plate: string;
  epoch: string;
  className?: string;
}) {
  const sky = generateSky(projects);
  const aim = aimFor(sky, null, "void");
  return (
    <figure className={cn("grid content-start gap-3", className)}>
      <div className="relative border border-ink p-[5px]">
        <div className="pointer-events-none absolute inset-[3px] border border-line-strong" />
        <div
          data-overlays="lines grid"
          className="relative aspect-square overflow-hidden bg-sky-ground sm:aspect-[4/3]"
        >
          <div aria-hidden className="absolute inset-0">
            <PlateSvg
              layout={layoutPlate(sky, aim, {
                corners: cornerTexts(plate, epoch, aim.fov),
              })}
              selected={-1}
            />
          </div>
          <PlateCorners plate={plate} epoch={epoch} fov={aim.fov} />
        </div>
      </div>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <span className="italic-serif text-soft">
          No catalogued figure at these coordinates
        </span>
        <span className="mono text-faint">
          α {formatRa(aim.ra)} · δ {formatDec(aim.dec)}
        </span>
      </figcaption>
    </figure>
  );
}
