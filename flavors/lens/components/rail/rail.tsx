import Image from "next/image";
import { RichText } from "@/flavors/lens/components/ui/rich-text";
import {
  BENCH_RAYS,
  BENCH_VIEW,
  benchReadout,
  focalLength,
  placeOf,
  rayPath,
  traceBench,
} from "@/flavors/lens/lib/bench";
import { pad2 } from "@/flavors/lens/lib/optics";
import { inBeamAtFirst, type RailElement } from "@/flavors/lens/lib/rail";
import { cssVars } from "@/flavors/lens/lib/utils";

import type { Figure } from "@/lib/data/types";

/** Each element's profile on the rail: how strongly its faces curve. */
const BULGE = [0.9, 0.55, 0.75, 0.4, 0.65, 0.85];
const bulgeOf = (i: number) => BULGE[i % BULGE.length] ?? 0.6;

/**
 * The optical bench: the project's parts as lens elements on carriers along
 * a dovetail bar, a collimated lamp on the left and the image plane on the
 * right. Put an element in the beam (tick it, click it, or drag it up) and
 * its part comes into focus on the image plane below; with two or more in
 * the beam they are read side by side, to compare. Slide an element along
 * the bar (drag it sideways, or the arrow keys) and the beam, traced
 * through every element in it, comes to focus nearer or further: the
 * readout says where.
 *
 * Each element is a real checkbox, so the rail works with the keyboard,
 * with a screen reader and without JavaScript; the image plane follows the
 * checkboxes in CSS alone (`:has`), and the beam is traced on the server
 * for the first view. In print every part is set in full.
 */
