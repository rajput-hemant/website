import { ArtShapes } from "@/flavors/runout/components/art/art-shapes";
import { ACCENT, recordArt } from "@/flavors/runout/lib/art";
import { bandsFor, hash, type Track } from "@/flavors/runout/lib/release";
import { cn } from "@/flavors/runout/lib/utils";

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
        shapes={recordArt(bandsFor(tracks, hash(names ? `${id}|B` : id)))}
      />
      <circle cx="500" cy="500" r="170" fill={current ? ACCENT : "#e8e6df"} />
      <circle cx="500" cy="500" r="14" fill="#0b0b0b" />
    </svg>
  );
}
