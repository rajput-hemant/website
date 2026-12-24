"use client";

import * as React from "react";
import Link from "next/link";
import { useScrub } from "@/flavors/lens/components/now/use-scrub";
import { linkClass } from "@/flavors/lens/components/ui/link-class";
import {
  clampFocus,
  FOCUS_MAX,
  FOCUS_MIN,
  nextPlane,
  planeInFocus,
  planeLook,
  PLANES,
  planesAround,
  sayFocus,
  type PlaneId,
} from "@/flavors/lens/lib/stage";
import { cn, cssVars } from "@/flavors/lens/lib/utils";

export type StageSlide = {
  slug: string;
  /** "01": the trial's number in the box. */
  number: string;
  title: string;
  year: number;
  state: string;
  /** What the trial shows, for anyone who cannot see it. */
  shows: string;
  hint: string;
  tags: readonly string[];
};

const depthOf = (id: PlaneId) => PLANES.find((p) => p.id === id)?.depth ?? 50;

/**
 * The stage: a trial's slide under the objective, seen in a round field,
 * and the fine focus that racks through it. The slide's three planes (the
 * label on its frosted end, the specimen under the glass, the note on its
 * underside) are stacked in the field, and each is sharp only where the
 * focus meets its depth; the rest dissolve. The focus is a native range
 * (arrows a micron, Page Up and Page Down to the next plane, Home and End
 * to the travel's ends), and a pointer goes through `useScrub` on its
 * rack: a mouse or pen from the press on, a finger only once it moves
 * sideways or on a tap, so an upright swipe scrolls. With more than one
 * trial a radio row puts a slide on the stage. The reading names what is
 * in focus and says it in words, so the field itself is decorative.
 * Nothing runs at rest: the planes follow the value, with a short CSS
 * transition when motion is on.
 */
export function FocusStage({
  slides,
  posters,
}: {
  slides: StageSlide[];
  /** Each slide's still, drawn on the server, in the same order. */
  posters: React.ReactNode[];
}) {
  const [focus, setFocus] = React.useState(depthOf("specimen"));
  const [on, setOn] = React.useState(0);
  const id = React.useId();
  const slide = slides[on] ?? slides[0];
  const sharp = planeInFocus(focus);
  const [above, below] = planesAround(focus);

  // The knob's thumb is 1.25rem wide: the travel starts and ends half of it in.
  const scrub = useScrub(
    (t) => setFocus(Math.round(FOCUS_MIN + t * (FOCUS_MAX - FOCUS_MIN))),
    10
  );

  if (!slide) return null;

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "PageUp" && e.key !== "PageDown") return;
    e.preventDefault();
    setFocus((f) => nextPlane(f, e.key === "PageDown" ? 1 : -1));
  };

  const look = (planeId: PlaneId) => {
    const { blur, opacity } = planeLook(focus, depthOf(planeId));
    return cssVars({
      "--blur": `${blur.toFixed(2)}px`,
      "--alpha": opacity.toFixed(3),
    });
  };

  return (
    <section aria-labelledby={`${id}-h`} data-print="hide" className="stage">
      <div aria-hidden className="stage-scope">
        <div className="stage-field">
          <div
            className={cn("stage-plane is-specimen")}
            style={look("specimen")}
          >
            <span className="stage-specimen">{posters[on]}</span>
          </div>
          <div className="stage-plane is-label" style={look("label")}>
            <span className="stage-label">
              <span className="micro">
                Trial {slide.number} · {slide.year} · {slide.state}
              </span>
              <span className="stage-label-title">{slide.title}</span>
            </span>
          </div>
          <div className="stage-plane is-underside" style={look("underside")}>
            <span className="stage-under">
              <span className="micro">Underside</span>
              <span className="stage-under-hint">{slide.hint}</span>
              <span className="micro">{slide.tags.join(" / ")}</span>
            </span>
          </div>
          <span className="stage-reticle" />
        </div>
        <span
          className="stage-knob"
          style={cssVars({ "--turn": `${(focus * 3.6).toFixed(1)}deg` })}
        />
      </div>
      <div className="stage-desk">
        <h2 id={`${id}-h`} className="micro">
          <span className="text-ink">On the stage</span> · trial {slide.number}
        </h2>
        <p className="mt-3 max-w-[44ch] text-soft">
          Rack the fine focus through the slide: the label on its end, the
          specimen under the glass, the note on its underside.
        </p>
        {slides.length > 1 ? (
          <fieldset className="mt-5 flex flex-wrap gap-2">
            <legend className="sr-only">Put a slide on the stage</legend>
            {slides.map((s, i) => (
              <label key={s.slug} className="stage-pick">
                <input
                  type="radio"
                  name={`${id}-slide`}
                  value={s.slug}
                  checked={on === i}
                  onChange={() => setOn(i)}
                  className="sr-only"
                />
                <span className="micro">Trial {s.number}</span>
              </label>
            ))}
          </fieldset>
        ) : null}
        <label htmlFor={`${id}-focus`} className="mt-6 block micro text-ink">
          Fine focus
        </label>
        <div className="stage-rack" {...scrub}>
          <input
            id={`${id}-focus`}
            type="range"
            min={FOCUS_MIN}
            max={FOCUS_MAX}
            step={1}
            value={focus}
            onChange={(e) =>
              setFocus(clampFocus(Number(e.currentTarget.value)))
            }
            onKeyDown={onKeyDown}
            aria-valuetext={sayFocus(focus)}
            aria-describedby={`${id}-keys`}
            className="stage-range"
            style={cssVars({ "--focus": `${focus}%` })}
          />
          <ol aria-hidden className="stage-depths">
            {PLANES.map((p) => (
              <li
                key={p.id}
                className={cn("micro", sharp?.id === p.id && "is-sharp")}
                style={cssVars({ "--at": `${p.depth}%` })}
              >
                {p.id === "underside" ? "under" : p.id}
              </li>
            ))}
          </ol>
        </div>
        <p id={`${id}-keys`} className="sr-only">
          Page Up and Page Down rack to the next plane.
        </p>
        <div aria-live="polite" className="stage-reading">
          <p className="micro">
            <span className="text-ink normal-case">{Math.round(focus)} µm</span>{" "}
            ·{" "}
            {sharp
              ? `${sharp.name}, in focus`
              : above && below
                ? `between ${above.name} and ${below.name}`
                : "nothing in focus"}
          </p>
          {sharp?.id === "label" ? (
            <p className="mt-3 text-lead">
              {slide.title}, trial {slide.number}, {slide.year}.{" "}
              <span className="text-soft">{slide.state}.</span>
            </p>
          ) : sharp?.id === "specimen" ? (
            <p className="mt-3 max-w-[48ch] text-lead">{slide.shows}</p>
          ) : sharp?.id === "underside" ? (
            <>
              <p className="mt-3 max-w-[48ch] text-lead">{slide.hint}</p>
              <p className="mt-2 text-sm text-soft">
                Made with {slide.tags.join(", ")}.
              </p>
            </>
          ) : (
            <p className="mt-3 max-w-[48ch] text-lead text-soft">
              Nothing is sharp at this depth. Rack on to the next plane.
            </p>
          )}
          <p className="mt-4 text-sm">
            <Link href={`/lab/${slide.slug}`} className={linkClass}>
              Run trial {slide.number}, {slide.title}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
