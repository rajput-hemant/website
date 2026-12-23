import type { Cloud } from "@/flavors/nephele/lib/atlas/cloud";
import { frameWidth, labelsFor } from "@/flavors/nephele/lib/atlas/frame";

/**
 * What an atlas prints on the tissue over a plate: the lettered parts, so
 * the plate itself stays clean. The rings and their leaders sit exactly
 * over the parts of the cloud seen through the paper (the tall frame of
 * the stage beneath). What the letters stand for is the plate's caption,
 * printed once, under it.
 */
function Key({ cloud, nested }: { cloud: Cloud; nested?: boolean }) {
  const w = frameWidth("tall");
  return (
    <svg
      viewBox={`0 0 ${w} 1000`}
      focusable="false"
      {...(nested
        ? { width: "100%", height: "100%" }
        : { className: "absolute inset-0 block size-full" })}
    >
      {labelsFor(cloud, "tall").map((l) => (
        <g key={l.letter} className="nf-tissue-ink">
          <path
            d={`M${l.leader[0][0].toFixed(1)} ${l.leader[0][1].toFixed(1)}L${l.leader[1][0].toFixed(1)} ${l.leader[1][1].toFixed(1)}`}
            className="nf-tissue-line"
          />
          <circle cx={l.ax.toFixed(1)} cy={l.ay.toFixed(1)} r="3.5" />
          <circle
            cx={l.x.toFixed(1)}
            cy={l.y.toFixed(1)}
            r="22"
            className="nf-tissue-ring"
          />
          <text
            x={l.x.toFixed(1)}
            y={(l.y + 1).toFixed(1)}
            className="nf-tissue-letter"
          >
            {l.letter}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Stops on each of the curl's washes, set by the binder as it lifts. */
const STOPS = 16;

/**
 * The tissue guard: one sheet of thin paper over the plate, its corner
 * turned up at rest, the key printed on it. Lifted, it rolls over toward
 * the spine as a page turns (`lib/tissue.ts`): the part still lying on the
 * plate is the whole sheet cut back to the fold line, and the lifted part
 * is one continuous surface drawn by the binder into `[data-curl]`: the
 * roll's near face, then over the crest the paper's other face lying back
 * on itself, with the key showing through it mirrored, and the roll's soft
 * shadow on the plate. The curl is clipped to the plate across, so nothing
 * stands beside it. Over everything lies a flat hit surface that takes the
 * pointer, whatever the paper is doing. Decorative to assistive tech: the
 * plate's caption is the key, and the button is the control.
 */
export function Tissue({ cloud }: { cloud: Cloud }) {
  const id = `nf-curl-${cloud.index}`;
  const stops = (wash: string) =>
    Array.from({ length: STOPS }, (_, i) => (
      <stop key={i} offset={i / (STOPS - 1)} className={`nf-curl-${wash}`} />
    ));
  return (
    <div aria-hidden data-tissue data-flat="" className="nf-tissue">
      <div className="nf-tissue-sheet">
        <div className="nf-tissue-paper">
          <Key cloud={cloud} />
        </div>
      </div>
      <svg data-curl className="nf-curl" focusable="false">
        <defs>
          <linearGradient
            id={`${id}-front`}
            data-curl-wash="front"
            gradientUnits="userSpaceOnUse"
          >
            {stops("paper")}
          </linearGradient>
          <linearGradient
            id={`${id}-back`}
            data-curl-wash="back"
            gradientUnits="userSpaceOnUse"
          >
            {stops("paper")}
          </linearGradient>
          <linearGradient
            id={`${id}-shadow`}
            data-curl-wash="shadow"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" className="nf-curl-shadow" stopOpacity="0" />
            <stop offset="0.3" className="nf-curl-shadow" stopOpacity="0" />
            <stop offset="1" className="nf-curl-shadow" stopOpacity="0" />
          </linearGradient>
          <clipPath id={`${id}-flip`}>
            <rect data-curl-flip width="0" height="0" />
          </clipPath>
        </defs>
        <rect
          data-curl-shadow
          width="0"
          height="0"
          fill={`url(#${id}-shadow)`}
        />
        <path data-curl-front d="" fill={`url(#${id}-front)`} />
        <path data-curl-back d="" fill={`url(#${id}-back)`} />
        <g clipPath={`url(#${id}-flip)`}>
          <g data-curl-key className="nf-curl-key">
            <Key cloud={cloud} nested />
          </g>
        </g>
      </svg>
      <div data-tissue-hit className="nf-tissue-hit" />
    </div>
  );
}
