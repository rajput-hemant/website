import type { Cloud } from "@/flavors/nephele/lib/atlas/cloud";
import { frameWidth, labelsFor } from "@/flavors/nephele/lib/atlas/frame";
import {
  flatStrips,
  poseVars,
  RESTING,
  tissuePoses,
} from "@/flavors/nephele/lib/tissue";
import { cssVars } from "@/flavors/nephele/lib/utils";

/**
 * What an atlas prints on the tissue over a plate: the lettered parts, so
 * the plate itself stays clean. The rings and their leaders sit exactly
 * over the parts of the cloud seen through the paper (the tall frame of
 * the stage beneath). What the letters stand for is the plate's caption,
 * printed once, under it.
 */
function Key({ cloud }: { cloud: Cloud }) {
  const w = frameWidth("tall");
  return (
    <svg
      viewBox={`0 0 ${w} 1000`}
      focusable="false"
      className="absolute inset-0 block size-full"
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

/**
 * The tissue guard. At rest it is one whole sheet laid on the plate, its
 * corner turned up, so the key reads unbroken; while it lifts, the part
 * still lying on the plate stays that whole sheet and the curl is strips of
 * thin paper, each hinged on the free edge of the one nearer the spine,
 * so the sheet curls as it lifts (`lib/tissue.ts`). The strips are flat siblings, each placed by its own
 * pose under the sheet's one perspective, and each shows its own slice of
 * the one printed key. Over them lies a flat, untransformed hit surface
 * that takes the pointer, whatever angle the paper stands at. The page's
 * binder lifts it by drag, tap or the button beside the plate, and hands
 * each strip from the whole sheet to its own pose as it leaves the plate.
 * Decorative to assistive tech: the plate's caption is the key, and the
 * button is the control.
 */
export function Tissue({ cloud }: { cloud: Cloud }) {
  const poses = tissuePoses(RESTING);
  const flat = flatStrips(poses);
  return (
    <div
      aria-hidden
      data-tissue
      data-flat={flat >= poses.length ? "" : undefined}
      className="nf-tissue"
      style={cssVars({ "--flat-n": String(flat) })}
    >
      <div className="nf-tissue-sheet">
        <div className="nf-tissue-paper">
          <Key cloud={cloud} />
        </div>
      </div>
      {poses.map((pose, k) => (
        <div
          key={k}
          className="nf-strip"
          data-strip={k}
          data-under={k < flat ? "" : undefined}
          style={cssVars({ ...poseVars(pose), "--k": String(k) })}
        >
          <div className="nf-strip-face">
            <div className="nf-strip-print">
              <Key cloud={cloud} />
            </div>
          </div>
        </div>
      ))}
      <div data-tissue-hit className="nf-tissue-hit" />
    </div>
  );
}
