import * as React from "react";
import {
  cardinals,
  DEC_EDGE,
  DISC_R,
  discFigure,
  discPoint,
  discRadius,
  horizonPath,
  LATITUDE,
  PLANI_SIZE,
  type RingSlot,
} from "@/flavors/almanac/lib/planisphere";
import { starRadius } from "@/flavors/almanac/lib/plate";
import { equatorial, type Sky } from "@/flavors/almanac/lib/sky";

const f = (n: number) => n.toFixed(1);
const C = PLANI_SIZE / 2;
/** The date ring's annulus, outside the disc. */
const RING_IN = DISC_R + 6;
const RING_OUT = DISC_R + 58;

/**
 * The disc's fixed drawing: graticule, field stars and the date ring. It never
 * changes with the turn, so it is memoised apart from the figures.
 */
const DiscBase = React.memo(function DiscBase({
  sky,
  slots,
}: {
  sky: Sky;
  slots: readonly RingSlot[];
}) {
  const field = sky.field.filter((s) => s.mag < 4.9).slice(0, 700);
  const parallels = [60, 30, 0, -30].map((dec) => discRadius(dec));
  const spokes = Array.from({ length: 12 }, (_, i) => {
    const p = discPoint(i * 2, DEC_EDGE);
    const q = discPoint(i * 2, 80);
    return { x1: C + q.x, y1: C + q.y, x2: C + p.x, y2: C + p.y };
  });
  return (
    <>
      <circle className="pl-disc-face" cx={C} cy={C} r={RING_OUT} />
      <circle className="pl-sky" cx={C} cy={C} r={DISC_R} />
      <g className="pl-grid">
        {parallels.map((r, i) => (
          <circle
            key={i}
            cx={C}
            cy={C}
            r={f(r)}
            data-eq={i === 2 ? "" : undefined}
          />
        ))}
        {spokes.map((s, i) => (
          <line key={i} x1={f(s.x1)} y1={f(s.y1)} x2={f(s.x2)} y2={f(s.y2)} />
        ))}
      </g>
      <g className="pl-field">
        {field.map((s, i) => {
          const { ra, dec } = equatorial(s);
          if (dec < DEC_EDGE) return null;
          const p = discPoint(ra, dec);
          return (
            <circle
              key={i}
              cx={f(C + p.x)}
              cy={f(C + p.y)}
              r={f(Math.max(0.8, starRadius(s.mag) * 0.5))}
            />
          );
        })}
      </g>
      <g className="pl-ring">
        <circle className="pl-ring-edge" cx={C} cy={C} r={RING_IN} />
        <circle className="pl-ring-edge" cx={C} cy={C} r={RING_OUT} />
        {slots.map((slot, i) => {
          // Month ticks inside each slot, the slot's edge long.
          const ticks = Array.from({ length: 12 }, (_, m) => {
            const h = slot.from + ((slot.to - slot.from) * m) / 12;
            const a = -h * 15 * (Math.PI / 180);
            const long = m === 0;
            const r0 = RING_IN;
            const r1 = RING_IN + (long ? 52 : m === 6 ? 16 : 9);
            return (
              <line
                key={m}
                data-major={long ? "" : undefined}
                x1={f(C + r0 * Math.sin(a))}
                y1={f(C + r0 * Math.cos(a))}
                x2={f(C + r1 * Math.sin(a))}
                y2={f(C + r1 * Math.cos(a))}
              />
            );
          });
          const a = -slot.mid * 15;
          const rad = (a * Math.PI) / 180;
          const r = RING_IN + 34;
          const x = C + r * Math.sin(rad);
          const y = C + r * Math.cos(rad);
          // Tangential, reading left to right along the bottom of the disc.
          const turn = -a;
          return (
            <g key={i}>
              {ticks}
              <text
                className="pl-year"
                x={f(x)}
                y={f(y)}
                transform={`rotate(${f(turn)} ${f(x)} ${f(y)})`}
                dominantBaseline="middle"
              >
                {slot.year ?? "Undated"}
              </text>
            </g>
          );
        })}
      </g>
    </>
  );
});

