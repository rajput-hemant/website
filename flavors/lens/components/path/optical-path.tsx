import { pad2, type Prescription } from "@/flavors/lens/lib/optics";
import { cn } from "@/flavors/lens/lib/utils";

const W = 1000;
const AXIS = 96;
const LEFT = 16;
const RIGHT = 960;
const H = 176;

/**
 * The career as an optical path, drawn: light enters from the left, passes
 * through one element per role (as wide as the role was long, concurrent
 * roles stacked across the beam), and comes to focus at today.
 * Decorative: the list beside it carries every fact.
 */
export function OpticalPath({
  path,
  className,
}: {
  path: Prescription;
  className?: string;
}) {
  const x = (month: number) => LEFT + (month / path.span) * (RIGHT - LEFT);
  const years: number[] = [];
  for (let year = path.from; year <= path.to; year++) years.push(year);
  const step = years.length > 14 ? 4 : years.length > 7 ? 2 : 1;
  const rays = [-34, -17, 17, 34];
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${W} ${H}`}
      className={cn("block h-auto w-full overflow-visible", className)}
    >
      {rays.map((dy) => (
        <path
          key={dy}
          d={`M0 ${AXIS + dy} L${RIGHT} ${AXIS}`}
          className="fill-none stroke-line-strong"
          strokeWidth={0.75}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <path
        d={`M0 ${AXIS}H${W}`}
        className="fill-none stroke-ink"
        strokeWidth={0.75}
        strokeDasharray="10 4 2 4"
        vectorEffect="non-scaling-stroke"
      />
      {path.elements.map((element) => {
        const left = x(element.start);
        const right = Math.max(left + 6, x(element.start + element.months));
        /* The faces bulge outward from inside the element's span, so
           elements that meet end to end touch without overlapping. */
        const inset = Math.min(12, (right - left) * 0.25);
        const x0 = left + inset;
        const x1 = right - inset;
        const band = 96 / path.lanes;
        const cy = AXIS + (element.lane - (path.lanes - 1) / 2) * band;
        const half = Math.min(42, band * 0.4);
        const bulge = inset;
        return (
          <g key={element.role.id}>
            <path
              d={`M${x0} ${cy - half} Q${x0 - bulge} ${cy} ${x0} ${cy + half} L${x1} ${cy + half} Q${x1 + bulge} ${cy} ${x1} ${cy - half} Z`}
              className={cn(
                element.current
                  ? "fill-beam/15 stroke-beam"
                  : "fill-ground stroke-ink"
              )}
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
            {x1 - x0 > 24 ? (
              <text
                x={(x0 + x1) / 2}
                y={cy + 4}
                textAnchor="middle"
                className="fill-faint font-mono text-[11px] tracking-[0.06em] max-sm:hidden"
              >
                {pad2(element.n)}
              </text>
            ) : null}
          </g>
        );
      })}
      <circle cx={RIGHT} cy={AXIS} r={3.5} className="fill-beam" />
      <text
        x={RIGHT + 10}
        y={AXIS - 10}
        className="fill-beam font-mono text-[28px] tracking-[0.06em] uppercase sm:text-[16px] lg:text-[11px]"
      >
        Now
      </text>
      {years.map((year, i) =>
        i % step === 0 ? (
          <g
            key={year}
            className={cn(
              i % (step * 3) !== 0 && i !== years.length - 1 && "max-sm:hidden"
            )}
          >
            <path
              d={`M${x(Math.max(0, year * 12 - path.origin))} ${H - 30}v6`}
              className="stroke-line-strong"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
            <text
              x={x(Math.max(0, year * 12 - path.origin))}
              y={H - 8}
              textAnchor="middle"
              className="fill-faint font-mono text-[28px] tracking-[0.04em] sm:text-[16px] lg:text-[11px]"
            >
              {year}
            </text>
          </g>
        ) : null
      )}
    </svg>
  );
}
