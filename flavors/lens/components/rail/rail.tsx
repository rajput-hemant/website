import Image from "next/image";
import { RichText } from "@/flavors/lens/components/ui/rich-text";
import { pad2 } from "@/flavors/lens/lib/optics";
import { inBeamAtFirst, type RailElement } from "@/flavors/lens/lib/rail";
import { cssVars } from "@/flavors/lens/lib/utils";

import type { Figure } from "@/lib/data/types";

/** Each element's profile on the rail: how strongly its faces curve. */
const BULGE = [0.9, 0.55, 0.75, 0.4, 0.65, 0.85];

/**
 * The optical rail: the project's parts as lens elements standing on a
 * bench, the beam running from the lamp on the left to the image plane on
 * the right. Put an element in the beam (tick it, click it, or drag it up)
 * and its part comes into focus on the image plane below; with two or more
 * in the beam they are read side by side, to compare.
 *
 * Each element is a real checkbox, so the rail works with the keyboard,
 * with a screen reader and without JavaScript; the image plane follows the
 * checkboxes in CSS alone (`:has`). In print every part is set in full.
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
  return (
    <section aria-labelledby="rail-heading" className="rail" data-rail>
      <div className="rail-bench">
        <fieldset className="rail-track">
          <legend id="rail-heading" className="rail-legend micro">
            <span className="text-ink">The rail</span> · put an element in the
            beam to read its part; two or more to compare
          </legend>
          <span aria-hidden className="rail-lamp" />
          <span aria-hidden className="rail-beam" />
          <span aria-hidden className="rail-bar" />
          <ol className="rail-elements">
            {elements.map((element, i) => (
              <li
                key={element.id}
                className="rail-element"
                style={cssVars({
                  "--bulge": String(BULGE[i % BULGE.length] ?? 0.6),
                })}
              >
                <label className="rail-carrier" data-rail-carrier>
                  <input
                    type="checkbox"
                    className="rail-input"
                    defaultChecked={i < first}
                    aria-controls={element.id}
                  />
                  <span aria-hidden className="rail-glass">
                    <svg viewBox="0 0 40 120" className="rail-profile">
                      <path
                        d={`M20 4 Q${20 + 18 * (BULGE[i % BULGE.length] ?? 0.6)} 60 20 116 Q${20 - 18 * (BULGE[i % BULGE.length] ?? 0.6)} 60 20 4Z`}
                      />
                    </svg>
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
            <span className="micro">Image plane</span>
          </span>
        </fieldset>
      </div>

      <div className="rail-image">
        <p className="rail-empty micro">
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
