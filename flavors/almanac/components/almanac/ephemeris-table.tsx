import {
  pad2,
  safeMonthYear,
  transit,
  type EphemerisRow,
} from "@/flavors/almanac/lib/almanac";
import { cn } from "@/flavors/almanac/lib/utils";

/**
 * The ephemeris: one row per role, newest first. Each body rises (its start),
 * sets (its end, or is still above the horizon) and transits for so long.
 * A real table, so it reads row by row with a screen reader.
 */
export function EphemerisTable({
  rows,
  hrefFor,
  caption,
  className,
}: {
  rows: readonly EphemerisRow[];
  hrefFor?: (id: string) => string;
  caption: string;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 overflow-x-auto", className)}>
      <table className="w-full border-collapse text-left figures">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-ink">
            <th scope="col" className="py-2 pr-4 caps font-normal">
              No.
            </th>
            <th scope="col" className="py-2 pr-4 caps font-normal">
              Body
            </th>
            <th
              scope="col"
              className="py-2 pr-4 caps font-normal max-md:hidden"
            >
              Office
            </th>
            <th scope="col" className="py-2 pr-4 caps font-normal">
              Rises
            </th>
            <th scope="col" className="py-2 pr-4 caps font-normal">
              Sets
            </th>
            <th
              scope="col"
              className="py-2 text-right caps font-normal max-sm:hidden"
            >
              Transit
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const n = rows.length - i;
            const name = hrefFor ? (
              <a
                href={hrefFor(row.role.id)}
                className="underline decoration-transparent underline-offset-[0.2em] fine:hover:decoration-accent"
              >
                {row.role.company}
              </a>
            ) : (
              row.role.company
            );
            return (
              <tr
                key={row.role.id}
                className="border-b border-line align-baseline"
              >
                <td className="py-2.5 pr-4 mono text-faint">{pad2(n)}</td>
                <th scope="row" className="py-2.5 pr-4 text-left font-normal">
                  <span className="text-[1.1875rem]">{name}</span>
                  <span className="block text-[0.9375rem] text-soft md:hidden">
                    {row.role.title}
                  </span>
                </th>
                <td className="py-2.5 pr-4 text-soft max-md:hidden">
                  {row.role.title}
                </td>
                <td className="py-2.5 pr-4 whitespace-nowrap">
                  {safeMonthYear(row.role.startDate) || "\u2013"}
                </td>
                <td className="py-2.5 pr-4 whitespace-nowrap">
                  {row.current ? (
                    <span className="italic-serif text-accent">above</span>
                  ) : (
                    safeMonthYear(row.role.endDate)
                  )}
                </td>
                <td className="py-2.5 text-right whitespace-nowrap text-soft max-sm:hidden">
                  {transit(row.months)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
