import type { Relief, Site } from "@/flavors/survey/lib/relief";
import {
  traverseLandmarks,
  traverseProfile,
  traverseSkyline,
} from "@/flavors/survey/lib/traverse";

const W = 1000;
const H = 96;
const BASE = 84;

/** A station on the traverse: one part of the report, a `#` target. */
export type Station = { id: string; label: string };

/**
 * The traverse strip: the real ground walking north from the site up its
 * year's column (level on the lowland, rising where roles ran that year),
 * the skyline within two years either side behind it (dashed), and what the
 * walk passes lettered over it: the year's other sites, the boundary with
 * employment, the crest of any role it climbs; and the report's parts as
 * numbered stations along it. Each station is a
 * link to its part, so the strip is a table of contents with no script;
 * the traverse instrument adds a walker that follows the reading and a
 * drag along the strip that walks it.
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
  const skyline = traverseSkyline(relief, site);
  // Heights to the tallest ground in view, not the sheet's: on level
  // lowland the hills it walks towards still read as terrain.
  const top = Math.max(
    4,
    ...skyline.map((g) => g.h),
    ...ground.map((g) => g.h)
  );
  const y = (h: number) => BASE - (h / top) * (BASE - 8);
  const line = ground
    .map(
      (g, i) => `${i ? "L" : "M"}${(g.t * W).toFixed(1)} ${y(g.h).toFixed(1)}`
    )
    .join("");
  const at = (i: number) =>
    stations.length < 2 ? 0 : i / (stations.length - 1);
  const sky = skyline
    .map(
      (g, i) => `${i ? "L" : "M"}${(g.t * W).toFixed(1)} ${y(g.h).toFixed(1)}`
    )
    .join("");
  // Lettered only where there is room, the boundary first; a crowded mark
  // keeps its tick.
  const landmarks = traverseLandmarks(relief, site);
  const lettered: number[] = [];
  for (const m of [...landmarks].sort(
    (a, b) => Number(b.kind === "boundary") - Number(a.kind === "boundary")
  )) {
    if (m.t < 0.93 && lettered.every((t) => Math.abs(t - m.t) > 0.08)) {
      lettered.push(m.t);
    }
  }
  const marks = landmarks.map((m) => ({
    ...m,
    lettered: lettered.includes(m.t),
  }));
  const heightOn = (t: number) =>
    ground[Math.round(t * (ground.length - 1))]?.h ?? 0;

  return (
    <nav aria-label="Stations on the traverse" className="w-full px-5">
      <div aria-hidden className="relative h-5">
        {marks.map((m) =>
          m.lettered ? (
            <span
              key={`${m.kind}-${m.label}`}
              className={
                m.kind === "boundary"
                  ? "caps absolute top-0 -translate-x-1/2 text-ink-faint"
                  : // On a phone only the boundary is lettered; the ticks stay.
                    "absolute top-0 -translate-x-1/2 font-serif text-sm whitespace-nowrap text-ink-soft italic max-sm:hidden"
              }
              style={{ left: `${m.t * 100}%` }}
            >
              {m.label}
            </span>
          ) : null
        )}
      </div>
      <div className="relative">
        <svg
          aria-hidden
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="block h-16 w-full overflow-visible"
        >
          <path d={`${sky}L${W} ${BASE}L0 ${BASE}Z`} className="fill-tint-2" />
          <path
            d={sky}
            className="fill-none stroke-contour/60"
            strokeWidth="1"
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
          />
          <path d={`${line}L${W} ${BASE}L0 ${BASE}Z`} className="fill-tint-3" />
          {marks.map((m) => (
            <path
              key={`${m.kind}-${m.label}`}
              d={`M${(m.t * W).toFixed(1)} ${m.kind === "boundary" ? 0 : 20}V${BASE}`}
              className={
                m.kind === "boundary"
                  ? "stroke-ink-soft"
                  : m.kind === "site"
                    ? "stroke-ink-faint"
                    : "stroke-contour"
              }
              strokeWidth="1"
              strokeDasharray={m.kind === "boundary" ? "6 4" : "2 3"}
              vectorEffect="non-scaling-stroke"
            />
          ))}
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
          className="pointer-events-none absolute top-0 left-0 h-16 w-px bg-water opacity-0 transition-[translate,opacity] duration-300"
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
