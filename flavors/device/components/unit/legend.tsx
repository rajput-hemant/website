import { cn } from "@/flavors/device/lib/utils";

export type LegendItem = { n: number; name: string; note: string };

/**
 * The drawing's key: each balloon's number, the part it names and what the
 * part does. This is the readable copy of the callouts on the unit.
 */
export function Legend({
  items,
  label,
  className,
}: {
  items: readonly LegendItem[];
  label: string;
  className?: string;
}) {
  return (
    <ol
      aria-label={label}
      className={cn("grid gap-x-6 border-t border-line", className)}
    >
      {items.map((item) => (
        <li
          key={item.n}
          className="grid grid-cols-[1.375rem_minmax(0,1fr)] items-baseline gap-x-3 border-b border-line py-2.5"
        >
          <span
            aria-hidden
            className="callout-mark translate-y-[0.2rem] text-ink"
          >
            {String(item.n).padStart(2, "0")}
          </span>
          <p className="min-w-0 text-sm leading-snug">
            <span className="font-medium">{item.name}</span>{" "}
            <span className="text-soft">{item.note}</span>
          </p>
        </li>
      ))}
    </ol>
  );
}
