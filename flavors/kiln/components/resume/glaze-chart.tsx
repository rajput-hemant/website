"use client";

import * as React from "react";
import Link from "next/link";
import { linkClass } from "@/flavors/kiln/components/ui/link-class";
import { ownSpans, type GlazeRow } from "@/flavors/kiln/lib/glaze-chart";
import { cssVars } from "@/flavors/kiln/lib/utils";
import { glazes } from "@/flavors/kiln/lib/vessel/glaze";

const HIGHLIGHT = "kiln-glaze";
/** The one mark the reader was last taken to. */
const HERE = "kiln-glaze-here";

/** Whether this browser paints CSS custom highlights. */
const canMark = () =>
  typeof CSS !== "undefined" &&
  "highlights" in CSS &&
  typeof Highlight !== "undefined";

/** Every range of text inside `root` that names `name`, not one of `others`. */
function rangesFor(
  root: Element,
  name: string,
  others: readonly string[]
): Range[] {
  const ranges: Range[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? "";
    for (const [start, end] of ownSpans(text, name, others)) {
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, end);
      ranges.push(range);
    }
  }
  return ranges;
}

/**
 * The glaze chart: a board of test chips, one per skill, each group a line
 * blend down the shelf's glazes; a chip dipped deeper the more pieces list
 * it. Picking a chip (a native radio, so arrows move through the board as
 * one stop) marks every place the fair copy names it with a CSS highlight,
 * which moves no text and runs nothing at rest, and lists the pieces whose
 * stack names it. The sheet prints unmarked.
 */
