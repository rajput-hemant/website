import {
  carriedNote,
  type AlmanacDate,
} from "@/flavors/almanac/lib/almanac-date";
import { cn } from "@/flavors/almanac/lib/utils";

/**
 * The line an instrument shows when it opened on the date another
 * instrument set (one almanac, one date), until the reader moves it.
 */
export function CarriedNote({
  date,
  shown,
  className,
}: {
  date: AlmanacDate | null;
  /** What the instrument opened on, in its own words. */
  shown?: string | undefined;
  className?: string;
}) {
  if (!date) return null;
  return (
    <p
      data-carried=""
      data-print="hide"
      className={cn("italic-serif text-[1rem] text-faint", className)}
    >
      {carriedNote(date, shown)}
    </p>
  );
}
