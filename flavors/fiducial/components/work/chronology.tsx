import { cn } from "@/flavors/fiducial/lib/utils";

import type { Experience } from "@/lib/data/types";
import { formatTenure, monthIndex, parseIsoDate } from "@/lib/format";

/**
 * Every role, newest first, as a chronology: the years, the role, and one
 * track on a shared time scale, from the month it began to the month it
 * ended, with a vertex at its end (in pencil red for the role still running).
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
    return { role, start, end: Math.max(start, end) };
  });
  const first = Math.min(now, ...rows.map((r) => r.start));
  const span = Math.max(1, now - first);
  const at = (month: number) =>
    `${(Math.min(span, Math.max(0, month - first)) / span) * 100}%`;
  if (rows.length === 0) {
    return (
      <p className={cn("caption text-lead text-soft", className)}>
        No roles on record yet.
      </p>
    );
  }
  return (
    <ol className={cn("border-t border-line-strong", className)}>
      {rows.map(({ role, start, end }) => {
        const running = !role.endDate;
        const from = parseIsoDate(role.startDate).year;
        const to = role.endDate ? parseIsoDate(role.endDate).year : null;
        const title = (
          <>
            <span className="block font-display text-h3">{role.company}</span>
            <span className="block text-sm text-soft">{role.title}</span>
          </>
        );
        return (
          <li
            key={role.id}
            className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-2 border-b border-line py-5 sm:grid-cols-[7rem_minmax(0,1fr)_minmax(0,1.1fr)_6.5rem] sm:items-center"
          >
            <span className="text-sm text-soft figures">
              {from}
              {to === from ? "" : <> to {to ?? "now"}</>}
            </span>
            <span className="min-w-0">
              {hrefFor ? (
                <a
                  href={hrefFor(role)}
                  className="underline decoration-transparent underline-offset-[0.22em] transition-[text-decoration-color] duration-(--duration-ui) fine:hover:decoration-accent"
                >
                  {title}
                </a>
              ) : (
                title
              )}
            </span>
            <span
              aria-hidden
              className="relative col-start-2 row-start-2 h-2.5 self-center sm:col-start-auto sm:row-start-auto"
            >
              <span className="absolute inset-x-0 top-1/2 h-px border-t border-dotted border-line-strong" />
              <span
                className="absolute top-1/2 h-px bg-ink"
                style={{ left: at(start), right: `calc(100% - ${at(end)})` }}
              />
              <span
                className={cn(
                  "absolute top-0 size-2.5 -translate-x-1/2 rounded-full border",
                  running ? "border-accent bg-accent" : "border-ink bg-ground"
                )}
                style={{ left: at(end) }}
              />
            </span>
            <span className="col-start-1 row-start-2 text-sm figures sm:col-start-auto sm:row-start-auto sm:text-right">
              {formatTenure(role.startDate, role.endDate ?? today)}
              {running ? <span className="sr-only">, current role</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
