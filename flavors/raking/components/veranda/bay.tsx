import { PlateDrawing } from "@/flavors/raking/components/garden/plate-drawing";
import { bayDrawing } from "@/flavors/raking/lib/garden/bay";
import { figureOf, stoneItem } from "@/flavors/raking/lib/garden/model";
import { FORM_NAME, type Stone } from "@/flavors/raking/lib/garden/stones";

/**
 * One bay of the veranda, drawn after its project's link: the stone in its
 * raked ground (aria-hidden; the link names the project), the figure on the
 * post, and the paper screen in front, which is the toggle that slides it
 * aside. Its lattice and paper are CSS; the stone behind shows through the
 * paper as a shadow before the screen is opened.
 */
export function Bay({
  stone,
  name,
  first,
}: {
  stone: Stone;
  name: string;
  /** The first screen takes the tab stop for the row. */
  first: boolean;
}) {
  const drawing = bayDrawing(stone);
  return (
    <div className="rl-bay-frame" data-scene-item={stoneItem(stone.index)}>
      <div aria-hidden className="rl-bay-view">
        <PlateDrawing
          drawing={drawing}
          id={`bay-${stone.index}`}
          className="rl-bay-drawing"
        />
        <span className="rl-bay-form label">{FORM_NAME[stone.form]}</span>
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
