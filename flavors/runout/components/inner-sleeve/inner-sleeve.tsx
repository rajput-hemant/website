import {
  DISC,
  groovesOf,
  repertoireBands,
} from "@/flavors/runout/lib/inner-sleeve";

import { InnerSleeveSlide, type SlideLine } from "./inner-sleeve-slide";

const at = (deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${Math.round(500 + Math.cos(a) * DISC.edge)} ${Math.round(500 + Math.sin(a) * DISC.edge)}`;
};

/** Two narrow wedges through the centre where the grooves catch the light. */
const SHEEN = [-40, 140]
  .map(
    (deg) =>
      `M500 500 L${at(deg - 6)} A${DISC.edge} ${DISC.edge} 0 0 1 ${at(deg + 6)} Z`
  )
  .join(" ");

/** Where the disc sits at first: a little way out, so it reads as a record in a sleeve. */
const START = 18;

/**
 * The record in the liner notes: the repertoire pressed as one disc in a
 * paper inner sleeve, a band per skill group. Drag it (or use the range,
 * or tap the sleeve) and it slides out, turning a little as paper lets it
 * go; the readout names the band at the sleeve's mouth. The disc and the
 * sleeve are drawn here on the server; the slide (`inner-sleeve-slide`)
 * only writes one custom property, `--out`, so nothing runs at rest. The
 * drawing is decorative: the repertoire is listed in full above.
 */
export function InnerSleeve({
  groups,
  name,
  catalogue,
}: {
  groups: readonly { title: string; items: readonly string[] }[];
  name: string;
  catalogue: string;
}) {
  const bands = repertoireBands(groups);
  if (bands.length === 0) return null;
  const count = bands.reduce((sum, b) => sum + b.items.length, 0);
  const lines: SlideLine[] = [
    {
      key: "in",
      text: `In its sleeve: ${bands.length} bands, ${count} in all`,
    },
    ...bands.map((band, i) => ({
      key: `band-${i}`,
      code: `Band ${i + 1} of ${bands.length}`,
      text: `${band.title}: ${band.items.join(", ")}`,
    })),
    { key: "label", text: `The label: ${name}, ${catalogue}` },
    {
      key: "out",
      text: `Out of its sleeve: ${bands.length} bands, ${count} in all`,
    },
  ];
  return (
    <section
      aria-labelledby="inner-heading"
      className="inner-sleeve"
      data-print="hide"
    >
      <div className="inner-sleeve-text">
        <p className="mono">
          <span className="text-ink">{catalogue}</span> · Inner sleeve
        </p>
        <h2 id="inner-heading" className="text-h2">
          The record inside
        </h2>
        <p className="max-w-[38ch] text-soft">
          The repertoire, pressed: one band a group, as wide as the group is
          long. Slide it out of its paper and each band passes the mouth of the
          sleeve.
        </p>
      </div>
      <InnerSleeveSlide
        start={START}
        bands={bands.map((b) => ({ outer: b.outer, inner: b.inner }))}
        lines={lines}
        print={`${catalogue} · Repertoire · ${count} in ${bands.length} bands`}
      >
        <svg
          aria-hidden
          viewBox="0 0 1000 1000"
          className="inner-disc"
          focusable="false"
        >
          <circle cx="500" cy="500" r={DISC.edge} className="inner-vinyl" />
          {bands.map((band) =>
            groovesOf(band).map((r) => (
              <circle
                key={`${band.title}-${r}`}
                cx="500"
                cy="500"
                r={r}
                className="inner-groove"
              />
            ))
          )}
          <path d={SHEEN} className="inner-sheen" />
          <circle cx="500" cy="500" r={DISC.label} className="inner-label" />
          <text x="500" y="440" className="inner-label-mono">
            {catalogue}
          </text>
          <text x="500" y="560" className="inner-label-name">
            {name}
          </text>
          <text x="500" y="600" className="inner-label-mono">
            Repertoire
          </text>
          <circle cx="500" cy="500" r="9" className="inner-spindle" />
        </svg>
      </InnerSleeveSlide>
    </section>
  );
}