export function Rail({
  elements,
  stack,
  figures,
}: {
  elements: readonly RailElement[];
  stack: readonly string[];
  figures: readonly Figure[];
}) {
  const first = inBeamAtFirst(elements.length);
  const lenses = elements.slice(0, first).map((_, i) => ({
    x: placeOf(i, elements.length, 0),
    f: focalLength(bulgeOf(i)),
  }));
  const trace = traceBench(lenses);
  const { width, height } = BENCH_VIEW;
  return (
    <section aria-labelledby="rail-heading" className="rail" data-rail>
      <div className="rail-bench">
        <fieldset className="rail-track">
          <legend id="rail-heading" className="rail-legend text-sm text-soft">
            <span className="text-ink">The bench</span> · put an element in the
            beam to read its part; two or more to compare; slide one along to
            move the focus
          </legend>
          <div
            className="rail-stage"
            style={cssVars({ "--n": String(Math.max(1, elements.length)) })}
          >
            <span aria-hidden className="rail-lamp">
              <span className="rail-lamp-lens" />
            </span>
            <span aria-hidden className="rail-bar" />
            <div aria-hidden className="rail-optics">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                preserveAspectRatio="none"
                className="rail-rays"
              >
                <defs>
                  <linearGradient
                    id="rail-glass-face"
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="1"
                  >
                    <stop offset="0" className="rail-stop-light" />
                    <stop offset="0.45" className="rail-stop-clear" />
                    <stop offset="1" className="rail-stop-deep" />
                  </linearGradient>
                </defs>
                <path d={`M0 ${height / 2}H${width}`} className="rail-axis" />
                {trace.rays.map((points, i) => (
                  <path
                    key={BENCH_RAYS[i]}
                    d={rayPath(points)}
                    data-rail-ray
                    className="rail-ray"
                  />
                ))}
              </svg>
              <span
                data-rail-focus
                className="rail-focus"
                hidden={trace.focus === null}
                style={cssVars({
                  "--fx": String(trace.focus?.[0] ?? 1),
                })}
              />
            </div>
            <ol className="rail-elements">
              {elements.map((element, i) => (
                <li
                  key={element.id}
                  className="rail-element"
                  data-focal={focalLength(bulgeOf(i)).toFixed(4)}
                  style={cssVars({
                    "--i": String(i),
                    "--shift": "0",
                    "--bulge": String(bulgeOf(i)),
                  })}
                >
                  <label className="rail-carrier" data-rail-carrier>
                    <input
                      type="checkbox"
                      className="rail-input"
                      defaultChecked={i < first}
                      aria-controls={element.id}
                      aria-describedby="rail-readout"
                    />
                    <span aria-hidden className="rail-glass">
                      <ElementGlass bulge={bulgeOf(i)} />
                    </span>
                    <span aria-hidden className="rail-post" />
                    <span className="rail-name">
                      <span className="micro">Element {pad2(element.n)}</span>
                      <span className="rail-label">{element.label}</span>
                      <span className="sr-only">, in the beam</span>
                    </span>
                  </label>
                </li>
              ))}
            </ol>
            <span aria-hidden className="rail-plane">
              <span
                data-rail-spot
                className="rail-spot"
                style={cssVars({ "--spot": trace.spot.toFixed(3) })}
              />
              <span className="micro">Image plane</span>
            </span>
          </div>
          <p
            id="rail-readout"
            data-rail-readout
            aria-live="polite"
            className="rail-readout text-sm"
          >
            {benchReadout(trace, lenses.length)}
          </p>
        </fieldset>
      </div>

      <div className="rail-image">
        <p className="rail-empty text-sm text-soft">
          Nothing in the beam. Put an element in to read its part.
        </p>
        {elements.map((element) => (
          <article
            key={element.id}
            id={element.id}
            aria-labelledby={`${element.id}-title`}
            className="rail-panel"
          >
            <h2 id={`${element.id}-title`} className="rail-panel-title">
              <span className="micro">Element {pad2(element.n)}</span>
              {element.kind === "section" && !element.section?.heading ? (
                <span className="sr-only">{element.label}</span>
              ) : (
                <span className="block">{element.label}</span>
              )}
            </h2>
            {element.kind === "section" && element.section ? (
              <RichText
                value={element.section.body}
                className="mt-5 text-lead leading-[1.5]"
              />
            ) : null}
            {element.kind === "stack" ? (
              <ol className="mt-5 grid border-t border-line">
                {stack.map((item, n) => (
                  <li
                    key={item}
                    className="grid grid-cols-[2rem_minmax(0,1fr)] items-baseline border-b border-line py-2.5"
                  >
                    <span aria-hidden className="micro">
                      {pad2(n + 1)}
                    </span>
                    <span className="text-[1.0625rem]">{item}</span>
                  </li>
                ))}
              </ol>
            ) : null}
            {element.kind === "figures"
              ? figures.map((figure) => (
                  <figure key={figure.id} className="mt-5">
                    <Image
                      src={figure.image.url}
                      alt={figure.image.alt}
                      width={figure.image.width}
                      height={figure.image.height}
                      placeholder={figure.image.blurDataUrl ? "blur" : "empty"}
                      {...(figure.image.blurDataUrl !== undefined && {
                        blurDataURL: figure.image.blurDataUrl,
                      })}
                      sizes="(min-width: 64rem) 50vw, 100vw"
                      className="h-auto w-full rounded-[6px] shadow-[inset_0_0_0_1px_var(--color-line)]"
                    />
                    {figure.caption ? (
                      <figcaption className="mt-2 text-sm text-soft">
                        {figure.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                ))
              : null}
          </article>
        ))}
      </div>
    </section>
  );
}

/**
 * One element seen from in front and a little to the side: the back face,
 * the band of its edge (thicker for a fuller lens), the front face in clear
 * glass with a window of light and a glint where it gathers the beam.
 */
function ElementGlass({ bulge }: { bulge: number }) {
  const t = 6 + bulge * 16;
  const rx = 12 + bulge * 8;
  const front = 40 - t / 2;
  const back = 40 + t / 2;
  return (
    <svg viewBox="0 0 80 180" className="rail-profile">
      <ellipse cx={back} cy="90" rx={rx} ry="80" className="rail-edge" />
      <rect x={front} y="10" width={t} height="160" className="rail-edge" />
      <ellipse cx={front} cy="90" rx={rx} ry="80" className="rail-face" />
      <path
        d={`M${front - rx * 0.55} 40 Q${front - rx * 0.7} 90 ${front - rx * 0.5} 132`}
        className="rail-shine"
      />
      <ellipse
        cx={front + rx * 0.3}
        cy="90"
        rx={rx * 0.16}
        ry="11"
        className="rail-glint"
      />
      <ellipse cx={front} cy="90" rx={rx} ry="80" className="rail-rim" />
    </svg>
  );
}
