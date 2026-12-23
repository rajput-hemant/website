import {
  bendEnergy,
  bendGain,
  bendMoved,
} from "@/flavors/fiducial/lib/chamber/bend";
import { stepPaths } from "@/flavors/fiducial/lib/chamber/drawing";
import { plateToChamber } from "@/flavors/fiducial/lib/chamber/frame";
import {
  chamberModel,
  decodeBoard,
} from "@/flavors/fiducial/lib/chamber/model";
import { restField, ROW_FLOATS } from "@/flavors/fiducial/lib/chamber/tracks";

export type StillPointer = {
  u: number;
  v: number;
  inside: boolean;
  travel: number;
  pressed: boolean;
};

/**
 * The still's bend for one drawing: the model the drawing was made from,
 * its track paths by row, and their rest shapes to put back. `frame`
 * advances the bend by `dt` and redraws the paths when it has moved
 * enough to show; it answers whether another frame is needed.
 */
export function createStillBend(svg: SVGSVGElement, board: string | null) {
  const shape = svg.dataset.plateDrawing === "tall" ? "tall" : "wide";
  const model = chamberModel(decodeBoard(board).sources, shape);
  const { frame } = model;
  const paths = new Map<number, SVGPathElement>();
  const rest = new Map<number, string>();
  for (const path of svg.querySelectorAll<SVGPathElement>("path[data-row]")) {
    const row = Number(path.dataset.row);
    if (!Number.isInteger(row)) continue;
    paths.set(row, path);
    rest.set(row, path.getAttribute("d") ?? "");
  }
  const buffer = new Float32Array(model.tracks.length * ROW_FLOATS);
  const out: string[] = [];
  const field = restField();
  const last = { gain: 0, x: 0, y: 0 };
  const at: [number, number] = [0, 0];
  let energy = 0;

  const restore = () => {
    for (const [row, path] of paths) {
      const d = rest.get(row);
      if (d !== undefined) path.setAttribute("d", d);
    }
    last.gain = 0;
  };

  return {
    svg,
    restore,
    frame(pointer: StillPointer, dt: number): boolean {
      energy = bendEnergy(energy, pointer.inside ? pointer.travel : 0, dt);
      if (pointer.inside) {
        plateToChamber(frame, pointer.u, pointer.v, at);
        field.px = at[0];
        field.py = at[1];
      }
      field.gain = bendGain(energy, pointer.pressed);
      if (bendMoved(field.gain, field.px, field.py, last)) {
        last.gain = field.gain;
        last.x = field.px;
        last.y = field.py;
        if (field.gain === 0) restore();
        else {
          stepPaths(model, field, buffer, out);
          for (const [row, path] of paths) {
            const d = out[row];
            if (d) path.setAttribute("d", d);
          }
        }
      }
      return energy > 0;
    },
  };
}
