import { moonPath, moonPhase, phaseName } from "@/flavors/almanac/lib/moon";
import { cn } from "@/flavors/almanac/lib/utils";

/** The moon's phase on a date, drawn as an almanac's day glyph. */
export function MoonGlyph({
  date,
  className,
  label = false,
}: {
  date: Date;
  className?: string;
  /** Give it a name for assistive tech; decorative otherwise. */
  label?: boolean;
}) {
  const phase = moonPhase(date);
  const r = 10;
  return (
    <svg
      viewBox={`-1 -1 ${2 * r + 2} ${2 * r + 2}`}
      focusable="false"
      className={cn("moon inline-block", className)}
      {...(label
        ? { role: "img", "aria-label": phaseName(phase) }
        : { "aria-hidden": true })}
    >
      <circle cx={r} cy={r} r={r} className="moon-dark" />
      <path d={moonPath(phase, r)} className="moon-lit" />
      <circle cx={r} cy={r} r={r} className="moon-rim" />
    </svg>
  );
}
