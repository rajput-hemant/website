import {
  PAINT_OF,
  STATUS_NAME,
  type KnownStatus,
  type MobileElement,
} from "@/flavors/equipoise/lib/mobile/elements";
import { cn } from "@/flavors/equipoise/lib/utils";

const ORDER: readonly (KnownStatus | "unknown")[] = [
  "active",
  "maintained",
  "wip",
  "archived",
  "unknown",
];

/** The colours in use, and the status each one stands for. */
export function PaintLegend({
  elements,
  className,
}: {
  elements: readonly MobileElement[];
  className?: string;
}) {
  const used = ORDER.filter((s) => elements.some((el) => el.status === s));
  if (used.length === 0) return null;
  return (
    <ul className={cn("flex flex-wrap gap-x-6 gap-y-2", className)}>
      {used.map((status) => (
        <li key={status} className="flex items-center gap-2 text-sm">
          <svg aria-hidden viewBox="0 0 12 12" className="size-3">
            <circle
              cx="6"
              cy="6"
              r="5.5"
              className={`paint-${PAINT_OF[status]}`}
            />
          </svg>
          {STATUS_NAME[status]}
        </li>
      ))}
    </ul>
  );
}
