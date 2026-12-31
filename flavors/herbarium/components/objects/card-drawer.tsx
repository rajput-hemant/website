"use client";

import * as React from "react";
import {
  cardPose,
  SECTION_OF,
  sectionStarts,
  TAB_LABEL,
  TAB_OF,
  type IndexCard,
} from "@/flavors/herbarium/lib/card-index";
import { keyStep } from "@/flavors/herbarium/lib/side-drag";
import { cssVars } from "@/flavors/herbarium/lib/utils";

import { useSideDrag } from "./use-side-drag";

/** Pixels of sideways drag that flick one card. */
const FLICK_PX = 34;
/** Seconds a flick carries on for, as the disc's does, before it settles. */
const THROW_S = 0.12;

/**
 * The drawer of index cards. One card stands pulled up to be read; those
 * flicked past lean forward against the drawer's front, those still to come
 * stand behind it, each section's first card notched where its section's
 * tab is. At the back a guide card per section stands and never leans, its
 * tab always in reach, so any section can be pulled up from anywhere. One
 * tab stop (a slider: arrows a card, Page Up and Down three, Home and End
 * the first and the last); a sideways drag flicks through them, a card a
 * step, a quick flick carrying on a few cards before it settles, and a tap
 * on a card or a guide's tab pulls that one up. Every move is a CSS
 * transition with motion on (at once without), so nothing runs at rest.
 * The card pulled up is read out below with the way to its line in the
 * vitae.
 */
export function CardDrawer({ cards }: { cards: readonly IndexCard[] }) {
  const count = cards.length;
  const [front, setFront] = React.useState(0);
  const hostRef = React.useRef<HTMLDivElement>(null);
  const from = React.useRef(0);
  const at = React.useRef(0);
  const headingId = React.useId();
  const starts = sectionStarts(cards);
  const firstOf = new Set(starts.map((s) => s.index));

  const go = (next: number) => {
    const n = Math.min(count - 1, Math.max(0, next));
    at.current = n;
    setFront(n);
    return n;
  };

  useSideDrag(hostRef, {
    drag(dx) {
      go(from.current - Math.round(dx / FLICK_PX));
    },
    end({ dragged, dx, vx, target }) {
      if (!dragged) {
        const hit = target?.closest("[data-pick]");
        const n = hit instanceof HTMLElement ? Number(hit.dataset.pick) : NaN;
        from.current = Number.isInteger(n) ? go(n) : from.current;
        return;
      }
      // A flick carries on a little way, as the disc's does, then settles:
      // three cards at most, however quick.
      const limit = 3 * FLICK_PX;
      const thrown = Math.max(-limit, Math.min(limit, vx * THROW_S));
      from.current = go(from.current - Math.round((dx + thrown) / FLICK_PX));
    },
  });

  // The vitae answers the drawer: the line the card pulled up files is
  // marked where it stands in the fair copy (`data-filed`).
  const filed = cards[front]?.anchor;
  React.useEffect(() => {
    if (!filed) return;
    const line = document.getElementById(filed);
    if (!line) return;
    line.setAttribute("data-filed", "");
    return () => line.removeAttribute("data-filed");
  }, [filed]);

  const card = cards[front];
  if (!card) return null;
  const section = SECTION_OF[card.kind];
  const sectionStart = starts.findLast((st) => st.index <= front)?.index ?? 0;
  const valueText = `Card ${front + 1} of ${count}, ${section}: ${card.title}, ${card.line}, ${card.meta}`;

  return (
    <section aria-labelledby={headingId} className="cards" data-print="hide">
      <div>
        <h2 id={headingId} className="label text-ink">
          Card index &middot; the vitae filed line by line
        </h2>
        <p className="mt-2 max-w-[40ch] text-sm text-soft">
          {count} cards in the vitae&rsquo;s own order:{" "}
          {starts
            .map((s) => `${SECTION_OF[s.kind].toLowerCase()} (${s.count})`)
            .join(", ")}
          .
        </p>
      </div>
      <div
        ref={hostRef}
        role="slider"
        tabIndex={0}
        aria-labelledby={headingId}
        aria-valuemin={1}
        aria-valuemax={count}
        aria-valuenow={front + 1}
        aria-valuetext={valueText}
        aria-orientation="horizontal"
        className="cards__host"
        onKeyDown={(event) => {
          const next = keyStep(event.key, front, count);
          if (next === null) return;
          event.preventDefault();
          from.current = go(next);
        }}
      >
        <div aria-hidden className="cards__well">
          {starts.map((st) => (
            <div
              key={st.kind}
              className="icard-guide"
              data-current={st.index === sectionStart ? "" : undefined}
              style={cssVars({ "--tab": String(TAB_OF[st.kind]) })}
            >
              <span className="icard-guide__tab" data-pick={st.index}>
                {TAB_LABEL[st.kind]}
              </span>
            </div>
          ))}
          {/* Pencilled on the guide at the back, seen once the cards ahead
              run out (the last three), so it never peeks round a full stack. */}
          {count - 1 - front < 3 ? (
            <span className="cards__note">
              {section} &middot; {String(sectionStart + 1).padStart(2, "0")} to{" "}
              {String(
                sectionStart +
                  (starts.find((st) => st.index === sectionStart)?.count ?? 1)
              ).padStart(2, "0")}
            </span>
          ) : null}
          {cards.map((c, i) => {
            const pose = cardPose(i, front);
            return (
              <div
                key={c.anchor}
                className="icard"
                data-pose={pose}
                data-before={i < front ? "" : undefined}
                data-pick={i}
                data-kind={c.kind}
                style={cssVars({
                  "--d": String(i - front),
                  "--tab": String(TAB_OF[c.kind]),
                })}
              >
                {firstOf.has(i) ? (
                  <span className="icard__tab" data-pick={i} />
                ) : null}
                <span className="icard__face">
                  <span className="icard__kind">
                    {SECTION_OF[c.kind]} &middot;{" "}
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="icard__title">{c.title}</span>
                  <span className="icard__line">{c.line}</span>
                  <span className="icard__meta">{c.meta}</span>
                </span>
              </div>
            );
          })}
          <div className="cards__front">
            <span className="cards__holder">Vitae &middot; {count} cards</span>
          </div>
        </div>
      </div>
      <div className="cards__read">
        <p className="label figures">
          Card {front + 1} of {count} &middot; {section}
        </p>
        <p className="cards__link mt-1">
          <a
            href={`#${card.anchor}`}
            className="inline-flex min-h-11 items-center text-sm underline decoration-accent underline-offset-[0.2em]"
          >
            {card.title}: to its line in the vitae
          </a>
        </p>
        <p className="text-sm text-soft">
          <span className="cards__hint-fine">
            Drag sideways to flick through, press a card or a guide&rsquo;s tab,
            or use the arrow keys.
          </span>
          <span className="cards__hint-touch">
            Swipe sideways to flick through, or tap a card or a guide&rsquo;s
            tab.
          </span>
        </p>
      </div>
    </section>
  );
}
