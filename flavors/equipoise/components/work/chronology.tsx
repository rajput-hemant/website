import { cn } from "@/flavors/equipoise/lib/utils";

import type { Experience } from "@/lib/data/types";
import { formatTenure, monthIndex, parseIsoDate } from "@/lib/format";

/**
 * Every role, newest first, as a chronology: the years, the role, and a
 * rod whose length is the time served, weighted at its end by a disc (red
 * for the role that is still running).
 */
export function Chronology({
  roles,
  today,
  hrefFor,
  className,
}: {
  roles: readonly Experience[];
  today: Date;
  /** Links each entry somewhere, e.g. its section on the experience page. */
  hrefFor?: (role: Experience) => string;
  className?: string;
}) {
  const now = monthIndex(today);
  const rows = roles.map((role) => {
    const start = monthIndex(role.startDate);
    const end = role.endDate ? monthIndex(role.endDate) : now;
    return { role, months: Math.max(1, end - start + 1) };
  });
  const longest = Math.max(1, ...rows.map((r) => r.months));
  if (rows.length === 0) {
    return (
      <p className={cn("caption text-lead text-soft", className)}>
        No roles on record yet.
      </p>
    );
  }
  return (
    <ol className={cn("border-t border-line-strong", className)}>
      {rows.map(({ role, months }) => {
        const running = !role.endDate;
        const from = parseIsoDate(role.startDate).year;
        const to = role.endDate ? parseIsoDate(role.endDate).year : null;
        const title = (
          <>
            <span className="block font-semibold tracking-[-0.015em]">
              {role.company}
            </span>
            <span className="block text-sm text-soft">{role.title}</span>
          </>
        );
        return (
          <li
            key={role.id}
            className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-2 border-b border-line py-4 sm:grid-cols-[7rem_minmax(0,1fr)_minmax(0,1.1fr)_6.5rem] sm:items-center"
          >
            <span className="text-sm text-soft figures">
              {from}
              {to === from ? "" : <> to {to ?? "now"}</>}
            </span>
            <span className="min-w-0">
              {hrefFor ? (
                <a
                  href={hrefFor(role)}
                  className="underline decoration-transparent underline-offset-[0.22em] transition-[text-decoration-color] duration-(--duration-ui) fine:hover:decoration-red"
                >
                  {title}
                </a>
              ) : (
                title
              )}
            </span>
            <span
              aria-hidden
              className="col-start-2 flex items-center sm:col-start-auto"
            >
              <span
                className="h-px bg-ink"
                style={{ width: `${(months / longest) * 100}%` }}
              />
              <span
                className={cn(
                  "-ml-px size-2.5 shrink-0 rounded-full",
                  running ? "bg-paint-red" : "bg-ink"
                )}
              />
            </span>
            <span className="col-start-2 text-sm figures sm:col-start-auto sm:text-right">
              {formatTenure(role.startDate, role.endDate ?? today)}
              {running ? <span className="sr-only">, current role</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
