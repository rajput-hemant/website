import {
  envelope,
  oscillogram,
  starts,
} from "@/flavors/ringdown/lib/harmonograph/envelope";
import type { Figure } from "@/flavors/ringdown/lib/harmonograph/figure";
import { cn, cssVars } from "@/flavors/ringdown/lib/utils";

const W = 600;
const H = 96;

/**
 * The swing against time under the instrument: the across pendulum's
 * oscillogram inside its decay envelope, the story's sections marked on
 * it as numbered divisions (each a link to its section), and a violet
 * cursor at the pen's time. The trace is inked up to the cursor and
 * faint beyond it; at the end of the line the pen lifts.
 */
export function Envelope({
  figure,
  sections,
  parts,
  className,
}: {
  figure: Figure;
  sections: readonly { id: string; label: string }[];
  /** Each section's share of pen time, as estimated on the server. */
  parts: readonly number[];
  className?: string;
}) {
  const at = starts(parts);
  const trace = oscillogram(figure, W, H);
  return (
    <nav
      aria-label="Sections of the story"
      className={cn("rd-envelope", className)}
    >
      <div className="rd-envelope-plot relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          aria-hidden
          focusable="false"
          className="block h-24 w-full"
        >
          <path d={envelope(figure, W, H)} className="rd-env-curve" />
          <line x1="0" x2={W} y1={H / 2} y2={H / 2} className="rd-env-axis" />
          <path d={trace} className="rd-env-ghost" />
          <path d={trace} className="rd-env-trace" />
        </svg>
        <span aria-hidden className="rd-env-cursor" />
        <span aria-hidden className="rd-env-lift">
          Lift
        </span>
      </div>
      <ol className="rd-env-marks">
        {sections.map((s, i) => (
          <li
            key={s.id}
            data-mark={i}
            className="rd-env-mark"
            style={cssVars({
              "--at": (at[i] ?? 0).toFixed(4),
              "--w": (parts[i] ?? 0).toFixed(4),
            })}
          >
            <a href={`#${s.id}`} className="rd-env-link">
              <span aria-hidden className="rd-env-num">
                {i + 1}
              </span>
              <span className="sr-only">
                {i + 1}. {s.label}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * The plate drawn by the reader's scroll: the whole figure faint, as the
 * pen will go, and inked up to the pen's time (`--pen`, 0 to 1).
 */
export function PenCard({
  d,
  label,
  className,
}: {
  /** The figure's path, in plate units. */
  d: string;
  label: string;
  className?: string;
}) {
  return (
    <span className={cn("rd-sheet relative block aspect-square", className)}>
      <svg
        viewBox="-116 -116 232 232"
        aria-hidden
        focusable="false"
        className="absolute inset-[7%] block size-[86%]"
      >
        <path d={d} className="rd-pen-ghost" />
        <path d={d} pathLength={1} className="rd-pen-ink" />
      </svg>
      <span aria-hidden className="rd-plate-number">
        {label}
      </span>
    </span>
  );
}
