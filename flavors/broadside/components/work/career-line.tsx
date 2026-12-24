import type { CareerLine as Line } from "@/flavors/broadside/lib/career";
import { cssVars } from "@/flavors/broadside/lib/utils";

/**
 * The career as one line: each role a bar on a shared axis, overlapping roles
 * stacked, years ticked along the foot. A picture of what the list below says
 * in words, so it is hidden from assistive tech; each bar links to its role.
 */
export function CareerLine({ line }: { line: Line }) {
  if (line.bars.length === 0) return null;
  return (
    <figure data-print="hide" className="m-0">
      <div
        aria-hidden
        className="relative border-b-2 border-ink pb-8"
        style={cssVars({ "--lanes": String(line.lanes) })}
      >
        <div className="relative h-[calc(var(--lanes)*3.25rem)]">
          {line.bars.map((bar) => (
            <a
              key={bar.id}
              href={`#${bar.id}`}
              tabIndex={-1}
              data-season-bar={bar.id}
              data-cursor="Jump"
              style={cssVars({
                "--l": `${(bar.left * 100).toFixed(3)}%`,
                "--w": `${(bar.width * 100).toFixed(3)}%`,
                "--lane": String(bar.lane),
              })}
              className={`absolute top-[calc(var(--lane)*3.25rem)] left-(--l) flex h-11 w-(--w) min-w-2 items-center overflow-hidden px-2.5 text-[0.8125rem] font-semibold whitespace-nowrap transition-colors duration-(--duration-ui) ${bar.current ? "bg-signal text-on-signal" : "bg-ink text-ground fine:hover:bg-signal fine:hover:text-on-signal"}`}
            >
              {bar.company}
            </a>
          ))}
        </div>
        {line.ticks.map((tick) => (
          <span
            key={tick.year}
            style={cssVars({ "--at": `${(tick.at * 100).toFixed(3)}%` })}
            className="absolute bottom-0 left-(--at) -translate-x-1/2 translate-y-1/2 bg-ground px-1 meta"
          >
            {tick.year}
          </span>
        ))}
      </div>
      <figcaption className="sr-only">
        {line.bars.length} roles since {line.firstYear}; the list below has each
        one.
      </figcaption>
    </figure>
  );
}
