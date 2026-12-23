import { pad2 } from "@/flavors/nephele/lib/collection";
import { oktaPath, oktasOf } from "@/flavors/nephele/lib/station";
import { cssVars } from "@/flavors/nephele/lib/utils";
import { sectorOf } from "@/flavors/nephele/lib/wheel";

export type WheelGroup = {
  title: string;
  entries: readonly { name: string; plates: number }[];
};

/** The disc's radius and the cover's, in the wheel's units. */
const R = 190;
const COVER = 150;
/** Half the window's opening, degrees. */
const HALF = 33;

const polar = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
};

/** The cover: a disc with the window cut from it, so the sector under it shows. */
const coverPath = (() => {
  const inner = 62;
  const outer = COVER - 6;
  const disc = `M${-COVER} 0a${COVER} ${COVER} 0 1 0 ${2 * COVER} 0a${COVER} ${COVER} 0 1 0 ${-2 * COVER} 0Z`;
  const window = `M${polar(-HALF, inner)}L${polar(-HALF, outer)}A${outer} ${outer} 0 0 1 ${polar(HALF, outer)}L${polar(HALF, inner)}A${inner} ${inner} 0 0 0 ${polar(-HALF, inner)}Z`;
  return `${disc}${window}`;
})();

const plates = (n: number) =>
  n === 0 ? "on no plate" : n === 1 ? "on one plate" : `on ${n} plates`;

/**
 * The register wheel (About): a volvelle of the observer's register. Each
 * group of skills is printed in its own sector of the disc, with its cover
 * in oktas; a fixed paper cover shows one sector through its window. Turn
 * the disc by hand (drag it round, or tap it to bring up the next), or
 * with the native slider from the keyboard; the reading beside it lists
 * the group's entries and the plates each was seen on, and the register's
 * row is marked. All of it is in the HTML; the binder only turns it.
 */
export function RegisterWheel({ groups }: { groups: readonly WheelGroup[] }) {
  const n = groups.length;
  const step = sectorOf(n);
  const first = groups[0];
  if (!first) return null;
  const valueText = (g: WheelGroup) =>
    `${g.title}, ${g.entries.length === 1 ? "one entry" : `${g.entries.length} entries`}`;
  return (
    <div
      className="nf-wheel"
      data-wheel
      data-print="hide"
      data-count={n}
      style={cssVars({ "--turn": "0deg" })}
    >
      <div className="nf-wheel-dial" data-wheel-dial>
        <svg
          viewBox="-200 -200 400 400"
          aria-hidden
          focusable="false"
          className="nf-wheel-svg"
        >
          <g className="nf-wheel-disc">
            <circle r={R} className="nf-wheel-paper" />
            <circle r={R - 4} className="nf-wheel-rule" />
            <circle r={COVER + 8} className="nf-wheel-rule" />
            {Array.from({ length: 120 }, (_, i) => (
              <path
                key={i}
                d={`M${polar(i * 3, R - 4)}L${polar(i * 3, R - (i % 5 === 0 ? 14 : 9))}`}
                className="nf-wheel-tick"
              />
            ))}
            {groups.map((g, i) => (
              <g key={g.title} transform={`rotate(${(i * step).toFixed(1)})`}>
                <path
                  d={`M${polar(step / 2, 40)}L${polar(step / 2, R - 4)}`}
                  className="nf-wheel-rule"
                />
                <text y={-(COVER + 22)} className="nf-wheel-no">
                  {pad2(i + 1)}
                </text>
                <text y={-118} className="nf-wheel-title">
                  {g.title}
                </text>
                <g transform="translate(-16 -82)">
                  <circle r="10" className="nf-okta-ring" />
                  <path
                    d={oktaPath(oktasOf(g.entries.length))}
                    className="nf-okta-fill"
                  />
                </g>
                <text x={4} y={-82} className="nf-wheel-count">
                  {g.entries.length}
                </text>
              </g>
            ))}
          </g>
          <g className="nf-wheel-cover">
            <path d={coverPath} fillRule="evenodd" className="nf-wheel-card" />
            <path
              d={`M${polar(-HALF, COVER - 6)}A${COVER - 6} ${COVER - 6} 0 0 1 ${polar(HALF, COVER - 6)}`}
              className="nf-wheel-rule"
            />
            <path d="M0 -196l-7 -0.5l7 12l7 -12z" className="nf-wheel-index" />
            <text y={70} className="nf-wheel-legend">
              The register
            </text>
            <text y={92} className="nf-wheel-sub">
              Turn to a group
            </text>
            <circle r="9" className="nf-wheel-rivet" />
            <circle r="3" className="nf-wheel-rivet-hole" />
          </g>
        </svg>
        <input
          type="range"
          min={0}
          max={Math.max(0, n - 1)}
          step={1}
          defaultValue={0}
          data-wheel-range
          aria-label="Turn the register wheel to a group"
          aria-valuetext={valueText(first)}
          className="nf-wheel-range"
        />
      </div>
      <div className="nf-wheel-reading" aria-live="polite">
        {groups.map((g, i) => (
          <div key={g.title} data-wheel-reading={i} hidden={i !== 0}>
            <p className="label">
              Group {pad2(i + 1)} of {pad2(n)} · {oktasOf(g.entries.length)}{" "}
              oktas
            </p>
            <h3 className="mt-2 text-h3">{g.title}</h3>
            <ul className="nf-wheel-entries">
              {g.entries.map((e) => (
                <li key={e.name}>
                  <span>{e.name}</span>
                  <span className="label">{plates(e.plates)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