export function GlazeChart({
  rows,
  sheetSelector,
}: {
  rows: GlazeRow[];
  sheetSelector: string;
}) {
  const [picked, setPicked] = React.useState<string | null>(null);
  const [marks, setMarks] = React.useState<number | null>(null);
  // The marks themselves, and the one the reader was last taken to.
  const ranges = React.useRef<Range[]>([]);
  const [at, setAt] = React.useState(-1);
  // Whether the chart is out of view (a phone, reading the sheet above it).
  const [away, setAway] = React.useState(false);
  // Focus is in the foot bar: it stays put rather than leave under the
  // reader's hand when a mark brings the chart back into view.
  const [held, setHeld] = React.useState(false);
  const sectionRef = React.useRef<HTMLElement>(null);
  const id = React.useId();
  const chip = picked
    ? rows.flatMap((row) => row.chips).find((c) => c.name === picked)
    : undefined;

  // The marks go with the chart: leaving the page clears them.
  React.useEffect(
    () => () => {
      if (!canMark()) return;
      CSS.highlights.delete(HIGHLIGHT);
      CSS.highlights.delete(HERE);
    },
    []
  );

  // Below the two-column layout the chart follows the sheet, so a pick
  // marks words a screen or more above it: a bar at the foot of the screen
  // keeps the chip, the way to each mark and the way back while the chart
  // is out of view.
  React.useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) =>
      setAway(entry ? !entry.isIntersecting : false)
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  /** Takes the reader to the next mark on the sheet, and rings it. */
  const findNext = () => {
    const all = ranges.current;
    if (all.length === 0) return;
    const next = (at + 1) % all.length;
    const range = all[next];
    if (!range) return;
    setAt(next);
    if (canMark()) CSS.highlights.set(HERE, new Highlight(range));
    const box = range.getBoundingClientRect();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: Math.max(0, scrollY + box.top - innerHeight * 0.35),
      behavior: reduce ? "auto" : "smooth",
    });
  };

  /** Back to the chart, on the chip that was picked. */
  const backToChart = () => {
    const chip =
      sectionRef.current?.querySelector<HTMLInputElement>("input:checked");
    sectionRef.current?.scrollIntoView({ block: "start" });
    chip?.focus({ preventScroll: true });
  };

  /** Picks a chip (or none) and marks the sheet where it is named. */
  const pick = (name: string | null) => {
    setPicked(name);
    setAt(-1);
    setHeld(false);
    ranges.current = [];
    if (!canMark()) return setMarks(null);
    CSS.highlights.delete(HERE);
    const sheet = document.querySelector(sheetSelector);
    if (!name || !sheet) {
      CSS.highlights.delete(HIGHLIGHT);
      return setMarks(null);
    }
    const found = rangesFor(
      sheet,
      name,
      rows.flatMap((row) => row.chips.map((c) => c.name))
    );
    ranges.current = found;
    CSS.highlights.set(HIGHLIGHT, new Highlight(...found));
    setMarks(found.length);
  };
  const findLabel =
    at < 0 || !marks
      ? "Find it on the sheet"
      : `Next mark, ${((at + 1) % marks) + 1} of ${marks}`;

  const most = Math.max(
    1,
    ...rows.flatMap((r) => r.chips.map((c) => c.pieces.length))
  );

  return (
    <section
      ref={sectionRef}
      aria-labelledby={`${id}-h`}
      className="glaze-chart scroll-mt-4"
    >
      <h2 id={`${id}-h`} className="label text-ink">
        The glaze chart
      </h2>
      <p className="mt-1 text-sm text-soft">
        A chip for every material on the sheet, dipped deeper the more pieces
        use it. Pick one to mark it on the sheet.
      </p>
      <fieldset className="mt-3 grid gap-3">
        <legend className="sr-only">Mark a material on the sheet</legend>
        {rows.map((row) => (
          <div key={row.id} className="grid gap-1.5">
            <p aria-hidden className="hand text-[1.0625rem] text-soft">
              {row.title}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {row.chips.map((c) => {
                const g = glazes[c.glaze];
                return (
                  <label
                    key={c.name}
                    className="glaze-chip"
                    style={cssVars({
                      "--g-thin": g.thin,
                      "--g-base": g.base,
                      "--g-pool": g.pool,
                      "--dip": `${Math.round(38 + (c.pieces.length / most) * 52)}%`,
                    })}
                  >
                    <input
                      type="radio"
                      name={`${id}-chip`}
                      value={c.name}
                      checked={picked === c.name}
                      onChange={() => pick(c.name)}
                      className="sr-only"
                    />
                    <span aria-hidden className="glaze-swatch" />
                    <span>{c.name}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </fieldset>
      {/* Room for the longest reading, so a pick moves nothing below. */}
      <div aria-live="polite" className="mt-3 min-h-[9.5rem] text-sm">
        {chip ? (
          <>
            <p>
              <span className="font-display text-[1.25rem] font-semibold">
                {chip.name}
              </span>
              {marks !== null ? (
                <span className="ml-2 label figures">
                  {marks === 0
                    ? "not named on the sheet"
                    : `marked ${marks} ${marks === 1 ? "time" : "times"} on the sheet`}
                </span>
              ) : null}
            </p>
            {chip.pieces.length > 0 ? (
              <p className="mt-1 text-soft">
                Fired in{" "}
                {chip.pieces.map((piece, i) => (
                  <React.Fragment key={piece.slug}>
                    {i > 0
                      ? i === chip.pieces.length - 1
                        ? " and "
                        : ", "
                      : null}
                    <Link
                      href={`/projects/${piece.slug}`}
                      className={`text-ink ${linkClass}`}
                    >
                      {piece.name}
                    </Link>
                  </React.Fragment>
                ))}
                .
              </p>
            ) : (
              <p className="mt-1 text-soft">
                No piece on the shelf lists it in its stack.
              </p>
            )}
            {marks ? (
              <button
                type="button"
                onClick={findNext}
                className={`mt-1 mr-4 min-h-11 ${linkClass}`}
              >
                {findLabel}
              </button>
            ) : null}
            <button
              type="button"
              onClick={(event) => {
                // The button leaves with the reading: hand focus to the
                // chip it was about first.
                event.currentTarget
                  .closest("section")
                  ?.querySelector<HTMLInputElement>("input:checked")
                  ?.focus({ preventScroll: true });
                pick(null);
              }}
              className={`mt-1 min-h-11 ${linkClass}`}
            >
              Clear the marks
            </button>
          </>
        ) : (
          <p className="text-soft">No chip picked; the sheet is unmarked.</p>
        )}
      </div>
      {/* Phones and narrow screens only: the chart is under the sheet. */}
      {chip && marks && (away || held) ? (
        <div
          onFocus={() => setHeld(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              setHeld(false);
          }}
          role="group"
          aria-label="The glaze picked"
          className="glaze-bar fixed inset-x-3 bottom-3 z-40 flex items-center gap-3 rounded-[0.3rem] px-3 py-1 xl:hidden"
        >
          <span className="min-w-0 flex-1 truncate text-sm">
            <span className="font-semibold">{chip.name}</span>
            <span className="ml-2 label figures">
              {at < 0 ? `${marks} on the sheet` : `${at + 1} of ${marks}`}
            </span>
          </span>
          <button
            type="button"
            onClick={(event) => {
              // Not every browser focuses a tapped button.
              event.currentTarget.focus({ preventScroll: true });
              findNext();
            }}
            className={`min-h-11 text-sm ${linkClass}`}
          >
            {at < 0 ? "Find" : "Next"}
          </button>
          <button
            type="button"
            onClick={backToChart}
            className={`min-h-11 text-sm ${linkClass}`}
          >
            The chart
          </button>
        </div>
      ) : null}
    </section>
  );
}
