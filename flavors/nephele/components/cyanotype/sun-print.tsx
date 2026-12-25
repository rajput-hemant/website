import { HourNote } from "@/flavors/nephele/components/site/hour-note";
import {
  classification,
  plateOf,
  type Cloud,
} from "@/flavors/nephele/lib/atlas/cloud";
import { fitCloud, toU, toV } from "@/flavors/nephele/lib/atlas/frame";
import { FULL_MINUTES, noteOf } from "@/flavors/nephele/lib/cyanotype";
import { cssVars } from "@/flavors/nephele/lib/utils";

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * The sun print (Now): the plate in hand as a sheet of cyanotype paper,
 * the cloud laid on it as a negative is. Held to the sky the sheet turns
 * Prussian blue, and the cloud stays pale where it kept the light off;
 * at a full exposure it is fixed and washed, and the raw yellow-green of
 * the paper washes out to white. Hold the button to expose it (a tap or a
 * key gives a quarter), or set the minutes on the slider. Everything the
 * page says is in its text; the sheet is the object.
 */
export function SunPrint({
  cloud,
  date,
  dateLabel,
  id,
}: {
  cloud: Cloud;
  /** The day the present weather was last entered, ISO. */
  date: string;
  dateLabel: string;
  id: string;
}) {
  const fit = fitCloud(cloud, "plate");
  const mask = `${id}-mask`;
  const soft = `${id}-soft`;
  const brush = `${id}-brush`;
  return (
    <figure
      className="nf-cyan"
      data-cyan
      data-print="hide"
      style={cssVars({ "--dose": "0" })}
    >
      <div className="nf-cyan-sheet">
        <svg
          viewBox="0 0 1000 1000"
          aria-hidden
          focusable="false"
          className="nf-cyan-svg"
        >
          <defs>
            <filter id={soft} x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="7" />
            </filter>
            <filter id={brush} x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.035 0.012"
                numOctaves="3"
                seed="7"
              />
              <feDisplacementMap in="SourceGraphic" scale="34" />
            </filter>
            <mask id={mask}>
              <rect width="1000" height="1000" fill="#fff" />
              <g fill="#000" filter={`url(#${soft})`}>
                {cloud.puffs.map((p, i) => (
                  <ellipse
                    key={i}
                    cx={r1(toU(fit, p.x))}
                    cy={r1(toV(fit, p.y))}
                    rx={r1(p.rx * fit.scale * 0.94)}
                    ry={r1(p.ry * fit.scale * 0.94)}
                    transform={
                      p.a
                        ? `rotate(${r1((-p.a * 180) / Math.PI)} ${r1(toU(fit, p.x))} ${r1(toV(fit, p.y))})`
                        : undefined
                    }
                    opacity={p.fibrous ? 0.55 : 1}
                  />
                ))}
              </g>
            </mask>
          </defs>
          <rect width="1000" height="1000" className="nf-cyan-paper" />
          <g filter={`url(#${brush})`}>
            <rect
              x="70"
              y="70"
              width="860"
              height="860"
              className="nf-cyan-raw"
            />
            <rect
              x="70"
              y="70"
              width="860"
              height="860"
              mask={`url(#${mask})`}
              className="nf-cyan-blue"
            />
          </g>
        </svg>
        <p className="nf-cyan-stamp">
          <span>Fixed</span>
          <time dateTime={date}>{dateLabel}</time>
        </p>
      </div>
      <figcaption className="nf-cyan-caption">
        <span className="label">
          Sun print · Pl. {plateOf(cloud.index)}, {cloud.name}
        </span>
        <span className="caption italic">{classification(cloud)}</span>
        <div className="nf-cyan-tools">
          <button
            type="button"
            data-cyan-expose
            className="nf-cyan-expose press"
          >
            <span aria-hidden className="nf-cyan-sun" />
            Hold to the sky
          </button>
          <label className="nf-cyan-minutes">
            <span className="label">Minutes</span>
            <input
              type="range"
              min={0}
              max={FULL_MINUTES}
              step={1}
              defaultValue={0}
              data-cyan-range
              aria-valuetext={noteOf(0)}
            />
          </label>
        </div>
        <output data-cyan-note aria-live="polite" className="nf-cyan-note">
          {noteOf(0)}
        </output>
        <span className="text-sm text-soft print:hidden">
          <HourNote lead="The sky at the station’s hour:" />
        </span>
      </figcaption>
    </figure>
  );
}
