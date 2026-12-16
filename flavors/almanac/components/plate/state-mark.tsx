import { stateOf } from "@/flavors/almanac/lib/almanac";
import { statusOf, type SkyStatus } from "@/flavors/almanac/lib/sky";
import { cn } from "@/flavors/almanac/lib/utils";

/**
 * The status in the almanac's words, with its chart mark: a filled star
 * rising, a ring for a fixed light, a cross for a nova, a bar for one set.
 */
export function StateMark({
  status,
  className,
}: {
  status: unknown;
  className?: string;
}) {
  const kind = statusOf(status);
  return (
    <span className={cn("inline-flex items-baseline gap-1.5", className)}>
      <svg
        viewBox="0 0 12 12"
        aria-hidden
        focusable="false"
        className="size-[0.7em] shrink-0 self-center fill-none stroke-accent text-accent"
      >
        {kind === "active" ? (
          <path
            d="M6 .8 7.4 4.6 11.2 6 7.4 7.4 6 11.2 4.6 7.4.8 6 4.6 4.6Z"
            fill="currentColor"
            stroke="none"
          />
        ) : kind === "maintained" ? (
          <circle cx="6" cy="6" r="4" strokeWidth="1.6" />
        ) : kind === "wip" ? (
          <path
            d="M6 1v10M1 6h10M2.6 2.6l6.8 6.8M9.4 2.6 2.6 9.4"
            strokeWidth="1.2"
          />
        ) : kind === "archived" ? (
          <path d="M1.5 6h9" strokeWidth="1.8" />
        ) : (
          <circle
            cx="6"
            cy="6"
            r="3.5"
            strokeWidth="1.2"
            strokeDasharray="1.6 1.6"
          />
        )}
      </svg>
      {stateOf(status).word}
    </span>
  );
}

/** Every state in use, in a fixed order, for a legend. */
export function StateLegend({
  statuses,
  className,
}: {
  statuses: readonly unknown[];
  className?: string;
}) {
  const order: SkyStatus[] = [
    "active",
    "maintained",
    "wip",
    "archived",
    "unknown",
  ];
  const used = new Set(statuses.map(statusOf));
  return (
    <ul className={className}>
      {order
        .filter((s) => used.has(s))
        .map((s) => (
          <li key={s} className="flex items-baseline gap-2">
            <StateMark status={s} className="text-ink" />
            <span className="text-faint">{stateOf(s).note}</span>
          </li>
        ))}
    </ul>
  );
}
