"use client";

import * as React from "react";
import { useSideDrag } from "@/flavors/enfilade/components/wall/use-side-drag";
import { pad2 } from "@/flavors/enfilade/lib/gallery";
import { riffle, yearCard } from "@/flavors/enfilade/lib/objects";
import { cn, cssVars } from "@/flavors/enfilade/lib/utils";

export type IndexCard = {
  id: string;
  year: number;
  /** "Sep 2026", on the card's tab. */
  month: string;
  /** "Sep 25, 2026". */
  date: string;
  dateTime: string;
  kind: string;
  /** Which of the five tab places the kind is filed at, 0 to 4. */
  place: number;
  text: string;
  href?: string;
  rel?: string;
};

/** Pixels of sideways travel that riffle one card. */
const PITCH = 28;
/** Cards standing behind the picked one that still show their tabs. */
const BEHIND = 5;

const position = (d: number) =>
  d === 0
    ? "picked"
    : d < 0
      ? d === -1
        ? "past"
        : "gone"
      : d <= BEHIND
        ? "behind"
        : "gone";

/**
 * The registrar's card index: every entry in the exhibition register on
 * a card standing in one drawer, newest at the front, its tab filed at
 * the place of its kind. Pick a card by its tab, riffle through them with
 * a sideways drag across the drawer (a vertical swipe still scrolls), or
 * focus the tabs (one tab stop) and use the arrow keys, Home and End, and
 * Page Up and Page Down to go by the year. Cards riffled past lean forward
 * over the drawer's front; the cards move by CSS transform and settle, so
 * nothing runs at rest, and with motion off they stand at once.
 */
export function CardIndex({
  cards,
  kinds,
}: {
  cards: readonly IndexCard[];
  /** The kinds in tab order, for the key under the drawer. */
  kinds: readonly string[];
}) {
  const n = cards.length;
  const [at, setAt] = React.useState(0);
  const base = React.useRef(0);
  const tabs = React.useRef<HTMLDivElement>(null);
  const years = cards.map((c) => c.year);

  const drag = useSideDrag({
    onStart: () => {
      base.current = at;
    },
    onMove: (dx) => setAt(riffle(base.current, dx, PITCH, n)),
    onEnd: (dx) => setAt(riffle(base.current, dx, PITCH, n)),
  });

  if (n === 0) return null;
  const card = cards[at];
  const first = years.at(-1);
  const last = years[0];

  const pick = (i: number, focus = false) => {
    const next = Math.min(n - 1, Math.max(0, i));
    setAt(next);
    if (focus)
      tabs.current
        ?.querySelectorAll<HTMLButtonElement>("[role=radio]")
        [next]?.focus({ preventScroll: true });
  };

  return (
    <section
      aria-labelledby="index-heading"
      data-print="hide"
      className="mx-auto mt-section w-full max-w-[100rem] px-gutter"
    >
      <div className="grid gap-6 border-b border-line-strong pb-5 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <p className="smallcaps">
            The registrar&rsquo;s desk <span aria-hidden>·</span> a card to each
            entry
          </p>
          <h2 id="index-heading" className="mt-3 text-h2">
            Riffle the card index
          </h2>
        </div>
        <p className="max-w-[46ch] text-soft lg:col-span-5">
          Every change to the show is filed on a card, newest at the front, its
          tab set at the place of its kind. Riffle through them, or pick one by
          its tab.
        </p>
      </div>

      <div className="mt-10 grid gap-x-12 gap-y-8 lg:grid-cols-12 lg:items-end">
        <div
          className="ci-drawer lg:col-span-7"
          {...drag.props}
          onClick={(event) => {
            if (drag.dragged()) return;
            if (!(event.target instanceof Element)) return;
            if (event.target.closest("[role=radio]")) return;
            const hit = event.target.closest("[data-card]");
            const i = Number(hit?.getAttribute("data-card"));
            if (hit && Number.isInteger(i)) pick(i);
          }}
        >
          <div
            ref={tabs}
            role="radiogroup"
            aria-label="Cards in the index"
            className="ci-cards"
            onKeyDown={(event) => {
              const k = event.key;
              const step =
                k === "ArrowRight" || k === "ArrowDown"
                  ? 1
                  : k === "ArrowLeft" || k === "ArrowUp"
                    ? -1
                    : 0;
              if (step !== 0) {
                event.preventDefault();
                pick(at + step, true);
              } else if (k === "Home" || k === "End") {
                event.preventDefault();
                pick(k === "Home" ? 0 : n - 1, true);
              } else if (k === "PageDown" || k === "PageUp") {
                event.preventDefault();
                pick(yearCard(years, at, k === "PageDown" ? 1 : -1), true);
              }
            }}
          >
            {cards.map((c, i) => {
              const d = i - at;
              return (
                <div
                  key={c.id}
                  data-card={i}
                  data-pos={position(d)}
                  className="ci-card"
                  style={cssVars({
                    "--d": String(Math.max(-1, Math.min(BEHIND + 1, d))),
                    "--place": String(c.place),
                    "--z": String(50 - d),
                  })}
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={i === at}
                    tabIndex={i === at ? 0 : -1}
                    aria-label={`${c.month}, ${c.kind}: ${c.text}`}
                    className="ci-tab"
                    onClick={() => pick(i)}
                  >
                    {c.month}
                  </button>
                  <div aria-hidden className="ci-face">
                    <p className="flex items-baseline justify-between gap-3 smallcaps">
                      <span>No. {pad2(n - i)}</span>
                      <span>{c.kind}</span>
                    </p>
                    <p className="mt-3 text-sm text-soft">{c.date}</p>
                    <p className="mt-2 font-display text-[clamp(1.25rem,1.05rem+0.6vw,1.625rem)] leading-[1.22]">
                      {c.text}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          <div aria-hidden className="ci-front">
            <span className="ci-holder smallcaps">
              Register
              {first !== undefined && last !== undefined && first !== last
                ? ` ${first} to ${last}`
                : last !== undefined
                  ? ` ${last}`
                  : ""}
            </span>
            <span className="ci-pull" />
          </div>
        </div>

        <div className="grid content-start gap-5 lg:col-span-5">
          {card ? (
            <div className="ci-hand">
              <p className="smallcaps">
                In hand <span aria-hidden>·</span> card {at + 1} of {n}
              </p>
              <p className="mt-2 text-lead">
                <time dateTime={card.dateTime}>{card.date}</time>, filed under{" "}
                {card.kind.toLowerCase()}
              </p>
              {card.href ? (
                <a
                  href={card.href}
                  rel={card.rel}
                  className="mt-2 inline-flex min-h-11 items-center underline decoration-line-strong underline-offset-[0.25em] fine:hover:decoration-patina"
                >
                  Follow the entry
                </a>
              ) : (
                <p className="mt-2 flex min-h-11 items-center text-sm text-soft">
                  No reference on this card.
                </p>
              )}
            </div>
          ) : null}
          <ol aria-label="Where each kind is filed" className="ci-key">
            {kinds.map((k, i) => (
              <li
                key={k}
                className={cn(card?.place === i && "is-on")}
                style={cssVars({ "--place": String(i) })}
              >
                {k}
              </li>
            ))}
          </ol>
          <p className="text-sm text-soft">
            Drag across the drawer to riffle, or focus the tabs and use the
            arrow keys; Page Up and Page Down go by the year.
          </p>
        </div>
      </div>
    </section>
  );
}
