import type { Side } from "@/flavors/enfilade/lib/gallery";
import { arcPath, MAP, mapPoint } from "@/flavors/enfilade/lib/room";
import { cn } from "@/flavors/enfilade/lib/utils";

export type GuideStop = { id: string; title: string };

/**
 * The plan of one room the visitor carries: the wall along the top, the
 * work on its plinth against it, the walkable arc and the numbered stops on
 * the floor. Each stop is a real link to its wall text, so it works before
 * any script; the guide driver then walks the camera and moves the
 * "you are here" marker. The marker and the stops' `data-current` are the
 * only things the client writes.
 */
export function GuideMap({
  stops,
  angles,
  side,
  compact = false,
  children,
}: {
  stops: readonly GuideStop[];
  angles: readonly number[];
  side: Side;
  /** The phone's smaller plan: smaller stops, still 32 px to tap. */
  compact?: boolean;
  /** The walk-around control, once the driver loads. */
  children?: React.ReactNode;
}) {
  const here = mapPoint(angles[0] ?? 0, side);
  return (
    <div data-guide className="relative">
      <div
        data-guide-surface
        className="relative aspect-[240/176] w-full touch-pan-y select-none"
      >
        <svg
          aria-hidden
          viewBox={`0 0 ${MAP.width} ${MAP.height}`}
          className="absolute inset-0 size-full overflow-visible"
        >
          {/* The wall the work stands against, hatched as a plan cuts it. */}
          <rect
            x="8"
            y="6"
            width={MAP.width - 16}
            height="8"
            className="fill-line-strong"
          />
          <rect
            x={MAP.cx - 13}
            y={MAP.cy - 13}
            width="26"
            height="26"
            className="fill-raise stroke-ink"
            strokeWidth="1"
          />
          <circle cx={MAP.cx} cy={MAP.cy} r="6" className="fill-patina" />
          <path
            d={arcPath(side)}
            className="fill-none stroke-line-strong"
            strokeWidth="1"
            strokeDasharray="2 4"
          />
          {/* The door this bay is entered by. */}
          <text
            x={side === -1 ? 10 : MAP.width - 10}
            y={MAP.height - 4}
            textAnchor={side === -1 ? "start" : "end"}
            className="fill-faint font-label text-[9px] tracking-[0.14em] uppercase"
          >
            Door
          </text>
        </svg>
        <span
          aria-hidden
          data-guide-marker
          style={{
            left: `${(here.x / MAP.width) * 100}%`,
            top: `${(here.y / MAP.height) * 100}%`,
          }}
          className={cn(
            "pointer-events-none absolute z-10 -translate-1/2",
            compact ? "size-7" : "size-9",
            "rounded-full border-2 border-ink transition-[left,top] duration-(--duration-ui)"
          )}
        />
        <ol aria-label="Guide stops" className="absolute inset-0">
          {stops.map((stop, i) => {
            const at = mapPoint(angles[i] ?? 0, side);
            return (
              <li
                key={stop.id}
                className="absolute -translate-1/2"
                style={{
                  left: `${(at.x / MAP.width) * 100}%`,
                  top: `${(at.y / MAP.height) * 100}%`,
                }}
              >
                <a
                  href={`#${stop.id}`}
                  data-guide-stop={i}
                  data-current={i === 0 ? "" : undefined}
                  className={cn(
                    "group grid place-items-center",
                    compact ? "size-8" : "size-11"
                  )}
                >
                  <span
                    className={cn(
                      "grid place-items-center",
                      compact
                        ? "size-6 text-[0.8125rem]"
                        : "size-7 text-[0.9375rem]",
                      "rounded-full border border-ink bg-ground numeral leading-none text-ink transition-colors duration-(--duration-ui) group-data-current:border-patina group-data-current:bg-patina group-data-current:text-ground fine:group-hover:border-patina"
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="sr-only">
                    Stop {i + 1}: {stop.title}
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </div>
      {children}
    </div>
  );
}

/**
 * The phone's guide: the same numbered stops as a strip under the room
 * band, so the plan never stands over the work. Each stop is still a link
 * to its wall text; the driver adds the walk-round range beside them.
 */
export function GuideStrip({
  stops,
  children,
}: {
  stops: readonly GuideStop[];
  children?: React.ReactNode;
}) {
  return (
    <div data-guide className="flex items-center gap-3">
      <ol aria-label="Guide stops" className="flex shrink-0 items-center">
        {stops.map((stop, i) => (
          <li key={stop.id}>
            <a
              href={`#${stop.id}`}
              data-guide-stop={i}
              data-current={i === 0 ? "" : undefined}
              className="group grid size-10 place-items-center"
            >
              <span className="grid size-7 place-items-center rounded-full border border-ink bg-ground numeral text-[0.875rem] leading-none text-ink transition-colors duration-(--duration-ui) group-data-current:border-patina group-data-current:bg-patina group-data-current:text-ground">
                {i + 1}
              </span>
              <span className="sr-only">
                Stop {i + 1}: {stop.title}
              </span>
            </a>
          </li>
        ))}
      </ol>
      {children}
    </div>
  );
}