/** One figure on the disc: lines, stars and a name kept upright as the disc turns. */
const DiscFigure = React.memo(function DiscFigure({
  sky,
  index,
  up,
  lit,
  chosen,
  names,
}: {
  sky: Sky;
  index: number;
  up: boolean;
  lit: boolean;
  chosen: boolean;
  names: boolean;
}) {
  const c = sky.constellations[index];
  if (!c) return null;
  const { stars, lines, centre } = discFigure(c);
  const extent = Math.max(
    26,
    ...stars.map((s) => Math.hypot(s.x - centre.x, s.y - centre.y))
  );
  // The name sits outward from the pole, past the figure's spread.
  const out = Math.hypot(centre.x, centre.y) || 1;
  const nx = C + centre.x + (centre.x / out) * (extent + 22);
  const ny = C + centre.y + (centre.y / out) * (extent + 22);
  return (
    <g
      className="pl-fig"
      data-con={c.index}
      data-slug={c.slug}
      data-up={up ? "" : undefined}
      data-lit={lit ? "" : undefined}
      data-chosen={chosen ? "" : undefined}
    >
      {lines.map((l, i) => (
        <line
          key={i}
          className="pl-line"
          x1={f(C + l.x1)}
          y1={f(C + l.y1)}
          x2={f(C + l.x2)}
          y2={f(C + l.y2)}
        />
      ))}
      {stars.map((s, i) => (
        <circle
          key={i}
          className="pl-star"
          cx={f(C + s.x)}
          cy={f(C + s.y)}
          r={f(Math.max(3.4, starRadius(s.mag) * 1.25))}
        />
      ))}
      {/* A generous hit area for the pointer, the figure's whole spread. */}
      <circle
        className="pl-hit"
        cx={f(C + centre.x)}
        cy={f(C + centre.y)}
        r={f(extent + 14)}
      />
      {names ? (
        <text className="pl-name" x={f(nx)} y={f(ny)} dominantBaseline="middle">
          {c.name}
        </text>
      ) : null}
    </g>
  );
});

/**
 * The planisphere drawn flat: the disc (sky, date ring) turned by `--turn`
 * on the root, and over it the fixed cover with the horizon window, the
 * cardinal points and the meridian index. Pure, so the 404 prints it on the
 * server and the index draws the same picture at first paint.
 */
export function PlanisphereSvg({
  sky,
  slots,
  turn,
  up,
  lit = -1,
  chosen = -1,
  names = true,
  className,
}: {
  sky: Sky;
  slots: readonly RingSlot[];
  /** Degrees the disc is turned (`discTurn(lst)`). */
  turn: number;
  /** Catalogue indices above the horizon. */
  up: ReadonlySet<number>;
  lit?: number;
  chosen?: number;
  names?: boolean;
  className?: string;
}) {
  const card = cardinals();
  const cover = `M${C - DISC_R} ${C}a${DISC_R} ${DISC_R} 0 1 0 ${DISC_R * 2} 0a${DISC_R} ${DISC_R} 0 1 0 ${-DISC_R * 2} 0Z${horizonPath()}`;
  const style: React.CSSProperties & { "--turn": string } = {
    "--turn": `${turn.toFixed(2)}deg`,
  };
  return (
    <svg
      viewBox={`0 0 ${PLANI_SIZE} ${PLANI_SIZE}`}
      aria-hidden
      focusable="false"
      className={className ? `planisphere ${className}` : "planisphere"}
      style={style}
    >
      <g className="pl-disc">
        <DiscBase sky={sky} slots={slots} />
        {sky.constellations.map((c) => (
          <DiscFigure
            key={c.index}
            sky={sky}
            index={c.index}
            up={up.has(c.index)}
            lit={lit === c.index}
            chosen={chosen === c.index}
            names={names}
          />
        ))}
      </g>
      <path className="pl-cover" d={cover} fillRule="evenodd" />
      <path className="pl-horizon" d={horizonPath()} />
      <g className="pl-cardinal">
        <text x={card.S.x} y={card.S.y - 14}>
          S
        </text>
        <text x={card.N.x} y={card.N.y + 30}>
          N
        </text>
        <text x={card.E.x + 18} y={card.E.y + 8}>
          E
        </text>
        <text x={card.W.x - 18} y={card.W.y + 8}>
          W
        </text>
      </g>
      <g className="pl-index">
        <path d={`M${C} ${C + RING_IN - 2}l-9 -16h18Z`} />
        <line x1={C} y1={C + RING_IN} x2={C} y2={C + RING_OUT + 14} />
      </g>
      <text className="pl-print" x={C} y={C - DISC_R + 92}>
        {`Planisphere \u00b7 cut for latitude ${LATITUDE}\u00b0 N`}
      </text>
      <text className="pl-note" x={C} y={C - DISC_R + 150}>
        Set a year against the index: the figures
      </text>
      <text className="pl-note" x={C} y={C - DISC_R + 182}>
        begun that year cross the meridian.
      </text>
    </svg>
  );
}
