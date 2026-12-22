import { SheetGround } from "@/flavors/survey/components/relief/sheet-ground";
import { LazySceneLoader } from "@/flavors/survey/components/scene/lazy-scene-loader";
import { screenY, type Relief, type Site } from "@/flavors/survey/lib/relief";
import {
  encodeBoard,
  fit,
  poseFor,
  withProps,
} from "@/flavors/survey/lib/scene/poses";
import { cn } from "@/flavors/survey/lib/utils";

/** The plate is 16:9 on wide screens and 4:3 on phones; the window is fitted to the wider one. */
export const PLATE_ASPECT = 16 / 9;

/**
 * A site report's plate: this site and the sites either side of it on the
 * relief, framed as a survey plate with a neat line, a north arrow, a scale
 * bar of three months and every site lettered over the ground, so the inset
 * reads as a map and not a texture. The flat sheet is the poster and the
 * fallback; the session's relief flies in over it, with the sight lines to
 * the neighbours.
 */
export function SitePlate({
  relief,
  site,
  className,
}: {
  relief: Relief;
  site: Site;
  className?: string;
}) {
  const sheet = withProps(relief, "project", site.slug);
  const pose = poseFor(relief, "project", site.slug);
  const win = fit(pose.window, PLATE_ASPECT);
  const { cx, cy, w, h } = win;
  const box = `${cx - w / 2} ${cy - h / 2} ${w} ${h}`;
  const i = relief.sites.indexOf(site);
  const near = [relief.sites[i - 1], relief.sites[i + 1]].filter(
    (s): s is Site => s !== undefined
  );
  // Lettering scaled to the window, so it reads the same size at any zoom.
  const u = w / 900;
  const left = cx - w / 2;
  const bottom = cy + h / 2;
  const quarter = relief.yearW / 4;

  return (
    <figure className={cn("m-0", className)}>
      <div
        data-scene-slot
        data-scene-route="project"
        data-scene-board={encodeBoard(sheet, { ...pose, window: win })}
        className="relative aspect-[16/9] w-full overflow-hidden border-[1.5px] border-rule-strong bg-ground"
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
            <SheetGround relief={sheet} id={`plate-${site.slug}`} />
          </svg>
        </div>
        <LazySceneLoader route="project" window={win} focus={pose.focus} />
        <svg
          aria-hidden
          viewBox={box}
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 size-full"
        >
          <g transform={`translate(${left + 22 * u} ${bottom - 24 * u})`}>
            <rect
              width={quarter}
              height={4 * u}
              className="fill-none stroke-ink"
              strokeWidth={0.8 * u}
            />
            <rect width={quarter / 2} height={4 * u} className="fill-ink" />
            <text
              y={16 * u}
              className="halo fill-ink font-sans font-semibold"
              style={{ fontSize: `${10 * u}px` }}
            >
              3 MONTHS EAST
            </text>
          </g>
          <g
            transform={`translate(${cx + w / 2 - 26 * u} ${cy - h / 2 + 46 * u})`}
            className="stroke-ink"
            strokeWidth={u}
          >
            <path d={`M0 0V${-26 * u}`} />
            <path
              d={`M0 ${-26 * u}L${-4 * u} ${-15 * u}H0Z`}
              className="fill-ink"
            />
            <text
              y={-31 * u}
              textAnchor="middle"
              stroke="none"
              className="fill-ink font-sans font-semibold"
              style={{ fontSize: `${10 * u}px` }}
            >
              N
            </text>
          </g>
        </svg>
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {[site, ...near].map((s) => {
            const here = s === site;
            return (
              <span
                key={s.slug}
                className={cn(
                  "halo absolute -translate-y-full pb-2 pl-3 font-serif whitespace-nowrap italic",
                  here
                    ? "text-base text-water sm:text-xl"
                    : "text-sm text-ink sm:text-base"
                )}
                style={{
                  left: `${(((s.x - left) / w) * 100).toFixed(2)}%`,
                  top: `${(((screenY(s.p) - (cy - h / 2)) / h) * 100).toFixed(2)}%`,
                }}
              >
                {s.name}
              </span>
            );
          })}
        </div>
      </div>
      <figcaption className="caps mt-2 flex flex-wrap justify-between gap-x-6 gap-y-1 text-ink-faint">
        <span>Plate · {site.name} and the sites either side</span>
        <span className="text-water tabular-nums">Grid {site.ref}</span>
      </figcaption>
    </figure>
  );
}
