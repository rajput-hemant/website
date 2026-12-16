import type { Piece } from "@/flavors/kiln/lib/catalogue";
import { cssVars } from "@/flavors/kiln/lib/utils";
import { clays, glazes } from "@/flavors/kiln/lib/vessel/glaze";

/** A tiny fired swatch of the piece's own glaze over its bare clay foot. */
export function FinishChip({ piece }: { piece: Pick<Piece, "params"> }) {
  return (
    <span
      aria-hidden
      className="chip"
      style={cssVars({
        "--chip-glaze": glazes[piece.params.glaze].base,
        "--chip-clay": clays[piece.params.clay].fired,
      })}
    />
  );
}
