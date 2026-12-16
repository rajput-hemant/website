import { pad2, type Prescription } from "@/flavors/lens/lib/optics";
import { cn } from "@/flavors/lens/lib/utils";

const W = 1000;
const AXIS = 96;
const LEFT = 16;
const RIGHT = 960;
const H = 176;
/** An element narrower than this (drawing units) keeps its number to itself. */
const LABELLED = 40;

/** A drawing coordinate as a percentage of the box, for the HTML labels. */
const pct = (value: number, of: number) =>
  `${((value / of) * 100).toFixed(3)}%`;

/**
 * The career as an optical path, drawn: light enters from the left, passes
 * through one element per role (as wide as the role was long, concurrent
 * roles stacked across the beam), and comes to focus at today.
 * Decorative: the list beside it carries every fact.
 *
 * The drawing scales with its column; the labels are HTML over it, placed
 * in percent, so the micro type stays 11px whether the path is drawn half
 * width beside the bench or across the page.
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
  const elements = path.elements.map((element) => {
    const left = x(element.start);
    const right = Math.max(left + 6, x(element.start + element.months));
    /* The faces bulge outward from inside the element's span, so
       elements that meet end to end touch without overlapping. */
    const inset = Math.min(12, (right - left) * 0.25);
    const band = 96 / path.lanes;
    return {
      element,
      x0: left + inset,
      x1: right - inset,
      cy: AXIS + (element.lane - (path.lanes - 1) / 2) * band,
      half: Math.min(42, band * 0.4),
      bulge: inset,
    };
  });
  const ticks = years
    .map((year, i) => ({
      year,
      at: x(Math.max(0, year * 12 - path.origin)),
      /* On a phone only every third label and the last stay. */
      narrow: i % (step * 3) === 0 || i === years.length - 1,
      shown: i % step === 0,
    }))
    .filter((tick) => tick.shown);

  return (
    <div aria-hidden className={cn("relative", className)}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full overflow-visible"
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
        {elements.map(({ element, x0, x1, cy, half, bulge }) => (
          <path
            key={element.role.id}
            d={`M${x0} ${cy - half} Q${x0 - bulge} ${cy} ${x0} ${cy + half} L${x1} ${cy + half} Q${x1 + bulge} ${cy} ${x1} ${cy - half} Z`}
            className={cn(
              element.current
                ? "fill-beam/15 stroke-beam"
                : "fill-ground stroke-ink"
            )}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <circle cx={RIGHT} cy={AXIS} r={3.5} className="fill-beam" />
        {ticks.map((tick) => (
          <path
            key={tick.year}
            d={`M${tick.at} ${H - 30}v6`}
            className={cn(
              "stroke-line-strong",
              !tick.narrow && "max-sm:hidden"
            )}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {elements.map(({ element, x0, x1, cy }) =>
        x1 - x0 > LABELLED ? (
          <span
            key={element.role.id}
            style={{ left: pct((x0 + x1) / 2, W), top: pct(cy, H) }}
            className="absolute -translate-1/2 micro leading-none max-sm:hidden"
          >
            {pad2(element.n)}
          </span>
        ) : null
      )}
      {/* Right of the focal point; on a phone under it, inside the column. */}
      <span
        style={{ left: pct(RIGHT, W), top: pct(AXIS, H) }}
        className="absolute -translate-x-1/2 translate-y-2 micro leading-none text-beam sm:translate-x-2.5 sm:-translate-y-full sm:pb-1.5"
      >
        Now
      </span>
      {ticks.map((tick) => (
        <span
          key={tick.year}
          style={{ left: pct(tick.at, W), top: pct(H - 18, H) }}
          className={cn(
            "absolute -translate-x-1/2 micro leading-none",
            !tick.narrow && "max-sm:hidden"
          )}
        >
          {tick.year}
        </span>
      ))}
    </div>
  );
}
