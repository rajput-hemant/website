import type * as React from "react";
import { sayTally, tallyLetters } from "@/flavors/broadside/lib/letter-run";
import { pad2 } from "@/flavors/broadside/lib/utils";

import { askFieldLimits } from "@/lib/ask/fields";
import type { Question } from "@/lib/data/types";

import {
  LetterRunHand,
  RunAuthorLine,
  RunPendingLine,
} from "./letter-run-hand";

const steps: readonly { title: string; body: string }[] = [
  { title: "You write", body: "A question, a thought, or just hello." },
  { title: "I read it", body: "Every note is read by hand before it appears." },
  {
    title: "It goes up",
    body: "I answer under the same request, and both are public.",
  },
];

/** What the slip says before anyone writes on it: the slip's own prompt. */
const PROMPT = "A question, a thought, or just hello.";

/**
 * The run of a letter: the letters page's three steps as stations on a
 * press bed, and a slip carried along it. At the first the slip is a note
 * in a hand (the words being written in the slip above, or its prompt);
 * at the second it takes the reader's stamp; at the third it is pressed
 * flat into the sheet and its words are set in type with a rule left for
 * the answer. The steps are a native radio group (one tab stop, the
 * arrows, Home and End), and CSS moves the slip from the checked one, so
 * the bed works before any script and draws nothing at rest; the hand
 * (`letter-run-hand.tsx`) adds the drag and the tap. Every step's note is
 * in the page whichever is chosen, and on paper all three print as a list.
 */
export function LetterRun({
  items,
  total,
  sheet,
}: {
  items: readonly Question[];
  total: number;
  /** The Ask sheet's number, from content.ts. */
  sheet: string;
}) {
  const tally = tallyLetters(items, total);
  const notes: readonly React.ReactNode[] = [
    <>
      <p>
        Between {askFieldLimits.body.min} and {askFieldLimits.body.max}{" "}
        characters. Sign it, or it prints as Anonymous.
      </p>
      <p>
        <a href="#start" className="lr-link">
          Write on the slip
        </a>
      </p>
    </>,
    <>
      <RunAuthorLine />
      <RunPendingLine publishedSlugs={items.map((item) => item.slug)} />
    </>,
    <>
      <p>{sayTally(tally)}</p>
      {tally.total > 0 ? (
        <p>
          <a href="#letters" className="lr-link">
            Read the letters
          </a>
        </p>
      ) : null}
    </>,
  ];

  return (
    <section aria-labelledby="how-heading" className="letter-run mt-10">
      <h2 id="how-heading" className="border-b-2 border-ink pb-2 meta text-ink">
        How the letters page works
      </h2>
      <LetterRunHand>
        <div
          aria-hidden
          data-run-bed
          data-cursor="Drag the slip"
          className="lr-bed"
        >
          <ol className="lr-marks">
            {steps.map((step, i) => (
              <li key={step.title} data-step={i} className="lr-mark">
                <span className="figure">{pad2(i + 1)}</span>
              </li>
            ))}
          </ol>
          <div className="lr-sheet">
            <span className="lr-sheet-head">Latest letters</span>
            <span />
            <span />
            <span />
          </div>
          <div data-run-slip className="lr-slip">
            <p className="lr-slip-head meta">
              <span>Letter to the page</span>
              <span className="lr-slip-no">Sheet {sheet}</span>
            </p>
            <div className="lr-face">
              <p data-run-words className="lr-words">
                {PROMPT}
              </p>
              <p data-run-words className="lr-set">
                {PROMPT}
              </p>
            </div>
            <div className="lr-answer">
              <span />
              <span />
            </div>
            <span className="lr-stamp">
              <span className="lr-stamp-reader">Read</span>
              <span className="lr-stamp-author">Author</span>
            </span>
          </div>
        </div>
        <fieldset className="lr-steps">
          <legend className="sr-only">Follow a letter through the page</legend>
          {steps.map((step, i) => (
            <label key={step.title} className="lr-step">
              <input
                type="radio"
                name="bs-letter-run"
                value={i}
                defaultChecked={i === 0}
                aria-describedby={`lr-note-${i}`}
                className="lr-radio"
              />
              <span aria-hidden className="lr-step-no figure">
                {pad2(i + 1)}
              </span>
              <span className="lr-step-title">{step.title}</span>
            </label>
          ))}
        </fieldset>
        <div className="lr-notes">
          {steps.map((step, i) => (
            <div
              key={step.title}
              id={`lr-note-${i}`}
              data-step={i}
              className="lr-note"
            >
              <p className="lr-note-head">
                <span className="figure text-signal-ink">{pad2(i + 1)}</span>{" "}
                <span className="sr-only print:not-sr-only">
                  {step.title}:{" "}
                </span>
                {step.body}
              </p>
              <div className="lr-note-facts">{notes[i]}</div>
            </div>
          ))}
        </div>
      </LetterRunHand>
    </section>
  );
}
