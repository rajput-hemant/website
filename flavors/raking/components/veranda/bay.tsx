import { PlateDrawing } from "@/flavors/raking/components/garden/plate-drawing";
import type { Excerpt } from "@/flavors/raking/lib/collection";
import {
  bayDrawing,
  bayPattern,
  bayRings,
} from "@/flavors/raking/lib/garden/bay";
import { figureOf, stoneItem } from "@/flavors/raking/lib/garden/model";
import { FORM_NAME, type Stone } from "@/flavors/raking/lib/garden/stones";
import { PATTERN_NAME } from "@/flavors/raking/lib/garden/view";

/** A narrow bay (a phone's two across) names this many tools. */
const NARROW = 3;

/**
 * One bay of the veranda, drawn after its project's link: the stone in its
 * raked ground (aria-hidden; the link names the project), the figure on the
 * post, and the paper screen in front, which is the toggle that slides it
 * aside. No two bays are alike: each is seen as its stone's form asks,
 * raked as its project's state asks, and ringed once for each tool. Its
 * lattice and paper are CSS; the stone behind shows through the paper as a
 * shadow before the screen is opened. Opened, the bay shows the work: a
 * slip hung in it carries the opening line of the project's own first part
 * (word for word, under that part's heading when it has one) and names
 * the tools the rings stand for, one to a ring, from its stack.
 */
export function Bay({
  stone,
  stack,
  tools,
  name,
  excerpt,
  first,
}: {
  stone: Stone;
  /** How many technologies the project names: its rings. */
  stack: number;
  /** The project's own stack, in its order: the names the rings stand for. */
  tools: readonly string[];
  name: string;
  /** The opening line of the project's first part, or null when it has no text. */
  excerpt: Excerpt | null;
  /** The first screen takes the tab stop for the row. */
  first: boolean;
}) {
  const drawing = bayDrawing(stone, stack);
  // One name to a ring; the drawing has two to six, so a long stack is
  // counted past the last ring, and a short one names only what it has.
  const rings = bayRings(stack);
  const named = tools.slice(0, rings);
  const more = tools.length - named.length;
  return (
    <div className="rl-bay-frame" data-scene-item={stoneItem(stone.index)}>
      <div aria-hidden className="rl-bay-view">
        <PlateDrawing
          drawing={drawing}
          id={`bay-${stone.index}`}
          className="rl-bay-drawing"
        />
        {excerpt || named.length ? (
          <span className="rl-bay-slip">
            {excerpt ? (
              <>
                {excerpt.heading ? (
                  <span className="rl-bay-slip-head label">
                    {excerpt.heading}
                  </span>
                ) : null}
                <span className="rl-bay-slip-line">{excerpt.text}</span>
              </>
            ) : null}
            {named.length ? (
              <span className="rl-bay-slip-tools">
                <span className="rl-bay-slip-head label">Raked round</span>
                {named.map((tool, i) => (
                  <span
                    key={tool}
                    data-past={i >= NARROW ? "" : undefined}
                    className="rl-bay-slip-tool"
                  >
                    {tool}
                  </span>
                ))}
                {more > 0 ? (
                  <span className="rl-bay-slip-more" data-wide="">
                    and {more} more
                  </span>
                ) : null}
                {tools.length > NARROW ? (
                  <span className="rl-bay-slip-more" data-narrow="">
                    and {tools.length - NARROW} more
                  </span>
                ) : null}
              </span>
            ) : null}
          </span>
        ) : null}
        <span className="rl-bay-form label">
          {FORM_NAME[stone.form]}
          <span className="rl-bay-pattern">
            {PATTERN_NAME[bayPattern(stone.status)]}
          </span>
        </span>
      </div>
      <span aria-hidden className="rl-bay-post figures">
        {figureOf(stone.index)}
      </span>
      <button
        type="button"
        data-screen={stone.index}
        aria-pressed="false"
        aria-label={`Screen before ${name || "an untitled stone"}`}
        tabIndex={first ? 0 : -1}
        className="rl-screen"
      >
        <span aria-hidden className="rl-screen-paper" />
        <span aria-hidden className="rl-screen-pull" />
      </button>
    </div>
  );
}
