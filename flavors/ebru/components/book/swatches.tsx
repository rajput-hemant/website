import type { Sheet } from "@/flavors/ebru/lib/marbling/sheet";
import { cn } from "@/flavors/ebru/lib/utils";

/**
 * A sample's pots, as a marbler pins them beside the sheet: the paper,
 * then each ink in the order it was thrown. The names are read out; the
 * chips are only their colour.
 */
export function Swatches({
  sheet,
  className,
  named = false,
}: {
  sheet: Pick<Sheet, "inks" | "paper">;
  className?: string;
  /** Write each pot's name beside its chip, not only for screen readers. */
  named?: boolean;
}) {
  const names = sheet.inks.map((ink) => ink.name).join(", ");
  if (named) {
    return (
      <ul className={cn("eb-swatches-named", className)}>
        <li>
          <span
            aria-hidden
            className="eb-chip eb-chip-paper"
            style={{ backgroundColor: sheet.paper.hex }}
          />
          <span>
            {sheet.paper.name}
            <span className="text-soft"> (paper)</span>
          </span>
        </li>
        {sheet.inks.map((ink) => (
          <li key={ink.name}>
            <span
              aria-hidden
              className="eb-chip"
              style={{ backgroundColor: ink.hex }}
            />
            {ink.name}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <span className={cn("eb-swatches", className)}>
      <span
        aria-hidden
        className="eb-chip eb-chip-paper"
        style={{ backgroundColor: sheet.paper.hex }}
      />
      {sheet.inks.map((ink) => (
        <span
          key={ink.name}
          aria-hidden
          className="eb-chip"
          style={{ backgroundColor: ink.hex }}
        />
      ))}
      <span className="sr-only">
        On {sheet.paper.name.toLowerCase()}, in {names.toLowerCase()}.
      </span>
    </span>
  );
}
