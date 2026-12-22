import { trace, type Figure } from "@/flavors/ringdown/lib/harmonograph/figure";
import { figurePath } from "@/flavors/ringdown/lib/harmonograph/path";

/** The id a figure's path answers to on this page. */
export const figureId = (index: number) => `rd-fig-${index}`;

/** The figure the projects index's dials set: rewritten as they turn. */
export const DIAL_FIGURE_ID = "rd-fig-dial";

/**
 * Every figure on the page, drawn once from the model as a path in plate
 * units (the reach is 100) and used by reference wherever it is shown: the
 * plates, and the card in the engraving of the instrument.
 */
export function FigureDefs({
  figures,
  dial = -1,
}: {
  figures: readonly Figure[];
  /** Also define the dials' figure, starting as this plate's. */
  dial?: number;
}) {
  const start = dial >= 0 ? figures[dial] : undefined;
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
        {start ? (
          <path id={DIAL_FIGURE_ID} d={figurePath(trace(start))} />
        ) : null}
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
