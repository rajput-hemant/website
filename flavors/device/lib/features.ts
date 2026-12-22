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
