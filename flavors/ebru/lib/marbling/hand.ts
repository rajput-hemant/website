/**
 * The tool in the reader's hand over the home bath, picked up from the
 * tool rest under it: the bare hand (the default, where a fine pointer
 * draws the stylus by moving, combs by pressing and drops by clicking),
 * or one tool, which then does only its own work. It lives on the page,
 * like `hover.ts`, so the rest and the bath's listeners agree with the
 * scene asleep or not yet loaded; the page that set it puts it back when
 * it goes.
 */
export type Tool = "hand" | "stylus" | "comb" | "drops";

let held: Tool = "hand";
const listeners = new Set<() => void>();

export const heldTool = (): Tool => held;

export function holdTool(tool: Tool) {
  if (tool === held) return;
  held = tool;
  for (const listener of listeners) listener();
}

export function onTool(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** What a pointer over the bath does with the tool in hand. */
export type Gesture = {
  /** A fine pointer moving with no button held draws the stylus. */
  hoverDraws: boolean;
  /** A press that moves draws (a touch: one that set off sideways). */
  dragDraws: boolean;
  /** That drag is the comb, not the single stylus. */
  dragCombs: boolean;
  /** A press let go without moving lets a drop fall. */
  tapDrops: boolean;
};

export function gestureOf(tool: Tool, touch: boolean): Gesture {
  switch (tool) {
    case "stylus":
      return {
        hoverDraws: !touch,
        dragDraws: true,
        dragCombs: false,
        tapDrops: false,
      };
    case "comb":
      return {
        hoverDraws: false,
        dragDraws: true,
        dragCombs: true,
        tapDrops: false,
      };
    case "drops":
      return {
        hoverDraws: false,
        dragDraws: false,
        dragCombs: false,
        tapDrops: true,
      };
    default:
      return {
        hoverDraws: !touch,
        dragDraws: true,
        dragCombs: !touch,
        tapDrops: true,
      };
  }
}
