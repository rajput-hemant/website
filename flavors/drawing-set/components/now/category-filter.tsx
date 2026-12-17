import { cn } from "@/flavors/drawing-set/lib/utils";

import { updateCategoryLabels } from "@/lib/data/labels";
import type { UpdateCategory } from "@/lib/data/types";

export function CategoryFilter({
  categories,
  active,
  onChange,
}: {
  categories: UpdateCategory[];
  active: UpdateCategory | null;
  onChange: (category: UpdateCategory | null) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Filter the log by category"
      className="flex flex-wrap gap-2"
    >
      <button
        type="button"
        onClick={() => onChange(null)}
        aria-pressed={active === null}
        className={cn(
          "inline-flex h-11 items-center border px-3 font-mono text-mono-xs tracking-[0.14em] uppercase transition-colors duration-(--duration-ui) sm:h-8 sm:px-2",
          active === null
            ? "border-accent text-accent"
            : "border-line text-ink-soft fine:hover:text-ink"
        )}
      >
        All
      </button>
      {categories.map((category) => (
        <button
          key={category}
          type="button"
          onClick={() => onChange(active === category ? null : category)}
          aria-pressed={active === category}
          className={cn(
            "inline-flex h-11 items-center border px-3 font-mono text-mono-xs tracking-[0.14em] uppercase transition-colors duration-(--duration-ui) sm:h-8 sm:px-2",
            active === category
              ? "border-accent text-accent"
              : "border-line text-ink-soft fine:hover:text-ink"
          )}
        >
          {updateCategoryLabels[category]}
        </button>
      ))}
    </div>
  );
}
