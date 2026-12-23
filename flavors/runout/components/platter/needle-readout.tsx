"use client";

import * as React from "react";
import { useDeck } from "@/flavors/runout/lib/deck";
import {
  bandAt,
  namedIn,
  readingAt,
  type NeedleBand,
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
 * What is under the needle: the band (an item of the stack) and the
 * sentence of the notes the stylus is reading, which follows the arm as it
 * swings. It sits under the deck, so it stays in view while the arm is
 * held, and the notes mark the same sentence where they are on screen.
 * Server-rendered at the lead-in, the same size at every position.
 */
export function NeedleReadout({
  bands,
  notes,
}: {
  bands: readonly NeedleBand[];
  notes: readonly NeedleNote[];
}) {
  const travel = useDeck((deck) => deck.travel);
  const t = travel ?? 0;
  const band = bands[bandAt(bands.length, t).index];
  const reading = readingAt(notes, t);
  const note = notes[reading.note];
  const sentence = note?.sentences[reading.sentence] ?? "";
  const placed = travel !== null;
  // The record's bands are the stack, in order, and the notes run along the
  // same travel on their own: the band under the stylus is a place, not
  // the sentence's subject. A tool is named only with a sentence that
  // names it, and the track list marks it there.
  const named = React.useMemo(
    () => namedIn(sentence, bands),
    [sentence, bands]
  );
  const namedKey = named.join(",");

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

  React.useEffect(() => {
    if (!placed || !namedKey) return;
    const rows = namedKey
      .split(",")
      .map((i) => document.querySelector(`.tracklist [data-band="${i}"]`));
    for (const row of rows) row?.setAttribute("data-named", "");
    return () => {
      for (const row of rows) row?.removeAttribute("data-named");
    };
  }, [placed, namedKey]);

  if (!note) return null;
  return (
    <div className="needle-readout" data-print="hide">
      <p className="needle-readout-head mono">
        <span className="text-ink">{band?.code ?? "A1"}</span>
        <span>
          {" "}
          · note {reading.note + 1}
          <span className="needle-readout-of"> of {notes.length}</span>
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
      <p className="needle-readout-line">{sentence}</p>
      <a href={`#${note.id}`} className="needle-readout-link mono">
        Read it in the notes <span aria-hidden>↓</span>
      </a>
    </div>
  );
}
