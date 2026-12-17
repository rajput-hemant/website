import { trace, type Figure } from "@/flavors/ringdown/lib/harmonograph/figure";
import { figurePath } from "@/flavors/ringdown/lib/harmonograph/path";

/** The id a figure's path answers to on this page. */
export const figureId = (index: number) => `rd-fig-${index}`;

/**
 * Every figure on the page, drawn once from the model as a path in plate
 * units (the reach is 100) and used by reference wherever it is shown: the
 * plates, and the card in the engraving of the instrument.
 */
export function FigureDefs({ figures }: { figures: readonly Figure[] }) {
  return (
    <svg
      aria-hidden
      focusable="false"
      width="0"
      height="0"
      className="absolute size-0 overflow-hidden"
    >
      <defs>
        {figures.map((f) => (
          <path key={f.index} id={figureId(f.index)} d={figurePath(trace(f))} />
        ))}
      </defs>
    </svg>
  );
}

/** One figure, alone on its sheet: the plates and the key draw it so. */
export function FigureDrawing({
  index,
  className,
}: {
  index: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="-116 -116 232 232"
      aria-hidden
      focusable="false"
      className={className}
    >
      <use href={`#${figureId(index)}`} className="rd-ink" />
    </svg>
  );
}
