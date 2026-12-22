import Link from "next/link";
import { SceneView } from "@/flavors/timetable/components/site/scene-view";
import { lineVar } from "@/flavors/timetable/components/ui/line-badge";
import { departures } from "@/flavors/timetable/lib/board";
import type {
  ProjectLine,
  ProjectNetwork,
  ProjectStation,
} from "@/flavors/timetable/lib/project-network";
import { cn, cssVars } from "@/flavors/timetable/lib/utils";

import type { Project } from "@/lib/data/types";
import { forwardTypes } from "@/lib/showcase/view-transition";

/** Column and row pitch, and the margins, in map px (1 map px = 1 CSS px at scale 1). */
const CX = 150;
const RY = 62;
const PAD_X = 92;
/** Room above the top row for the station totem. */
const TOP = 104;
const LABEL = 48;
const DOT = 18;

export const mapSize = (network: ProjectNetwork) => ({
  width: PAD_X * 2 + Math.max(0, network.cols - 1) * CX,
  height: TOP + Math.max(0, network.rows - 1) * RY + DOT / 2 + LABEL + 30,
});

const x = (col: number) => PAD_X + col * CX;

/**
 * The heart of the network, in map px: the middle of its interchanges (or
 * of every station when none is), where a narrow screen opens the map.
 */
export function mapFocusX(network: ProjectNetwork) {
  const hubs = network.stations.filter((s) => s.interchange);
  const set = hubs.length > 0 ? hubs : network.stations;
  if (set.length === 0) return PAD_X;
  const cols = set.map((s) => s.col);
  return x((Math.min(...cols) + Math.max(...cols)) / 2);
}
const y = (row: number) => TOP + row * RY;

/** Whether a line runs past `col` on `row`. */
const occupied = (network: ProjectNetwork, row: number, col: number) =>
  network.lines.some(
    (line) => line.row === row && line.from <= col && col <= line.to
  );

/** Labels go under the station unless a line runs just below it. */
const labelBelow = (network: ProjectNetwork, station: ProjectStation) => {
  const bottom = station.rows.at(-1) ?? 0;
  const top = station.rows[0] ?? 0;
  if (!occupied(network, bottom + 1, station.col)) return true;
  return top > 0 && occupied(network, top - 1, station.col);
};

const lineStyle = (line: ProjectLine) =>
  cssVars({ "--c": lineVar(line.colour) });

/**
 * The network as drawn: an SVG of the lines (decorative) under a list of
 * station links, positioned on the same grid. The links are the real
 * content: a station is a project, in tab order, with its lines in its
 * accessible description.
 */
