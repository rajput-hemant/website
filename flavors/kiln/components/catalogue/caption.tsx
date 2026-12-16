import { catalogueNo, thrown, type Piece } from "@/flavors/kiln/lib/catalogue";
import { cn } from "@/flavors/kiln/lib/utils";

import { FinishChip } from "./finish-chip";

const litres = (ml: number) =>
  ml >= 1000 ? `${(ml / 1000).toFixed(1)} l` : `${ml} ml`;

/**
 * A catalogue caption, as a museum or a studio sale prints one: number and
 * state, the title, what the pot is and what it is made of, its
 * dimensions in millimetres and its firing. `heading` sets the title's
 * level (a caption under a stage is not always a heading); `named={false}`
 * leaves the title out where the page's own heading already says it.
 */
export function Caption({
  piece,
  heading = "p",
  named = true,
  className,
}: {
  piece: Piece;
  heading?: "p" | "h2" | "h3";
  named?: boolean;
  className?: string;
}) {
  const Title = heading;
  return (
    <div className={cn("grid gap-2", className)}>
      <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="label text-ink">{catalogueNo(piece.n)}</span>
        <span className="inline-flex items-center gap-2 label">
          <FinishChip piece={piece} />
          {piece.state}
        </span>
      </p>
      {named ? (
        <Title className="font-display text-h3 font-medium [overflow-wrap:anywhere]">
          {piece.name}
        </Title>
      ) : null}
      <p className="text-soft">
        {piece.form}. {piece.clay}, {piece.glaze.toLowerCase()} glaze,{" "}
        {piece.glazeNote}.
      </p>
      <p className="label figures">
        H {piece.height} mm <span aria-hidden>·</span> Ø {piece.diameter} mm{" "}
        <span aria-hidden>·</span> holds {litres(piece.capacity)}
      </p>
      <p className="label">
        {piece.cone}, {piece.atmosphere.toLowerCase()}{" "}
        <span aria-hidden>·</span> {thrown(piece)}
      </p>
    </div>
  );
}
