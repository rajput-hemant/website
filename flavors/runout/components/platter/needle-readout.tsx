"use client";

import * as React from "react";
import { useDeck } from "@/flavors/runout/lib/deck";
import {
  cutAt,
  namedIn,
  readingAt,
  type NeedleBand,
  type NeedleCut,
  type NeedleNote,
} from "@/flavors/runout/lib/needle";

/** The highlight the notes mark the sentence under the needle with. */
const HIGHLIGHT = "ro-needle";

/** A Range over `sentence` inside `root`'s text, or null when it is not found as one run. */
function rangeOf(root: Element, sentence: string): Range | null {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let text = "";
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n instanceof Text) {
      nodes.push(n);
      text += n.data;
    }
  }
  const start = text.indexOf(sentence);
  if (start < 0) return null;
  const end = start + sentence.length;
  const range = document.createRange();
  let offset = 0;
  let started = false;
  for (const node of nodes) {
    const next = offset + node.data.length;
    if (!started && start < next) {
      range.setStart(node, start - offset);
      started = true;
    }
    if (started && end <= next) {
      range.setEnd(node, end - offset);
      return range;
    }
    offset = next;
  }
  return null;
}

/**
 * What is under the needle: the track (a sentence of the notes) and its
 * words, which follow the arm as it swings, and the tools of the stack the
 * sentence names, if it names any. It sits under the deck, so it stays in
 * view while the arm is held, and the notes mark the same sentence where
 * they are on screen. Every sentence is laid in the same cell and only the
 * one under the needle shows, so the box is as tall as the longest of them
 * (clamped to three lines) at any width, and never moves what is below.
 */
export function NeedleReadout({
  bands,
  notes,
  cuts,
}: {
  bands: readonly NeedleBand[];
  notes: readonly NeedleNote[];
  cuts: readonly NeedleCut[];
}) {
  const travel = useDeck((deck) => deck.travel);
  const t = travel ?? 0;
  const reading = readingAt(notes, t);
  const note = notes[reading.note];
  const sentence = note?.sentences[reading.sentence] ?? "";
  const cut = cutAt(cuts, reading);
  const placed = travel !== null;
  // The record's bands are the stack, in order: a tool is named only with
  // a sentence that names it, matched whole.
  const named = React.useMemo(
    () => namedIn(sentence, bands),
    [sentence, bands]
  );

  // The notes mark the note and the sentence being read.
  React.useEffect(() => {
    if (!placed || !note) return;
    const el = document.getElementById(note.id);
    el?.setAttribute("data-playing", "");
    const body = el?.querySelector(".track-body");
    const registry = typeof CSS !== "undefined" ? CSS.highlights : undefined;
    const range = body && registry ? rangeOf(body, sentence) : null;
    if (range && registry && typeof Highlight !== "undefined") {
      registry.set(HIGHLIGHT, new Highlight(range));
    }
    return () => {
      el?.removeAttribute("data-playing");
      registry?.delete(HIGHLIGHT);
    };
  }, [placed, note, sentence]);

  if (!note) return null;
  return (
    <div className="needle-readout" data-print="hide">
      <div className="needle-readout-bar">
        <p className="needle-readout-head mono">
          <span className="text-ink">{cuts[cut]?.code ?? "A1"}</span>
          <span className="needle-readout-of">
            {" "}
            · track {cut + 1} of {cuts.length}
          </span>
          {named.length > 0 ? (
            <span className="needle-readout-names">
              {" "}
              · names{" "}
              <span className="text-ink">
                {named.map((i) => bands[i]?.name).join(", ")}
              </span>
            </span>
          ) : null}
        </p>
        <a href={`#${note.id}`} className="needle-readout-link mono">
          In the notes <span aria-hidden>↓</span>
        </a>
      </div>
      <div className="needle-readout-lines">
        {notes.map((n, ni) =>
          n.sentences.map((line, si) => {
            const shown = ni === reading.note && si === reading.sentence;
            return (
              <p
                key={`${n.id}-${si}`}
                aria-hidden={shown ? undefined : true}
                data-shown={shown ? "" : undefined}
                className="needle-readout-line"
              >
                {line}
              </p>
            );
          })
        )}
      </div>
    </div>
  );
}
