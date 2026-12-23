import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/ringdown/components/site/page";
import {
  H,
  PlotGrid,
  W,
  X,
  Y,
} from "@/flavors/ringdown/components/space/plot-frame";
import { pages } from "@/flavors/ringdown/content";
import { roman } from "@/flavors/ringdown/lib/harmonograph/figure";

export const metadata: Metadata = {
  title: "Not found",
  robots: { index: false },
};

/** Where the dials stand for an address with no plate: far from every point. */
const AT = { u: 0.1, v: 0.86 };

/**
 * A 404 as the index's empty state: the plot of parameter space with the
 * dials set where no plate stands, and the card beside it blank, stamped
 * in violet. Static, so it needs no scene and prints.
 */
export default function NotFound() {
  return (
    <Page>
      <div className="rd-blank-page">
        <header className="rd-blank-head">
          <p className="label">Not found · 404</p>
          <h1 className="rd-index-title">No figure at this setting</h1>
          <p className="rd-index-lede">
            The dials were turned to this address and the pen came down on a
            blank card: nothing was ever drawn here. Every part of the catalogue
            is below.
          </p>
        </header>
        <div className="rd-blank-figures" aria-hidden>
          <div className="rd-plot relative">
            <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full">
              <PlotGrid />
              <line
                x1={X(AT.u)}
                x2={X(AT.u)}
                y1={26}
                y2={H - 74}
                className="rd-plot-cross"
              />
              <line
                x1={92}
                x2={W - 28}
                y1={Y(AT.v)}
                y2={Y(AT.v)}
                className="rd-plot-cross"
              />
              <circle
                cx={X(AT.u)}
                cy={Y(AT.v)}
                r={14}
                className="rd-plot-reticle"
              />
              <text x={X(AT.u) + 24} y={Y(AT.v) - 18} className="rd-plot-axis">
                404
              </text>
            </svg>
          </div>
          <div className="rd-blank-card rd-sheet relative aspect-square">
            <span className="rd-plate-number">Pl. 0</span>
            <p className="rd-blank">
              <span>Blank</span>
              <span>404</span>
            </p>
          </div>
        </div>
        <nav aria-label="Every part of the catalogue" className="rd-blank-nav">
          <ol>
            {pages.map((entry, i) => (
              <li key={entry.href}>
                <Link href={entry.href} className="rd-blank-link">
                  <span aria-hidden className="rd-ruler-numeral">
                    {roman(i + 1)}
                  </span>
                  <span>{entry.label}</span>
                  <span aria-hidden className="rd-blank-part">
                    {entry.part}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </Page>
  );
}
