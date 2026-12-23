import { PlateDrawing } from "@/flavors/raking/components/garden/plate-drawing";
import { bayDrawing, bayPattern } from "@/flavors/raking/lib/garden/bay";
import { figureOf, stoneItem } from "@/flavors/raking/lib/garden/model";
import { FORM_NAME, type Stone } from "@/flavors/raking/lib/garden/stones";
import { PATTERN_NAME } from "@/flavors/raking/lib/garden/view";

/**
 * One bay of the veranda, drawn after its project's link: the stone in its
 * raked ground (aria-hidden; the link names the project), the figure on the
 * post, and the paper screen in front, which is the toggle that slides it
 * aside. No two bays are alike: each is seen as its stone's form asks,
 * raked as its project's state asks, and ringed once for each tool. Its lattice and paper are CSS; the stone behind shows through the
 * paper as a shadow before the screen is opened.
 */
export function Bay({
  stone,
  stack,
  name,
  first,
}: {
  stone: Stone;
  /** How many technologies the project names: its rings. */
  stack: number;
  name: string;
  /** The first screen takes the tab stop for the row. */
  first: boolean;
}) {
  const drawing = bayDrawing(stone, stack);
  return (
    <div className="rl-bay-frame" data-scene-item={stoneItem(stone.index)}>
      <div aria-hidden className="rl-bay-view">
        <PlateDrawing
          drawing={drawing}
          id={`bay-${stone.index}`}
          className="rl-bay-drawing"
        />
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
