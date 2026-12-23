/**
 * The recto's leaves (the project page). A leaf is as tall as the plate
 * facing it, so a short part of the text alone on a leaf is mostly blank
 * paper. The parts are bound onto leaves in order, as many to a leaf as
 * fill it, so every leaf reads as a page. Measured in characters of the
 * leaf's lead text: what a part costs, and what a leaf holds. Pure, so
 * the server lays the leaves out and nothing shifts.
 */

/** About what one leaf holds beside a plate, in characters of lead text. */
export const LEAF_HOLDS = 1150;

/** A part's kicker and heading, in characters of lead text they displace. */
const HEAD = 170;

/** A figure set at the top of a part. */
const FIGURE = 620;

/** One row of the tools (a tool to a row, with the plates it was also on), and the line under them. */
const TOOL_ROW = 70;
const TOOLS_NOTE = 160;

/** What a part of the work costs on a leaf: its heading, its text, its figure. */
export const sectionCost = (chars: number, figure = false) =>
  HEAD + chars + (figure ? FIGURE : 0);

/** What the instruments cost: their heading, a row per tool, the note. */
export const toolsCost = (tools: number) =>
  HEAD + Math.max(1, Math.floor(tools)) * TOOL_ROW + TOOLS_NOTE;

/**
 * Binds parts onto leaves in order: a part joins the leaf before it when
 * both fit, and otherwise starts a new one; a part too long for any leaf
 * has one to itself (the leaf grows). Returns each leaf's parts, by index.
 */
export function bindParts(
  costs: readonly number[],
  holds = LEAF_HOLDS
): number[][] {
  const leaves: number[][] = [];
  let filled = Infinity;
  for (let i = 0; i < costs.length; i++) {
    const cost = Math.max(0, costs[i] ?? 0);
    const leaf = leaves[leaves.length - 1];
    if (leaf && filled + cost <= holds) {
      leaf.push(i);
      filled += cost;
    } else {
      leaves.push([i]);
      filled = cost;
    }
  }
  return leaves;
}
