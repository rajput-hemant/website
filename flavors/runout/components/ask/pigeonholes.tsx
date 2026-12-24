import type * as React from "react";
import Link from "next/link";
import {
  envelopesFor,
  LETTERS_LISTED,
  sayCount,
  sayMore,
  sortLetters,
  tagCount,
  type FiledLetter,
  type Sorted,
} from "@/flavors/runout/lib/rack";
import { cssVars } from "@/flavors/runout/lib/utils";

import { askFieldLimits } from "@/lib/ask/fields";
import { askEntryHref } from "@/lib/ask/format";
import type { Question } from "@/lib/data/types";

import { letterLabel } from "./labels";
import {
  PigeonholesHand,
  UnreadCount,
  UnreadEnvelopes,
  UnreadNote,
} from "./pigeonholes-hand";

/** Envelopes standing in a hole, drawn only; the readout names the letters. */
export function Envelopes({
  n,
  answered = false,
}: {
  n: number;
  answered?: boolean;
}) {
  const drawn = envelopesFor(n);
  if (drawn === 0) return <span className="rack-empty mono">Empty</span>;
  return Array.from({ length: drawn }, (_, i) => (
    <span
      key={i}
      className="rack-env"
      data-answered={answered ? "" : undefined}
      style={cssVars({
        "--i": String(i),
        "--n": String(drawn),
      })}
    />
  ));
}

/** A public hole's letters, each a link to it, then what the list leaves to the mailbag. */
function FiledList({
  letters,
  sorted,
  none,
}: {
  letters: readonly FiledLetter[];
  sorted: Sorted;
  none: string;
}) {
  if (letters.length === 0) return <p>{none}</p>;
  const listed = letters.slice(0, LETTERS_LISTED);
  const more = sayMore(listed.length, letters.length, sorted);
  return (
    <>
      <ul className="rack-list">
        {listed.map((letter) => (
          <li key={letter.slug}>
            <Link href={askEntryHref(letter.slug)} className="rack-letter">
              <span className="mono text-ink">
                {letterLabel(letter.number)}
              </span>
              <span className="rack-opening">{letter.opening}</span>
            </Link>
          </li>
        ))}
      </ul>
      {more ? <p className="mono">{more}</p> : null}
    </>
  );
}

type Hole = {
  key: string;
  name: string;
  /** What the hole holds, drawn in it. */
  contents: React.ReactNode;
  /** The count on its tag, or null for a hole that holds no letters. */
  count: React.ReactNode;
  /** The count in words, after the name, in brackets. */
  say: React.ReactNode;
  lead: string;
  note: React.ReactNode;
};

/**
 * The pigeonholes on the mail desk: how letters work, as the rack they are
 * sorted into. Four holes, left to right in the order a letter passes them:
 * blank coupons, your own letters waiting to be read (kept in this
 * browser), letters that are public and wait for a reply, and the answered
 * ones, each a stack of envelopes drawn from the real count (an empty hole
 * says so). The holes are a native radio group (one tab stop, the arrows,
 * Home and End); the checked one pulls its stack up out of the rack and
 * shows its note, all in CSS, so the rack works before any script and
 * draws nothing at rest. The hand (`pigeonholes-hand.tsx`) adds a sweep
 * across the rack. Every note is in the page whichever hole is open, and
 * on paper all four print as a list.
 */
export function Pigeonholes({
  items,
  total,
  label,
}: {
  items: readonly Question[];
  total: number;
  /** The label's name, "XY Records". */
  label: string;
}) {
  const sorted = sortLetters(items, total);
  const publishedSlugs = items.map((item) => item.slug);
  const holes: readonly Hole[] = [
    {
      key: "coupons",
      name: "Coupons",
      contents: (
        <>
          <span className="rack-coupon" />
          <span className="rack-coupon" />
          <span className="rack-coupon" />
        </>
      ),
      count: <span>✂</span>,
      say: "(blank, to fill in)",
      lead: "Take a coupon and write: a question, a thought, or just hello.",
      note: (
        <>
          <p>
            Between {askFieldLimits.body.min} and {askFieldLimits.body.max}{" "}
            characters. Sign it, or it is filed as Anonymous.
          </p>
          <p>
            <a href="#start" className="rack-go">
              Fill in the coupon
            </a>
          </p>
        </>
      ),
    },
    {
      key: "unread",
      name: "To be read",
      contents: <UnreadEnvelopes publishedSlugs={publishedSlugs} />,
      count: <UnreadCount publishedSlugs={publishedSlugs} />,
      say: <UnreadCount publishedSlugs={publishedSlugs} words />,
      lead: "Every letter is read by hand before it appears.",
      note: <UnreadNote publishedSlugs={publishedSlugs} />,
    },
    {
      key: "awaiting",
      name: "Awaiting a reply",
      contents: <Envelopes n={sorted.awaiting.length} />,
      count: tagCount(sorted.awaiting.length),
      say: `(${sayCount(sorted.awaiting.length)})`,
      lead: "Once approved, a letter and its replies are public.",
      note: (
        <FiledList
          letters={sorted.awaiting}
          sorted={sorted}
          none="No letter is waiting for a reply."
        />
      ),
    },
    {
      key: "answered",
      name: "Answered",
      contents: <Envelopes n={sorted.answered.length} answered />,
      count: tagCount(sorted.answered.length),
      say: `(${sayCount(sorted.answered.length)})`,
      lead: "I answer myself, under the same letter.",
      note: (
        <FiledList
          letters={sorted.answered}
          sorted={sorted}
          none="No letter has been answered yet."
        />
      ),
    },
  ];

  return (
    <section aria-labelledby="rack-heading" className="rack">
      <div className="rack-head">
        <p className="mono">
          <span className="text-ink">{label}</span> · How letters work
        </p>
        <h2 id="rack-heading" className="text-h3">
          The pigeonholes
        </h2>
      </div>
      <PigeonholesHand>
        <fieldset data-rack-cabinet className="rack-cabinet">
          <legend className="sr-only">Look in a pigeonhole</legend>
          {holes.map((hole, i) => (
            <label key={hole.key} data-hole={hole.key} className="rack-hole">
              <input
                type="radio"
                name="ro-rack"
                value={i}
                defaultChecked={i === 0}
                aria-describedby={`rack-note-${i}`}
                className="rack-radio"
              />
              <span aria-hidden className="rack-cell">
                <span className="rack-stack">{hole.contents}</span>
              </span>
              <span className="rack-tag">
                <span aria-hidden className="rack-code mono">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="rack-name">
                  {hole.name}
                  <span className="sr-only">{hole.say}</span>
                </span>
                <span aria-hidden className="rack-count mono">
                  {hole.count}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        <div className="rack-notes">
          {holes.map((hole, i) => (
            <div
              key={hole.key}
              id={`rack-note-${i}`}
              data-hole={hole.key}
              className="rack-note"
            >
              <p className="rack-lead">
                <span className="sr-only print:not-sr-only">{hole.name}: </span>
                {hole.lead}
              </p>
              <div className="rack-facts">{hole.note}</div>
            </div>
          ))}
        </div>
      </PigeonholesHand>
    </section>
  );
}
