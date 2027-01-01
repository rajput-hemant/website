import { monthLabel } from "@/flavors/herbarium/lib/tray";
import { cssVars } from "@/flavors/herbarium/lib/utils";
import {
  ringPath,
  ringPoint,
  wedgePath,
  xylem,
} from "@/flavors/herbarium/lib/xylem";
import { sliceBoard } from "@/flavors/herbarium/lib/xylem-slice";

import type { Experience } from "@/lib/data/types";
import { monthIndex } from "@/lib/format";

import { XylemTurn, type WedgeFacts } from "./xylem-turn";

const R = 100;
const f = (n: number) => Math.round(n * 100) / 100;
/**
 * The slab's sawn edge is drawn as its bark round at this many depths
 * through its thickness, back to its underside, so together they make the
 * side of the slab as the lit slice's camera sees it (styles.css).
 */
const EDGE_STEPS = [0.25, 0.5, 0.75, 1];

/**
 * The xylarium disc: the field record cut across like a stem (`lib/xylem.ts`),
 * a ring a month, each station's wood in its own wedge. Drawn here on the
 * server; the turning (`XylemTurn`) is the only script.
 */
export function XylemDisc({
  roles,
  today,
}: {
  roles: readonly Experience[];
  today: Date;
}) {
  const now = monthIndex(today);
  const stations = roles.map((role) => ({
    id: role.id,
    company: role.company,
    title: role.title,
    start: monthIndex(role.startDate),
    end: role.endDate ? monthIndex(role.endDate) : null,
  }));
  const disc = xylem(stations, now);
  const count = disc.wedges.length;
  if (count === 0) return null;
  const facts: WedgeFacts[] = disc.wedges.map((w) => ({
    id: w.id,
    n: w.n,
    company: w.company,
    title: w.title,
    angle: w.angle,
    open: w.open,
    rings: w.rings,
    beside: w.beside,
    dates: `${monthLabel(w.first)} to ${w.open ? "now" : monthLabel(w.last)}`,
  }));
  // The newest station faces the needle first.
  const start = count - 1;
  const gap = count > 1 ? Math.min(3, (360 / count) * 0.06) : 0;
  const years = disc.rings.filter((ring) => ring.annual);

  return (
    <XylemTurn
      wedges={facts}
      start={start}
      first={monthLabel(disc.first)}
      board={sliceBoard(stations, now)}
      wood={
        <>
          {/* The slab's sawn edge: its bark round set back through the
              slab's thickness, in the same 3D as the lit slice, so it shows
              below the face as the lean shows it. It does not turn. */}
          <div aria-hidden className="xylem__edge">
            {EDGE_STEPS.map((depth) => (
              <svg
                key={depth}
                focusable="false"
                viewBox="-134 -134 268 268"
                style={cssVars({ "--depth": String(depth) })}
              >
                <circle r={R * 1.035} />
              </svg>
            ))}
          </div>
          <svg
            aria-hidden
            focusable="false"
            viewBox="-134 -134 268 268"
            className="xylem__wood"
          >
            <circle r={R * 1.035} className="xylem__bark" />
            <circle r={R} className="xylem__ground" />
            {disc.rings.map((ring) => {
              const w = Math.max(0.35, (ring.outer - ring.inner) * R * 0.34);
              return (
                <path
                  key={ring.month}
                  d={ringPath(ring.outer - w / (2 * R), R)}
                  strokeWidth={f(ring.annual ? w + 0.7 : w)}
                  className={ring.annual ? "xylem__year" : "xylem__late"}
                />
              );
            })}
            {disc.wedges.map((w, i) => (
              <path
                key={w.id}
                d={wedgePath(
                  w.inner,
                  w.outer,
                  w.angle - w.half + gap,
                  w.angle + w.half - gap,
                  R
                )}
                className="xylem__band"
                data-wedge={i}
                data-open={w.open ? "" : undefined}
                data-current={i === start ? "" : undefined}
              />
            ))}
            {count > 1
              ? disc.wedges.map((w) => {
                  const [x0, y0] = ringPoint(disc.pith, w.angle - w.half);
                  const [x1, y1] = ringPoint(1, w.angle - w.half);
                  return (
                    <line
                      key={`ray-${w.id}`}
                      x1={f(x0 * R)}
                      y1={f(y0 * R)}
                      x2={f(x1 * R)}
                      y2={f(y1 * R)}
                      className="xylem__ray"
                    />
                  );
                })
              : null}
            <circle r={disc.pith * R} className="xylem__pith" />
          </svg>
        </>
      }
      marks={
        <svg
          aria-hidden
          focusable="false"
          viewBox="-134 -134 268 268"
          className="xylem__marks"
        >
          {disc.wedges.map((w, i) => {
            // Clear of the slab: lying back, its lower edge stands out to 1.1.
            const [x, y] = ringPoint(1.17, w.angle);
            return (
              <text
                key={`n-${w.id}`}
                x={f(x * R)}
                y={f(y * R)}
                className="xylem__n"
                data-wedge={i}
              >
                {String(w.n).padStart(2, "0")}
              </text>
            );
          })}
          {disc.wedges.map((w, i) => (
            <path
              key={`hit-${w.id}`}
              d={wedgePath(0, 1.2, w.angle - w.half, w.angle + w.half, R)}
              className="xylem__hit"
              data-pick={i}
            />
          ))}
        </svg>
      }
      scale={
        <svg
          aria-hidden
          focusable="false"
          viewBox="-134 -134 268 268"
          className="xylem__scale"
        >
          <line x1="0" y1={-R * 1.02} x2="0" y2={-disc.pith * R} />
          {years.map((ring) => (
            <g
              key={ring.month}
              transform={`translate(0 ${f(-ring.inner * R)})`}
            >
              <line x1="-3" x2="3" />
              <text x="5" dy="1.2">
                {Math.floor(ring.month / 12)}
              </text>
            </g>
          ))}
          <path d="M-5 -134L5 -134L0 -124Z" className="xylem__needle" />
        </svg>
      }
    />
  );
}
