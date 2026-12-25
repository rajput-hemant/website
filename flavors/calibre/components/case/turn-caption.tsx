import { cn } from "@/flavors/calibre/lib/utils";

/** "The movement, 9 jewels": the caption's lead under a case. */
export const jewelCount = (n: number) =>
  `The movement, ${n} ${n === 1 ? "jewel" : "jewels"}`;

/**
 * How to turn the movement, set under the case rather than in its window,
 * so the window carries only the movement and its tags. A mouse drags it;
 * a finger swipes sideways (an up or down swipe still scrolls the page).
 * Decorative: the keyboard twin's buttons carry the same actions.
 */
export function TurnCaption({
  lead,
  loupe = false,
  className,
}: {
  /** What comes before the instruction, e.g. "The movement, 9 jewels". */
  lead?: string;
  /** The case carries a loupe: say how to hold it on touch. */
  loupe?: boolean;
  className?: string;
}) {
  return (
    <figcaption
      data-print="hide"
      className={cn("text-center spec text-balance", className)}
    >
      {lead}
      <span aria-hidden>
        {lead ? " · " : null}
        <span className="hidden fine:inline">drag to turn it</span>
        <span className="fine:hidden">
          swipe sideways to turn it{loupe ? ", hold to look closer" : ""}
        </span>
      </span>
    </figcaption>
  );
}
