import type { Relief, Site } from "@/flavors/survey/lib/relief";
import { traverseProfile } from "@/flavors/survey/lib/traverse";

const W = 1000;
const H = 72;
const BASE = 60;

/** A station on the traverse: one part of the report, a `#` target. */
export type Station = { id: string; label: string };

/**
 * The traverse strip: the real ground walking north from the site up its
 * year's column (level on the lowland, rising where roles ran that year),
 * with the report's parts as numbered stations along it. Each station is a
 * link to its part, so the strip is a table of contents with no script;
 * the traverse instrument adds a walker that follows the reading and a
 * slider that walks it.
 */
export function TraverseProfile({
  relief,
  site,
  stations,
}: {
  relief: Relief;
  site: Site;
  stations: Station[];
}) {
  const ground = traverseProfile(relief, site);
  const top = Math.max(8, ...relief.summits.map((s) => s.h));
  const y = (h: number) => BASE - (h / top) * (BASE - 8);
  const line = ground
    .map(
      (g, i) => `${i ? "L" : "M"}${(g.t * W).toFixed(1)} ${y(g.h).toFixed(1)}`
    )
    .join("");
  const at = (i: number) =>
    stations.length < 2 ? 0 : i / (stations.length - 1);
  const heightOn = (t: number) =>
    ground[Math.round(t * (ground.length - 1))]?.h ?? 0;

  return (
    <nav aria-label="Stations on the traverse" className="w-full px-5">
      <div className="relative">
        <svg
          aria-hidden
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="block h-14 w-full overflow-visible"
        >
          <path d={`${line}L${W} ${BASE}L0 ${BASE}Z`} className="fill-tint-3" />
          <path
            d={line}
            className="fill-none stroke-contour"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={`M0 ${BASE}H${W}`}
            className="stroke-rule-strong"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span
          data-traverse-walker
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 h-14 w-px bg-water opacity-0 transition-[translate,opacity] duration-300"
        />
      </div>
      <ol className="relative mt-1 h-11">
        {stations.map((station, i) => {
          const t = at(i);
          return (
            <li
              key={station.id}
              className="absolute top-0 -translate-x-1/2"
              style={{ left: `${t * 100}%` }}
            >
              <a
                href={`#${station.id}`}
                data-station-link={station.id}
                data-height={heightOn(t).toFixed(1)}
                className="flex min-h-11 min-w-11 flex-col items-center justify-start text-ink-soft transition-colors duration-150 aria-[current=step]:text-water fine:hover:text-water"
              >
                <span className="caps tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="sr-only">{station.label}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
