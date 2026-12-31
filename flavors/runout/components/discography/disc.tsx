import { ArtShapes } from "@/flavors/runout/components/art/art-shapes";
import { ACCENT, recordArt, type Shape } from "@/flavors/runout/lib/art";
import { bandsFor, hash, type Track } from "@/flavors/runout/lib/release";
import { cn } from "@/flavors/runout/lib/utils";

const round = (v: number, places: number) => Number(v.toFixed(places));

/**
 * A drawn record's numbers to a tenth of a unit (of 1000) and its opacities to
 * a thousandth: unrounded, they are a third of the page's markup.
 */
const trimmed = (shape: Shape): Shape =>
  shape.kind === "circle"
    ? {
        ...shape,
        r: round(shape.r, 1),
        ...(shape.width === undefined ? {} : { width: round(shape.width, 1) }),
        ...(shape.opacity === undefined
          ? {}
          : { opacity: round(shape.opacity, 3) }),
      }
    : shape;

/**
 * A role as a small record: one band per calendar year, cut by the same
 * generator as the releases, with a plain label. A current role's label
 * carries the accent.
 */
export function Disc({
  id,
  from,
  to,
  current,
  names,
  className,
}: {
  id: string;
  from: number;
  to: number;
  current: boolean;
  /** The B-side: one band per name (a highlight) instead of one per year. */
  names?: readonly string[];
  className?: string;
}) {
  const years = Math.max(1, Math.min(12, to - from + 1));
  const tracks: Track[] = names
    ? names.map((name, i) => ({ code: `B${i + 1}`, side: "B", name }))
    : Array.from({ length: years }, (_, i) => ({
        code: `A${i + 1}`,
        side: "A",
        name: String(from + i),
      }));
  return (
    <svg
      viewBox="0 0 1000 1000"
      aria-hidden
      focusable="false"
      className={cn("block", className)}
    >
      <ArtShapes
        shapes={recordArt(bandsFor(tracks, hash(names ? `${id}|B` : id))).map(
          trimmed
        )}
      />
      <circle cx="500" cy="500" r="170" fill={current ? ACCENT : "#e8e6df"} />
      <circle cx="500" cy="500" r="14" fill="#0b0b0b" />
    </svg>
  );
}
