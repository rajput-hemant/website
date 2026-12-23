import { figureItem } from "@/flavors/ringdown/lib/harmonograph/board";
import { engrave } from "@/flavors/ringdown/lib/harmonograph/engraving";
import type { Shape } from "@/flavors/ringdown/lib/harmonograph/instrument";
import { cn } from "@/flavors/ringdown/lib/utils";

import { DIAL_FIGURE_ID, figureId } from "./figure-defs";

/**
 * The instrument at rest as a catalogue engraving, projected from the same
 * solids and camera as the live scene: hatched wood, shaded brass, the card
 * with the figure on it, the pen's arms. It is the poster under the live
 * canvas, the instrument with motion off or without WebGL, and the print.
 * Every figure on the page is laid on the card; only the one the page
 * points at (or is about) shows.
 */
export function Engraving({
  shape,
  id,
  count,
  focus,
  dial = false,
  reveal,
  intro,
  push = false,
  className,
}: {
  shape: Shape;
  /** Room on the card for a push drawn on the poster (PosterPush). */
  push?: boolean;
  /**
   * The page's own figure as a path, inked on the page's pen clock while
   * the drawing runs (PosterPen); the finished figure shows after.
   */
  intro?: string | undefined;
  /** The page's figure as a path, inked up to the reader's `--pen`. */
  reveal?: string | undefined;
  /** Lay the dials' figure on the card too (the projects index). */
  dial?: boolean;
  /** Unique per page: the pattern and gradient ids. */
  id: string;
  /** How many figures the page has. */
  count: number;
  focus: number;
  className?: string | undefined;
}) {
  const e = engrave(shape);
  const hatch = `${id}-hatch`;
  const turned = `${id}-turned`;
  return (
    <svg
      viewBox={`0 0 ${e.width} ${e.height}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      focusable="false"
      data-shape={shape}
      className={cn("rd-engraving block size-full", className)}
    >
      <defs>
        <pattern
          id={hatch}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-38)"
        >
          <path d="M0 0.5H5" className="rd-hatch" />
        </pattern>
        <linearGradient id={turned} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" className="rd-turn-edge" />
          <stop offset="0.34" className="rd-turn-lit" />
          <stop offset="1" className="rd-turn-shade" />
        </linearGradient>
      </defs>
      {e.solids.map((s, i) => (
        <g key={i} data-material={s.material}>
          <path d={s.d} className="rd-solid" />
          {s.material === "wood" || s.material === "endgrain" ? (
            <path d={s.d} fill={`url(#${hatch})`} className="rd-grain" />
          ) : s.kind === "turned" ? (
            <path d={s.d} fill={`url(#${turned})`} className="rd-sheen" />
          ) : null}
          <path d={s.d} className="rd-outline" />
          {s.detail ? <path d={s.detail} className="rd-detail" /> : null}
        </g>
      ))}
      <path d={e.cardOutline} className="rd-detail" />
      {Array.from({ length: count }, (_, i) => (
        <g
          key={i}
          data-scene-item={figureItem(i)}
          data-focus={i === focus ? "" : undefined}
          className="rd-mark rd-card-figure"
        >
          <g transform={e.card}>
            {reveal && i === focus ? (
              <>
                <path d={reveal} className="rd-pen-ghost" />
                <path d={reveal} pathLength={1} className="rd-pen-ink" />
              </>
            ) : (
              <use href={`#${figureId(i)}`} className="rd-ink" />
            )}
          </g>
        </g>
      ))}
      {dial ? (
        <g className="rd-card-dial">
          <g transform={e.card}>
            <use href={`#${DIAL_FIGURE_ID}`} className="rd-ink" />
          </g>
        </g>
      ) : null}
      {intro ? (
        <g className="rd-card-intro">
          <g transform={e.card}>
            <path d={intro} pathLength={1} className="rd-intro-ink" />
          </g>
        </g>
      ) : null}
      {push ? (
        <g className="rd-card-push">
          <g transform={e.card}>
            <path pathLength={1} className="rd-push-ink" />
          </g>
        </g>
      ) : null}
      <path d={e.arms} className="rd-arm" />
      <path d={e.pen} className="rd-pen" />
    </svg>
  );
}

/** The lettered parts' leaders, in the engraving's own units. */
export function Leaders({
  shape,
  className,
}: {
  shape: Shape;
  className?: string | undefined;
}) {
  const e = engrave(shape);
  return (
    <svg
      viewBox={`0 0 ${e.width} ${e.height}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      focusable="false"
      className={cn("absolute inset-0 block size-full", className)}
    >
      {e.labels.map((l) => (
        <path
          key={l.letter}
          d={`M${l.leader[0][0].toFixed(1)} ${l.leader[0][1].toFixed(1)}L${l.leader[1][0].toFixed(1)} ${l.leader[1][1].toFixed(1)}`}
          className="rd-leader"
        />
      ))}
    </svg>
  );
}
