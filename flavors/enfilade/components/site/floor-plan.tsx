import Link from "next/link";
import { planRooms } from "@/flavors/enfilade/lib/floor-plan";
import { cn } from "@/flavors/enfilade/lib/utils";

/**
 * The plan of the whole show: the foyer and the four galleries on one axis,
 * the rooms off the corridor below, each a link, a dot in the room given as
 * `current`. Drawn the same in the leaflet and on the 404.
 */
export function FloorPlanGrid({
  current,
  className,
}: {
  current: string | null;
  className?: string;
}) {
  return (
    <ul
      className={cn(
        "leaflet-plan grid aspect-[12/7] grid-cols-12 grid-rows-7",
        className
      )}
    >
      {planRooms.map((room) => {
        const here = current === room.href;
        return (
          <li
            key={room.href}
            className="leaflet-room relative"
            style={{
              gridColumn: `${room.col} / span ${room.cols}`,
              gridRow: `${room.row} / span ${room.rows}`,
            }}
          >
            <Link
              href={room.href}
              aria-current={here ? "page" : undefined}
              className="group flex size-full flex-col justify-between p-1.5 text-[0.6875rem] leading-tight break-normal hyphens-none text-ink transition-colors duration-(--duration-ui) aria-[current=page]:bg-patina/10 sm:p-2 sm:text-[0.8125rem] fine:hover:bg-ink/5"
            >
              <span>
                {room.numeral ? (
                  <span className="numeral-italic text-patina">
                    {room.numeral}{" "}
                  </span>
                ) : null}
                {room.name}
              </span>
              {here ? (
                <span className="flex items-center gap-1.5 smallcaps whitespace-nowrap text-patina!">
                  <span
                    aria-hidden
                    className="leaflet-dot size-2.5 shrink-0 rounded-full bg-patina"
                  />
                  {/* On a narrow plan the dot says it; the leaflet's head names the room. */}
                  <span className="max-sm:sr-only">Here</span>
                </span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
