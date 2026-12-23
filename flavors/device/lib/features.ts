import type { RichText } from "@/lib/data/types";

import type { AnchorId } from "./scene/model";
import type { ViewId } from "./scene/poses";

/**
 * The project page as a hardware product page: each part of the page is a
 * feature of the unit. The unit turns to the feature's view while its text
 * is being read, and a leader runs from the part to the text, which sits on
 * alternating sides of the unit. Pure, so the server and the stage agree.
 */
export type Feature = {
  /** The section's element id, and its `#` target. */
  id: string;
  view: ViewId;
  anchor: AnchorId;
  /** The part of the unit, as the leader names it. */
  part: string;
  side: "left" | "right";
};

/** The parts the program notes take in turn, one note each. */
const NOTE_PARTS: readonly { view: ViewId; anchor: AnchorId; part: string }[] =
  [
    { view: "dial", anchor: "dial", part: "Dial" },
    { view: "keys", anchor: "keys", part: "Keys" },
    { view: "display", anchor: "display", part: "Display" },
  ];

export function productFeatures({
  notes,
  connections,
}: {
  /** The ids of the program's notes, in order. */
  notes: readonly string[];
  /** Whether the program has a live site or source to link to. */
  connections: boolean;
}): Feature[] {
  const connection: Omit<Feature, "side"> = {
    id: "connections",
    view: "ports",
    anchor: "port",
    part: "Port",
  };
  const drafts: Omit<Feature, "side">[] = [
    { id: "overview", view: "front", anchor: "display", part: "Program" },
    ...notes.map((id, i): Omit<Feature, "side"> => {
      const at = NOTE_PARTS[i % NOTE_PARTS.length];
      return {
        id,
        view: at?.view ?? "dial",
        anchor: at?.anchor ?? "dial",
        part: at?.part ?? "Dial",
      };
    }),
    {
      id: "specifications",
      view: "faders",
      anchor: "faders",
      part: "Faders",
    },
    { id: "parts", view: "board", anchor: "board", part: "Logic board" },
    ...(connections ? [connection] : []),
    {
      id: "rating-plate",
      view: "underside",
      anchor: "underside",
      part: "Rating plate",
    },
  ];
  return drafts.map((draft, i) => ({
    ...draft,
    side: i % 2 === 0 ? "left" : "right",
  }));
}

/** The part each view frames: where the leader starts when the unit is turned to it. */
export const VIEW_ANCHOR: Record<ViewId, AnchorId> = {
  front: "display",
  display: "display",
  dial: "dial",
  keys: "keys",
  faders: "faders",
  board: "board",
  ports: "port",
  underside: "underside",
};

/** The most words a note's opening sentence may have to stand as its heading. */
const LEAD_WORDS = 24;

/** A sentence's end: a stop, then a space or the end of the text. */
const SENTENCE_END = /[.!?](?=\s|$)/;

/** The block with its first `count` characters of text taken off, marks kept. */
function dropText(block: RichText[number], count: number): RichText[number] {
  let left = count;
  const children = block.children.flatMap((child) => {
    if (left <= 0 || child._type !== "span" || typeof child.text !== "string") {
      return [child];
    }
    const text = child.text;
    if (text.length <= left) {
      left -= text.length;
      return [];
    }
    const kept = text.slice(left);
    left = 0;
    return [{ ...child, text: kept }];
  });
  return { ...block, children };
}

/**
 * A note with no heading, headed by its own opening sentence, whole and
 * word for word, with the note's body going on from the next sentence, so
 * nothing is said twice. Null when the opening sentence is too long to be
 * a heading or the note opens with no words; the page then gives it a
 * plain numbered heading instead. Never new text.
 */
export function noteLead(
  body: RichText
): { heading: string; rest: RichText } | null {
  const [first, ...others] = body;
  if (!first || first.listItem) return null;
  const raw = first.children
    .map((child) =>
      child._type === "span" && typeof child.text === "string" ? child.text : ""
    )
    .join("");
  const start = raw.length - raw.trimStart().length;
  const stop = SENTENCE_END.exec(raw.slice(start));
  const end = stop ? start + stop.index + 1 : raw.length;
  const sentence = raw.slice(start, end).trim();
  const words = sentence.split(/\s+/).filter(Boolean).length;
  if (words === 0 || words > LEAD_WORDS) return null;
  const after = raw.slice(end);
  const taken = end + (after.length - after.trimStart().length);
  const rest =
    taken >= raw.length ? others : [dropText(first, taken), ...others];
  return { heading: sentence.replace(/\.$/, ""), rest };
}