export function ProjectMap({
  network,
  projects,
}: {
  network: ProjectNetwork;
  projects: readonly Project[];
}) {
  const { width, height } = mapSize(network);
  const lineOf = new Map(network.lines.map((line) => [line.id, line]));
  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  const reach = CX * 0.36;

  const poleData = {
    "data-view-width": String(width),
    "data-stations": JSON.stringify(
      network.stations.map((station) => ({
        id: `project:${station.slug}`,
        x: x(station.col),
        y: y(station.rows[0] ?? 0) - DOT / 2,
        lines: station.lines.map((id) => lineOf.get(id)?.colour ?? 1),
      }))
    ),
  };

  return (
    <>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        aria-hidden
        focusable="false"
        className="absolute inset-0 block"
      >
        <g className="stroke-rule [stroke-dasharray:3_6]" strokeWidth="1.5">
          {Array.from({ length: network.cols }, (_, col) => (
            <line
              key={col}
              x1={x(col)}
              x2={x(col)}
              y1={TOP - 40}
              y2={height - 12}
            />
          ))}
        </g>
        {network.lines.map((line) => {
          const x0 = x(line.from) - reach;
          const x1 = x(line.to) + reach;
          const yy = y(line.row);
          return (
            <g key={line.id} style={lineStyle(line)}>
              <path
                d={`M${x0} ${yy}H${x1}`}
                className="stroke-(--c)"
                strokeWidth="9"
                fill="none"
              />
              {/* Terminus bars: the line ends here. */}
              <path
                d={`M${x0} ${yy - 9}V${yy + 9}M${x1} ${yy - 9}V${yy + 9}`}
                className="stroke-(--c)"
                strokeWidth="5"
              />
            </g>
          );
        })}
        {network.lines.map((line) => {
          const cx = x(line.from) - reach - 22;
          const cy = y(line.row);
          return (
            <g key={line.id} style={lineStyle(line)}>
              <circle cx={cx} cy={cy} r="13" className="fill-(--c)" />
              <text
                x={cx}
                y={cy + 4.5}
                textAnchor="middle"
                className="fill-badge-ink text-[13px] font-extrabold"
              >
                {line.name.charAt(0).toUpperCase()}
              </text>
            </g>
          );
        })}
      </svg>

      <SceneView
        id="pole"
        data={poleData}
        className="pointer-events-none absolute inset-0 z-10"
      />

      <ol aria-label="Stations" className="absolute inset-0">
        {network.stations.map((station) => {
          const project = bySlug.get(station.slug);
          const top = y(station.rows[0] ?? 0) - DOT / 2;
          const span = y(station.rows.at(-1) ?? 0) - y(station.rows[0] ?? 0);
          const below = labelBelow(network, station);
          const lines = station.lines
            .map((id) => lineOf.get(id)?.name)
            .filter(Boolean)
            .join(", ");
          const status = project ? departures[project.status] : null;
          return (
            <li
              key={station.slug}
              className="absolute"
              style={{
                left: x(station.col) - CX / 2 + 6,
                width: CX - 12,
                top: below ? top - 6 : top - LABEL - 4,
                height: span + DOT + LABEL + 10,
              }}
            >
              <Link
                href={`/projects/${station.slug}`}
                transitionTypes={forwardTypes()}
                data-transition="forward"
                data-station={station.slug}
                data-scene-item={`project:${station.slug}`}
                data-scene-label={`${station.name}|${project?.year ?? ""}|${status?.label ?? ""}`}
                data-cursor="Board"
                className={cn(
                  "group flex h-full flex-col items-center rounded-md text-center outline-offset-0",
                  below ? "pt-1.5" : "flex-col-reverse pb-1.5"
                )}
              >
                <span
                  aria-hidden
                  style={{ height: span + DOT }}
                  className={cn(
                    "block flex-none rounded-full border-[3.5px] border-ink bg-surface transition-[background-color,scale] duration-150 group-focus-visible:bg-signal fine:group-hover:bg-signal",
                    station.interchange ? "w-[22px]" : "w-[18px]"
                  )}
                />
                <span
                  className={cn(
                    "block max-w-full rounded-sm px-1.5 text-[0.9375rem] leading-[1.15] font-extrabold tracking-[-0.01em] text-balance [overflow-wrap:anywhere] group-focus-visible:bg-signal group-focus-visible:text-signal-ink fine:group-hover:underline",
                    below ? "mt-2" : "mb-2"
                  )}
                >
                  {station.name}
                </span>
                <span className="sr-only">
                  {`, ${station.interchange ? "interchange" : "station"} on ${lines}`}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </>
  );
}

/** The key to the lines: their colour, name, every technology they stand for and their stops. */
export function LineKey({
  network,
  className,
}: {
  network: ProjectNetwork;
  className?: string;
}) {
  return (
    <ul
      aria-label="Lines"
      className={cn(
        "grid content-start gap-x-8 gap-y-3 sm:grid-cols-2",
        className
      )}
    >
      {network.lines.map((line) => (
        <li
          key={line.id}
          style={lineStyle(line)}
          className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-3"
        >
          <span aria-hidden className="h-2 rounded-full bg-(--c)" />
          <span className="text-sm leading-snug">
            <b className="font-extrabold">{line.name} line</b>
            {line.techs.length > 1 ? (
              <span className="text-ink-soft">
                {" "}
                with {line.techs.slice(1).join(", ")}
              </span>
            ) : null}
            <span className="font-mono text-mono-xs text-ink-soft">
              {" "}
              · {line.stations.length}{" "}
              {line.stations.length === 1 ? "stop" : "stops"}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** A station's card: the project, the lines calling there, and where to change. */
export function StationCard({
  project,
  station,
  network,
}: {
  project: Project;
  station: ProjectStation;
  network: ProjectNetwork;
}) {
  const status = departures[project.status];
  const lines = station.lines.flatMap((id) => {
    const line = network.lines.find((l) => l.id === id);
    return line ? [line] : [];
  });
  const change = new Set(
    lines.flatMap((line) => line.stations).filter((s) => s !== station.slug)
  );
  const names = network.stations
    .filter((s) => change.has(s.slug))
    .map((s) => s.name);
  return (
    <article className="rounded-lg bg-sign p-5 text-on-sign dark:shadow-[0_0_0_1px_var(--color-rule)]">
      <p className="font-mono text-mono-xs font-semibold tracking-[0.1em] text-on-sign-soft uppercase">
        {station.interchange ? "Interchange" : "Station"}
        {project.year != null ? ` · since ${project.year}` : ""}
      </p>
      <h3 className="mt-2 text-h3 leading-tight font-extrabold tracking-[-0.02em]">
        {project.name}
      </h3>
      <p className="mt-2 text-sm leading-snug text-on-sign-soft">
        {project.tagline}
      </p>
      <ul
        aria-label="Lines calling here"
        className="mt-4 flex flex-wrap gap-1.5"
      >
        {lines.map((line) => (
          <li
            key={line.id}
            style={lineStyle(line)}
            className="rounded-[3px] bg-(--c) px-2 pt-1 pb-0.5 text-xs font-bold text-badge-ink"
          >
            {line.name}
          </li>
        ))}
      </ul>
      {names.length > 0 ? (
        <p className="mt-3 text-sm leading-snug">
          <span className="text-on-sign-soft">Change here for </span>
          {names.join(", ")}
        </p>
      ) : null}
      <p className="mt-4 flex items-center justify-between gap-3 border-t border-board-rule pt-3 font-mono text-mono-xs font-semibold tracking-[0.08em] uppercase">
        <span className={status.tone === "late" ? "text-signal" : undefined}>
          {status.label}
        </span>
        <span className="text-on-sign-soft">Select to board</span>
      </p>
    </article>
  );
}
