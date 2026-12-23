import {
  abbreviation,
  classification,
  km,
  plateOf,
  type Cloud,
} from "@/flavors/nephele/lib/atlas/cloud";
import {
  frameWidth,
  labelsFor,
  partsOf,
} from "@/flavors/nephele/lib/atlas/frame";
import { poseVars, RESTING, tissuePoses } from "@/flavors/nephele/lib/tissue";
import { cssVars } from "@/flavors/nephele/lib/utils";

/**
 * What an atlas prints on the tissue over a plate: the key, so the plate
 * itself stays clean. The lettered rings and their leaders sit exactly
 * over the parts of the cloud seen through the paper (the tall frame of
 * the stage beneath), and the legend runs along the foot.
 */
function Key({ cloud }: { cloud: Cloud }) {
  const w = frameWidth("tall");
  const values = [km(cloud.top), km(cloud.base), null];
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
      <g className="nf-tissue-legend">
        <text x="48" y="890" className="nf-tissue-title">
          Pl. {plateOf(cloud.index)}. {classification(cloud)} (
          {abbreviation(cloud)})
        </text>
        {partsOf(cloud).map((part, i) => (
          <text key={part.letter} x={48 + i * 240} y="934">
            <tspan className="nf-tissue-italic">{part.letter}</tspan>{" "}
            {part.name}
            {values[i] ? `, ${values[i]}` : ""}
          </text>
        ))}
      </g>
    </svg>
  );
}

/**
 * The tissue guard: strips of thin paper, each hinged on the free edge of
 * the one nearer the spine, so the sheet curls as it lifts
 * (`lib/tissue.ts`). The strips are flat siblings, each placed by its own
 * pose under the sheet's one perspective, and each shows its own slice of
 * the one printed key. Over them lies a flat, untransformed hit surface
 * that takes the pointer, whatever angle the paper stands at. Drawn at
 * rest with its corner turned up; the page's binder lifts it by drag, tap
 * or the button beside the plate. Decorative to assistive tech: the same
 * key is the plate's caption, and the button is the control.
 */
export function Tissue({ cloud }: { cloud: Cloud }) {
  const poses = tissuePoses(RESTING);
  return (
    <div aria-hidden data-tissue className="nf-tissue">
      {poses.map((pose, k) => (
        <div
          key={k}
          className="nf-strip"
          data-strip={k}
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
