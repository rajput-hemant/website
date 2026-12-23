import { cn } from "@/flavors/ringdown/lib/utils";

import type { Experience } from "@/lib/data/types";
import { formatTenure, monthIndex, parseIsoDate } from "@/lib/format";

const TRACK_W = 1000;
const TRACK_H = 28;

/**
 * A role as a ringdown on the shared time scale: a swing that starts full
 * at the month the role began and dies away to the month it ended, one
 * cycle for every two months it ran, so a long role is a long, close
 * record. A role still running has not died down: it swings on to today.
 */
export function ringdownPath(
  x0: number,
  x1: number,
  months: number,
  running: boolean
): string {
  const mid = TRACK_H / 2;
  const amp = mid - 2;
  const cycles = Math.min(40, Math.max(2, months / 2));
  const decay = running ? 0.35 : 3.2;
  const n = Math.max(24, Math.round(cycles * 12));
  let d = "";
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = x0 + (x1 - x0) * u;
    const y =
      mid - amp * Math.exp(-decay * u) * Math.sin(Math.PI * 2 * cycles * u);
    d += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(2)}`;
  }
  return d;
}

/**
 * Every role, newest first, as the instrument's record: the years, the
 * role, and its ringdown on a shared time scale (above), the pen lifting
 * where the role ended, and the time it ran.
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
  const x = (month: number) =>
    (Math.min(span, Math.max(0, month - first)) / span) * TRACK_W;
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
            <svg
              aria-hidden
              focusable="false"
              viewBox={`0 0 ${TRACK_W} ${TRACK_H}`}
              preserveAspectRatio="none"
              className="rd-ring col-start-2 row-start-2 h-7 w-full self-center overflow-visible sm:col-start-auto sm:row-start-auto"
              data-running={running ? "" : undefined}
            >
              <line
                x1="0"
                x2={TRACK_W}
                y1={TRACK_H / 2}
                y2={TRACK_H / 2}
                className="rd-ring-axis"
              />
              <path
                d={ringdownPath(
                  x(start),
                  x(end),
                  Math.max(1, end - start),
                  running
                )}
                className="rd-ring-swing"
              />
              {running ? null : (
                <line
                  x1={x(end)}
                  x2={x(end)}
                  y1={TRACK_H / 2 - 5}
                  y2={TRACK_H / 2 + 5}
                  className="rd-ring-lift"
                />
              )}
            </svg>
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
